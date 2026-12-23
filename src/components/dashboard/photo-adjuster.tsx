"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize, Minimize, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";

/** Product photos are shown as squares everywhere in the shop; we save them as 1200×1200. */
const OUT = 1200;
const BGS = [
  { id: "white", label: "White", color: "#ffffff" },
  { id: "soft", label: "Light grey", color: "#eeeeee" },
  { id: "black", label: "Black", color: "#000000" },
] as const;

type Mode = "fill" | "fit";

/**
 * Lets a seller frame a product photo inside the square the shop uses:
 * drag to move, zoom, rotate, or show the whole photo on a plain background.
 * Returns a light 1200×1200 JPEG ready to upload.
 */
export function PhotoAdjuster({ src, name, onDone, onCancel }: {
  src: string; name: string; onDone: (file: File) => void; onCancel: () => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("fill");
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0); // quarter turns
  const [pos, setPos] = useState({ x: 0, y: 0 }); // offset in frame-fractions (-0.5..0.5)
  const [bg, setBg] = useState<(typeof BGS)[number]["id"]>("white");
  const [busy, setBusy] = useState(false);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  useEffect(() => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => {
      setImg(i);
      // Tall or wide photos start in "show whole photo" so nothing is cut off by surprise.
      const r = i.naturalWidth / i.naturalHeight;
      setMode(r > 1.35 || r < 0.74 ? "fit" : "fill");
    };
    i.onerror = () => setError("Couldn't open this photo. Try a JPG or PNG.");
    i.src = src;
  }, [src]);

  // Size of the (rotated) photo relative to the square, before zoom.
  const turned = rot % 2 === 1;
  const iw = img ? (turned ? img.naturalHeight : img.naturalWidth) : 1;
  const ih = img ? (turned ? img.naturalWidth : img.naturalHeight) : 1;
  const base = mode === "fill" ? Math.max(1 / iw, 1 / ih) : Math.min(1 / iw, 1 / ih); // scale to frame=1
  const w = iw * base * zoom, h = ih * base * zoom; // in frame units
  // Keep the photo covering the frame in fill mode; allow free placement in fit mode.
  const clamp = (p: { x: number; y: number }) => {
    const mx = mode === "fill" ? Math.max(0, (w - 1) / 2) : Math.max(0, (w - 1) / 2) + (w < 1 ? (1 - w) / 2 : 0);
    const my = mode === "fill" ? Math.max(0, (h - 1) / 2) : Math.max(0, (h - 1) / 2) + (h < 1 ? (1 - h) / 2 : 0);
    return { x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) };
  };
  const p = clamp(pos);

  function onDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, px: p.x, py: p.y };
  }
  function onMove(e: React.PointerEvent) {
    if (!drag.current || !frame.current) return;
    const size = frame.current.clientWidth;
    setPos(clamp({ x: drag.current.px + (e.clientX - drag.current.x) / size, y: drag.current.py + (e.clientY - drag.current.y) / size }));
  }
  function onKey(e: React.KeyboardEvent) {
    const step = e.shiftKey ? 0.1 : 0.02;
    const k: Record<string, () => void> = {
      ArrowLeft: () => setPos(clamp({ x: p.x - step, y: p.y })), ArrowRight: () => setPos(clamp({ x: p.x + step, y: p.y })),
      ArrowUp: () => setPos(clamp({ x: p.x, y: p.y - step })), ArrowDown: () => setPos(clamp({ x: p.x, y: p.y + step })),
      "+": () => setZoom((z) => Math.min(3, z + 0.1)), "=": () => setZoom((z) => Math.min(3, z + 0.1)), "-": () => setZoom((z) => Math.max(1, z - 0.1)),
    };
    if (k[e.key]) { e.preventDefault(); k[e.key](); }
  }

  async function save() {
    if (!img) return;
    setBusy(true);
    const c = document.createElement("canvas");
    c.width = OUT; c.height = OUT;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = BGS.find((b) => b.id === bg)!.color;
    ctx.fillRect(0, 0, OUT, OUT);
    ctx.imageSmoothingQuality = "high";
    ctx.translate(OUT / 2 + p.x * OUT, OUT / 2 + p.y * OUT);
    ctx.rotate((rot * Math.PI) / 2);
    const dw = (turned ? h : w) * OUT, dh = (turned ? w : h) * OUT;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    c.toBlob((blob) => {
      setBusy(false);
      if (!blob) return setError("Couldn't save the photo. Try another one.");
      onDone(new File([blob], name.replace(/\.[^.]+$/, "") + "-square.jpg", { type: "image/jpeg" }));
    }, "image/jpeg", 0.86);
  }

  const btn = "inline-flex h-9 items-center gap-1.5 rounded-full border border-black/25 px-3 text-sm hover:border-black disabled:opacity-40";
  const icon = "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/25 hover:border-black disabled:opacity-40";
  return (
    <div className="space-y-3">
      <span className="label">Adjust photo</span>
      <div
        ref={frame} tabIndex={0} role="application" aria-label="Photo position. Drag, or use the arrow keys to move and + or − to zoom."
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}
        onWheel={(e) => setZoom((z) => Math.min(3, Math.max(1, z - e.deltaY * 0.0015)))}
        onKeyDown={onKey}
        className="relative aspect-square w-full max-w-[260px] touch-none select-none overflow-hidden border-2 border-black"
        style={{ background: BGS.find((b) => b.id === bg)!.color, cursor: "grab", containerType: "inline-size" }}>
        {error ? <p className="p-4 text-sm text-danger">{error}</p> : img && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" draggable={false}
            className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
            style={{
              width: `${(turned ? h : w) * 100}%`, height: `${(turned ? w : h) * 100}%`,
              transform: `translate(-50%, -50%) translate(${p.x * 100}cqw, ${p.y * 100}cqw) rotate(${rot * 90}deg)`,
            }} />
        )}
        {/* rule-of-thirds guide */}
        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-40" aria-hidden>
          {Array.from({ length: 9 }).map((_, i) => <span key={i} className="border border-white/70" />)}
        </div>
      </div>
      <p className="text-xs text-muted">Drag to move. This square is exactly how it shows in the shop.</p>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={cn(btn, mode === "fill" && "border-black bg-black text-white")} onClick={() => { setMode("fill"); setZoom(1); setPos({ x: 0, y: 0 }); }}>
          <Maximize className="h-4 w-4" /> Fill square
        </button>
        <button type="button" className={cn(btn, mode === "fit" && "border-black bg-black text-white")} onClick={() => { setMode("fit"); setZoom(1); setPos({ x: 0, y: 0 }); }}>
          <Minimize className="h-4 w-4" /> Show whole photo
        </button>
      </div>

      <div className="flex max-w-[260px] items-center gap-2">
        <button type="button" className={icon} onClick={() => setZoom((z) => Math.max(1, z - 0.1))} aria-label="Zoom out" disabled={zoom <= 1}><ZoomOut className="h-4 w-4" /></button>
        <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="Zoom" className="min-w-0 flex-1 accent-black" />
        <button type="button" className={icon} onClick={() => setZoom((z) => Math.min(3, z + 0.1))} aria-label="Zoom in" disabled={zoom >= 3}><ZoomIn className="h-4 w-4" /></button>
        <button type="button" className={icon} onClick={() => { setRot((r) => (r + 1) % 4); setPos({ x: 0, y: 0 }); }} aria-label="Rotate"><RotateCw className="h-4 w-4" /></button>
      </div>

      {mode === "fit" && (
        <div className="flex items-center gap-2 text-sm">
          <span>Background</span>
          {BGS.map((b) => (
            <button key={b.id} type="button" onClick={() => setBg(b.id)} aria-label={`${b.label} background`} aria-pressed={bg === b.id}
              className={cn("h-7 w-7 rounded-full border-2", bg === b.id ? "border-brand ring-2 ring-brand/40" : "border-black/30")} style={{ background: b.color }} />
          ))}
        </div>
      )}

      <div className="flex gap-2 pt-1">
        <button type="button" onClick={save} disabled={!img || busy} className="h-10 rounded-full bg-black px-5 text-sm font-semibold text-white disabled:opacity-40">
          {busy ? "Saving…" : "Use this photo"}
        </button>
        <button type="button" onClick={onCancel} className="h-10 rounded-full px-4 text-sm font-semibold underline underline-offset-4">Cancel</button>
      </div>
    </div>
  );
}
