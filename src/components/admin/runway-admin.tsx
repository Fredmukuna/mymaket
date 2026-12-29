"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Check, ExternalLink, Scissors, Trash2, Wand2 } from "lucide-react";
import type { RunwayAdminLook, RunwayAdminProduct } from "@/lib/data/admin";
import { Button } from "@/components/ui/button";
import { uploadOne } from "@/components/dashboard/file-upload";
import { removeBackground } from "@/lib/remove-background";
import { cn, formatMoney } from "@/lib/utils";

type Cut = { blob: Blob; url: string };

/** Admin: cut the background off runway photos in this browser, check each one, then put it on the runway. */
export function RunwayAdmin({ looks, cards }: { looks: RunwayAdminLook[]; cards: RunwayAdminProduct[] }) {
  const router = useRouter();
  const [cuts, setCuts] = useState<Record<string, Cut>>({});
  const [busy, setBusy] = useState<Record<string, string>>({});
  const [done, setDone] = useState<Set<string>>(new Set());
  const set = (id: string, v: string | null) => setBusy((b) => { const n = { ...b }; if (v) n[id] = v; else delete n[id]; return n; });

  async function cut(p: RunwayAdminProduct) {
    set(p.id, "Removing the background…");
    try {
      const src = await fetch(p.cover_url).then((r) => { if (!r.ok) throw new Error(); return r.blob(); })
        .catch(() => { throw new Error(`Couldn't open the photo for ${p.title}.`); });
      const blob = await removeBackground(src);
      setCuts((c) => ({ ...c, [p.id]: { blob, url: URL.createObjectURL(blob) } }));
    } catch (e) { toast.error((e as Error).message || "Couldn't remove the background."); }
    finally { set(p.id, null); }
  }
  async function cutAll() {
    for (const p of cards) if (!cuts[p.id] && !done.has(p.id)) await cut(p);
  }
  async function publish(p: RunwayAdminProduct) {
    const c = cuts[p.id]; if (!c) return;
    set(p.id, "Adding to the runway…");
    try {
      const up = await uploadOne(new File([c.blob], "runway-cutout.png", { type: "image/png" }), "imaket-covers", () => {});
      const res = await fetch("/api/admin/looks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: p.id, photo_url: up.url }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Couldn't add it.");
      setDone((d) => new Set(d).add(p.id));
      toast.success(`${p.title} is on the runway as a cut-out`);
      router.refresh();
    } catch (e) { toast.error((e as Error).message); } finally { set(p.id, null); }
  }
  async function takeOff(l: RunwayAdminLook) {
    if (!window.confirm(`Take "${l.title}" off the runway? The product stays in ${l.store || "the store"}.`)) return;
    set(l.id, "Removing…");
    try {
      const res = await fetch(`/api/admin/looks?id=${l.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Couldn't remove it.");
      toast.success("Taken off the runway"); router.refresh();
    } catch (e) { toast.error((e as Error).message); } finally { set(l.id, null); }
  }

  const waiting = cards.filter((p) => !done.has(p.id));
  return (
    <div className="space-y-10">
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Plain photos on the runway</h2>
            <p className="text-sm text-muted">These products walk the runway as photo cards. Remove the background, check it, then add it as a cut-out.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/runway" target="_blank" className="inline-flex h-11 items-center gap-2 px-3 text-sm font-semibold hover:underline">See the runway <ExternalLink className="h-4 w-4" /></Link>
            {waiting.length > 1 && <Button variant="black" onClick={cutAll} disabled={Object.keys(busy).length > 0}><Wand2 className="h-4 w-4" /> Remove all backgrounds</Button>}
          </div>
        </div>
        {!waiting.length ? <p className="card p-6 text-sm text-muted">Every product on the runway has a cut-out. Nice.</p> : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {waiting.map((p) => {
              const c = cuts[p.id], b = busy[p.id];
              return (
                <div key={p.id} className="card overflow-hidden">
                  <div className="grid grid-cols-2 gap-px bg-black/10">
                    <figure className="relative aspect-[3/4] overflow-hidden bg-surface-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.cover_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
                      <figcaption className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold">Now</figcaption>
                    </figure>
                    <figure className="relative grid aspect-[3/4] place-items-center overflow-hidden bg-gradient-to-b from-white to-[#efefec]">
                      {c
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={c.url} alt={`${p.title}, background removed`} className="absolute inset-0 h-full w-full object-contain p-2" />
                        : <span className="px-3 text-center text-xs text-muted">{b ?? "Cut-out shows here"}</span>}
                      <figcaption className="absolute left-2 top-2 rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-black">Cut-out</figcaption>
                    </figure>
                  </div>
                  <div className="p-4">
                    <p className="truncate font-semibold">{p.title}</p>
                    <p className="text-sm text-muted">{p.store} · {formatMoney(p.price, p.currency)}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {!c ? (
                        <Button size="sm" variant="black" loading={!!b} onClick={() => cut(p)}><Scissors className="h-3.5 w-3.5" /> Remove background</Button>
                      ) : (
                        <>
                          <Button size="sm" loading={!!b} onClick={() => publish(p)}><Check className="h-3.5 w-3.5" /> Use on runway</Button>
                          <Button size="sm" variant="ghost" disabled={!!b} onClick={() => setCuts((x) => { const n = { ...x }; delete n[p.id]; return n; })}>Keep the photo</Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-1 text-xl font-semibold">Looks on the runway</h2>
        <p className="mb-4 text-sm text-muted">Made by stores, or added here. Stores can edit their own in Creator studio.</p>
        {!looks.length ? <p className="card p-6 text-sm text-muted">No looks yet.</p> : (
          <div className="grid gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {looks.map((l) => (
              <div key={l.id} className="card overflow-hidden">
                <div className={cn("aspect-[3/4]", l.photo_style === "cutout" ? "bg-gradient-to-b from-white to-[#efefec]" : "bg-surface-2")}>
                  {l.photo_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.photo_url} alt="" className={cn("h-full w-full", l.photo_style === "cutout" ? "object-contain p-2" : "object-cover")} />
                  )}
                </div>
                <div className="p-3">
                  <p className="truncate text-sm font-semibold">{l.title}</p>
                  <p className="text-xs text-muted">{l.store} · {l.status === "live" ? "On the runway" : "Draft"}</p>
                  <Button size="sm" variant="ghost" className="mt-2" loading={!!busy[l.id]} onClick={() => takeOff(l)}><Trash2 className="h-3.5 w-3.5" /> Take off</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
