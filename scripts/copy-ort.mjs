// Copies the onnxruntime-web files that "Remove background" loads in the browser into
// public/ort, so they're served from our own site (only fetched when a seller uses it).
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const dist = dirname(require.resolve("onnxruntime-web")); // …/onnxruntime-web/dist
mkdirSync("public/ort", { recursive: true });
for (const f of ["ort.wasm.min.mjs", "ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"]) copyFileSync(join(dist, f), join("public/ort", f));
console.log("copied onnxruntime-web to public/ort");
