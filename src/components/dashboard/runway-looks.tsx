"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Check, ExternalLink, ImagePlus, Pencil, Plus, Scissors, Sparkles, Trash2, Undo2 } from "lucide-react";
import type { Look } from "@/lib/data/runway";
import type { Product } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { EmptyState, Input, Switch } from "@/components/ui/primitives";
import { uploadOne } from "@/components/dashboard/file-upload";
import { preloadBackgroundRemover, removeBackground } from "@/lib/remove-background";
import { cn, formatMoney } from "@/lib/utils";

type Draft = { id?: string; title: string; photo_url: string | null; photo_style: "cutout" | "card"; product_ids: string[]; status: "draft" | "live" };
const EMPTY: Draft = { title: "", photo_url: null, photo_style: "card", product_ids: [], status: "live" };

export function RunwayLooks({ looks, products }: { looks: Look[]; products: Product[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Draft | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const byId = new Map(products.map((p) => [p.id, p]));

  async function call(url: string, method: string, body?: unknown) {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error ?? "Something went wrong. Please try again.");
    return json;
  }
  async function toggle(l: Look) {
    setBusy(l.id);
    try {
      await call(`/api/creator/looks/${l.id}`, "PATCH", { status: l.status === "live" ? "draft" : "live" });
      toast.success(l.status === "live" ? "Look taken off the runway" : "Look is on the runway");
      router.refresh();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(null); }
  }
  async function remove(l: Look) {
    if (!window.confirm(`Delete "${l.title}"? Your products stay in your store.`)) return;
    setBusy(l.id);
    try { await call(`/api/creator/looks/${l.id}`, "DELETE"); toast.success("Look deleted"); router.refresh(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(null); }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Button onClick={() => setEditing({ ...EMPTY })} disabled={!products.length}><Plus className="h-4 w-4" /> New look</Button>
        <Link href="/runway" target="_blank" className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold underline-offset-4 hover:underline">
          See the runway <ExternalLink className="h-4 w-4" />
        </Link>
      </div>

      <div className="card mb-8 grid gap-4 p-5 sm:grid-cols-3">
        {[
          ["1", "Take one full-body photo", "Someone wearing the whole outfit, head to shoes, on a plain wall. Stand straight, good light."],
          ["2", "Pick the products in it", "The dress, the shoes, the bag: each one you sell. Shoppers can add pieces or order the whole look."],
          ["3", "It walks the runway", "Your look joins the runway on myMaket, with your store name and Order on WhatsApp."],
        ].map(([n, t, b]) => (
          <div key={n} className="flex gap-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand font-semibold text-black">{n}</span>
            <div><p className="font-semibold">{t}</p><p className="text-sm text-muted">{b}</p></div>
          </div>
        ))}
      </div>

      {!looks.length ? (
        <EmptyState icon={Sparkles} title="No looks yet"
          body={products.length ? "Until you add a look, your products still show on the runway one at a time, using their main photo." : "Add a product first, then put it in a look."}
          action={products.length ? <Button onClick={() => setEditing({ ...EMPTY })}><Plus className="h-4 w-4" /> New look</Button> : undefined} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {looks.map((l) => {
            const pieces = l.product_ids.map((id) => byId.get(id)).filter(Boolean) as Product[];
            const photo = l.photo_url ?? pieces[0]?.cover_url ?? null;
            return (
              <div key={l.id} className="card overflow-hidden">
                <div className={cn("relative aspect-[3/4]", l.photo_style === "cutout" ? "bg-gradient-to-b from-white to-[#f1f1ee]" : "bg-surface-2")}>
                  {photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt="" className={cn("h-full w-full", l.photo_style === "cutout" ? "object-contain p-4" : "object-cover")} />
                  )}
                  <span className={cn("absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold", l.status === "live" ? "bg-brand text-black" : "bg-black/70 text-white")}>
                    {l.status === "live" ? "On the runway" : "Draft"}
                  </span>
                </div>
                <div className="p-4">
                  <p className="font-semibold leading-snug">{l.title}</p>
                  <p className="text-sm text-muted">{pieces.length} {pieces.length === 1 ? "product" : "products"} · {formatMoney(pieces.reduce((s, p) => s + p.price, 0), pieces[0]?.currency ?? "ZMW")}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => setEditing({ id: l.id, title: l.title, photo_url: l.photo_url, photo_style: l.photo_style, product_ids: l.product_ids, status: l.status })}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                    <Button size="sm" variant="ghost" disabled={busy === l.id} onClick={() => toggle(l)}>{l.status === "live" ? "Take off" : "Put on runway"}</Button>
                    <Button size="sm" variant="ghost" disabled={busy === l.id} onClick={() => remove(l)} aria-label={`Delete ${l.title}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && <LookForm draft={editing} products={products} onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); router.refresh(); }} call={call} />}
    </>
  );
}

function LookForm({ draft, products, onClose, onSaved, call }: {
  draft: Draft; products: Product[]; onClose: () => void; onSaved: () => void;
  call: (url: string, method: string, body?: unknown) => Promise<unknown>;
}) {
  const [d, setD] = useState<Draft>(draft);
  const [err, setErr] = useState<Partial<Record<"title" | "products", string>>>({});
  const [progress, setProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const up = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const [cutting, setCutting] = useState<string | null>(null);
  const [before, setBefore] = useState<{ url: string; style: Draft["photo_style"] } | null>(null);

  async function cutOut() {
    if (!d.photo_url) return;
    setCutting("Getting ready… (the first time takes a little longer)");
    try {
      const src = await fetch(d.photo_url).then((r) => { if (!r.ok) throw new Error(); return r.blob(); })
        .catch(() => { throw new Error("Couldn't open this photo. Try choosing it again."); });
      setCutting("Removing the background…");
      const png = await removeBackground(src);
      setCutting("Saving the cut-out…");
      const res = await uploadOne(new File([png], "runway-cutout.png", { type: "image/png" }), "imaket-covers", () => {});
      setBefore({ url: d.photo_url, style: d.photo_style });
      up({ photo_url: res.url ?? null, photo_style: "cutout" });
      toast.success("Background removed. Check the edges look right.");
    } catch (e) { toast.error((e as Error).message || "Couldn't remove the background. Try a photo with a plainer background."); }
    finally { setCutting(null); }
  }

  async function pick(f?: File) {
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast.error("Choose a PNG, JPG or WebP photo.");
    if (f.size > 15 * 1024 * 1024) return toast.error("Photos can be up to 15 MB.");
    try {
      setProgress(0);
      const res = await uploadOne(f, "imaket-covers", setProgress);
      setBefore(null);
      up({ photo_url: res.url ?? null, photo_style: f.type === "image/png" ? "cutout" : "card" });
      if (f.type !== "image/png") preloadBackgroundRemover();
    } catch (e) { toast.error((e as Error).message); } finally { setProgress(null); }
  }
  async function save() {
    const e: typeof err = {};
    if (d.title.trim().length < 2) e.title = "Give the look a name.";
    if (!d.product_ids.length) e.products = "Pick at least one product.";
    setErr(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const body = { title: d.title.trim(), photo_url: d.photo_url, photo_style: d.photo_url ? d.photo_style : "card", product_ids: d.product_ids, status: d.status };
      await call(d.id ? `/api/creator/looks/${d.id}` : "/api/creator/looks", d.id ? "PATCH" : "POST", body);
      toast.success(d.status === "live" ? "Look saved. It's on the runway." : "Look saved as a draft.");
      onSaved();
    } catch (x) { toast.error((x as Error).message); } finally { setSaving(false); }
  }
  const togglePiece = (id: string) => {
    setErr((x) => ({ ...x, products: undefined }));
    up({ product_ids: d.product_ids.includes(id) ? d.product_ids.filter((x) => x !== id) : d.product_ids.length >= 8 ? d.product_ids : [...d.product_ids, id] });
  };

  return (
    <Modal open onClose={onClose} size="lg" title={d.id ? "Edit look" : "New look"} description="A full-body photo and the products in it."
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>{d.id ? "Save look" : "Add look"}</Button></>}>
      <div className="grid gap-6 sm:grid-cols-[220px_1fr]">
        <div>
          <span className="label">Runway photo (optional)</span>
          <button type="button" onClick={() => input.current?.click()}
            className={cn("relative flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed text-sm text-muted hover:border-brand hover:text-brand",
              d.photo_style === "cutout" ? "bg-gradient-to-b from-white to-[#f1f1ee]" : "bg-surface-2/40")}>
            {cutting && <span className="absolute inset-x-3 bottom-3 z-10 rounded-xl bg-black/80 px-3 py-2 text-xs font-semibold text-white" role="status">{cutting}</span>}
            {d.photo_url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={d.photo_url} alt="" className={cn("absolute inset-0 h-full w-full", d.photo_style === "cutout" ? "object-contain p-3" : "object-cover", cutting && "animate-pulse opacity-60")} />
              : progress !== null ? <span>Uploading {progress}%</span>
              : <><ImagePlus className="h-6 w-6" /> Add a full-body photo<span className="px-4 text-center text-xs">Head to shoes, plain background</span></>}
          </button>
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
          {d.photo_url && (
            <div className="mt-2 flex gap-4 text-sm">
              <button type="button" onClick={() => input.current?.click()} className="font-semibold underline underline-offset-4">Change</button>
              <button type="button" onClick={() => up({ photo_url: null, photo_style: "card" })} className="text-muted hover:text-danger">Remove</button>
            </div>
          )}
          {d.photo_url && d.photo_style !== "cutout" && (
            <Button type="button" variant="black" className="mt-3 w-full" onClick={cutOut} loading={!!cutting}>
              <Scissors className="h-4 w-4" /> Remove background
            </Button>
          )}
          {before && d.photo_style === "cutout" && !cutting && (
            <button type="button" onClick={() => { up({ photo_url: before.url, photo_style: before.style }); setBefore(null); }}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"><Undo2 className="h-4 w-4" /> Undo, use the original</button>
          )}
          {d.photo_url && d.photo_style !== "cutout" && <p className="mt-2 text-xs text-muted">Free, and works on your phone. Best with one person against a plain wall.</p>}
          {d.photo_url && (
            <div className="mt-4">
              <Switch checked={d.photo_style === "cutout"} onChange={(v) => up({ photo_style: v ? "cutout" : "card" })}
                label="Photo has no background" description="Cut-out photos (PNG) walk the runway like a fashion show. Others show as a photo card." />
            </div>
          )}
          {!d.photo_url && <p className="mt-2 text-xs text-muted">No photo? The first product's main photo is used.</p>}
        </div>

        <div className="space-y-5">
          <Input id="look-title" label="Look name" placeholder="e.g. Sunday chitenge set" value={d.title} maxLength={80} error={err.title}
            onChange={(e) => { up({ title: e.target.value }); setErr((x) => ({ ...x, title: undefined })); }} />
          <div>
            <span className="label">Products in this look</span>
            <p className="-mt-1 mb-2 text-sm text-muted">{d.product_ids.length} picked · up to 8</p>
            {err.products && <p className="mb-2 text-sm text-danger">{err.products}</p>}
            <ul className="max-h-[300px] divide-y divide-black/10 overflow-auto rounded-2xl border border-black/10">
              {products.map((p) => {
                const on = d.product_ids.includes(p.id);
                return (
                  <li key={p.id}>
                    <button type="button" onClick={() => togglePiece(p.id)} aria-pressed={on}
                      className={cn("flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-surface-2", on && "bg-brand/10")}>
                      <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded border-2", on ? "border-black bg-black text-white" : "border-black/30")}>{on && <Check className="h-3.5 w-3.5" />}</span>
                      <span className="h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p.cover_url && <img src={p.cover_url} alt="" className="h-full w-full object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{p.title}</span>
                        <span className="text-xs text-muted">{formatMoney(p.price, p.currency)}{p.status !== "published" && " · not live yet"}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <Switch checked={d.status === "live"} onChange={(v) => up({ status: v ? "live" : "draft" })}
            label="Show on the runway" description="Turn off to keep it as a draft." />
        </div>
      </div>
    </Modal>
  );
}
