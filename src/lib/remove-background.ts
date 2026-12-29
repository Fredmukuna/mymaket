"use client";

/**
 * "Remove background", run on the seller's own phone or computer: nothing is uploaded
 * until they choose to use the result. U²-Netp (Apache-2.0, /models) on onnxruntime-web (MIT, /ort).
 * The runtime and model (~16 MB together, cached by the browser) load only the first time it's used.
 */

type Ort = typeof import("onnxruntime-web");
type Session = import("onnxruntime-web").InferenceSession;

const SIZE = 320;
const MAX_SIDE = 1600;
let ready: Promise<{ ort: Ort; session: Session }> | null = null;

function load() {
  ready ??= (async () => {
    const ort = (await import(/* webpackIgnore: true */ "/ort/ort.wasm.min.mjs" as string)) as Ort;
    ort.env.wasm.wasmPaths = "/ort/";
    ort.env.wasm.numThreads = 1; // no cross-origin isolation on this site, so no threads
    const session = await ort.InferenceSession.create("/models/u2netp.onnx", { executionProviders: ["wasm"] });
    return { ort, session };
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

/** Start downloading the model early (e.g. when the upload form opens). */
export function preloadBackgroundRemover() { load().catch(() => {}); }

/** Returns a PNG of just the person or product, trimmed to fit, with a transparent background. */
export async function removeBackground(file: Blob): Promise<Blob> {
  const [{ ort, session }, bmp] = await Promise.all([load(), createImageBitmap(file, { imageOrientation: "from-image" })]);

  // full-size working copy (capped, so phones don't run out of memory)
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const W = Math.round(bmp.width * k), H = Math.round(bmp.height * k);
  const full = canvas(W, H); const fc = full.getContext("2d", { willReadFrequently: true })!;
  fc.drawImage(bmp, 0, 0, W, H);
  bmp.close?.();

  // model input: 320×320, scaled to 0–1 by the brightest value, then ImageNet mean/std
  const small = canvas(SIZE, SIZE); const sc = small.getContext("2d", { willReadFrequently: true })!;
  sc.imageSmoothingQuality = "high"; sc.drawImage(full, 0, 0, SIZE, SIZE);
  const px = sc.getImageData(0, 0, SIZE, SIZE).data;
  let max = 1;
  for (let i = 0; i < px.length; i += 4) max = Math.max(max, px[i], px[i + 1], px[i + 2]);
  const n = SIZE * SIZE, input = new Float32Array(3 * n);
  const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) input[c * n + i] = (px[i * 4 + c] / max - mean[c]) / std[c];

  const out = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, SIZE, SIZE]) });
  const m = out[session.outputNames[0]].data as Float32Array;
  let lo = Infinity, hi = -Infinity;
  for (const v of m) { if (v < lo) lo = v; if (v > hi) hi = v; }

  // mask → full size (the browser's smooth scaling gives soft edges)
  const mk = canvas(SIZE, SIZE); const mc = mk.getContext("2d")!;
  const md = mc.createImageData(SIZE, SIZE);
  for (let i = 0; i < n; i++) { const a = Math.round(((m[i] - lo) / (hi - lo || 1)) * 255); md.data[i * 4 + 3] = a; }
  mc.putImageData(md, 0, 0);
  const big = canvas(W, H); const bc = big.getContext("2d", { willReadFrequently: true })!;
  bc.imageSmoothingQuality = "high"; bc.drawImage(mk, 0, 0, W, H);
  const alpha = bc.getImageData(0, 0, W, H).data;

  const img = fc.getImageData(0, 0, W, H);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, a = alpha[i + 3];
    img.data[i + 3] = a < 12 ? 0 : a; // drop faint haze from the background
    if (a > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 <= x0 || y1 <= y0) throw new Error("Couldn't find anyone in this photo. Try one with the person standing against a plain wall.");
  fc.putImageData(img, 0, 0);

  const pad = Math.round(Math.max(W, H) * 0.01);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
  const crop = canvas(x1 - x0 + 1, y1 - y0 + 1);
  crop.getContext("2d")!.drawImage(full, x0, y0, crop.width, crop.height, 0, 0, crop.width, crop.height);
  return new Promise((res, rej) => crop.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't save the cut-out."))), "image/png"));
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; return c;
}
