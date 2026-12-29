"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { toast } from "sonner";
import type { RunwayLook } from "@/lib/data/runway";
import { orderMessage, waLink } from "@/lib/whatsapp";
import { formatMoney } from "@/lib/utils";
import { useCart } from "@/store/cart";
import { WhatsAppIcon } from "@/components/ui/brand-icons";

const DUR = 5200;
type Slot = [x: number, h: number];
const WIDE: Slot[] = [[30, 80], [51, 62], [61, 55], [69, 49], [76, 44], [82, 40]];
const NARROW: Slot[] = [[70, 56], [104, 46], [118, 40], [130, 35], [140, 31], [150, 28]];
const FILTERS = [["all", "All looks"], ["women", "Women"], ["men", "Men"]] as const;

/**
 * The runway: looks stand in a line, the one in front poses, then walks off as the next steps up.
 * Tap the look in front (or Shop the look) to see every piece and order it.
 */
export function Runway({ looks }: { looks: RunwayLook[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1280, h: 760 });
  const [ratio, setRatio] = useState<Record<string, number>>({});
  // cut-outs that run off the bottom of the photo (head to thighs, not head to feet)
  const [cropped, setCropped] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const order0 = useMemo(() => looks.filter((l) => filter === "all" || l.audience === filter || l.audience === null), [looks, filter]);
  const [order, setOrder] = useState(order0.map((l) => l.id));
  const [leaving, setLeaving] = useState<string | null>(null);
  const [walking, setWalking] = useState(true);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const byId = useMemo(() => new Map(looks.map((l) => [l.id, l])), [looks]);
  const filters = FILTERS.filter(([f]) => f === "all" || looks.some((l) => l.audience === f));

  useEffect(() => { setOrder(order0.map((l) => l.id)); setStep(0); }, [order0]);
  useEffect(() => {
    const el = stage.current; if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    const rm = matchMedia("(prefers-reduced-motion: reduce)");
    if (rm.matches) setPlaying(false);
    const t = setTimeout(() => setWalking(false), 1800);
    return () => { ro.disconnect(); clearTimeout(t); };
  }, []);

  const measure = useCallback((l: RunwayLook, i: HTMLImageElement) => {
    if (!i.naturalHeight) return;
    setRatio((r) => (r[l.id] ? r : { ...r, [l.id]: i.naturalWidth / i.naturalHeight }));
    if (l.style === "cutout") setCropped((c) => (l.id in c ? c : { ...c, [l.id]: runsOffBottom(i) }));
  }, []);

  const narrow = size.w < 700;
  const advance = useCallback((dir: 1 | -1) => {
    setOrder((o) => {
      if (o.length < 2) return o;
      setWalking(true); setStep((s) => s + dir);
      if (dir > 0) {
        const [out, ...rest] = o;
        setLeaving(out);
        setTimeout(() => { setLeaving(null); setOrder((cur) => (cur.includes(out) ? cur : [...cur, out])); }, 1500);
        return rest;
      }
      return [o[o.length - 1], ...o.slice(0, -1)];
    });
    setTimeout(() => setWalking(false), 1700);
  }, []);

  useEffect(() => {
    clearTimeout(timer.current);
    if (playing && !open && order.length > 1) timer.current = setTimeout(() => advance(1), DUR);
    return () => clearTimeout(timer.current);
  }, [playing, open, order, advance]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (open) { if (e.key === "Escape") setOpen(false); return; }
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight") advance(1);
      if (e.key === "ArrowLeft") advance(-1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, advance]);

  const front = byId.get(order[0]);
  const slots = narrow ? NARROW : WIDE;
  const floor = narrow ? 132 : 84;
  const exit: Slot = narrow ? [-20, 56] : [4, 80];
  const enter: Slot = narrow ? [150, 26] : [92, 36];

  function pos(id: string): React.CSSProperties {
    const l = byId.get(id)!;
    const r = l.style === "card" ? 0.72 : ratio[id] ?? 0.38;
    const k = order.indexOf(id);
    let [x, h] = enter, o = 0, blur = 6, z = 1;
    if (id === leaving) { [x, h] = exit; o = 0; blur = 4; z = 25; }
    else if (k >= 0) { [x, h] = slots[Math.min(k, slots.length - 1)]; o = k > 4 ? 0.55 : 1; blur = k > 3 ? (k - 3) * 1.6 : 0; z = 20 - k; }
    // a cut-out wider than a standing person is a garment on its own (a shirt, a bag): show it smaller
    const garment = l.style === "cutout" && r > 0.62;
    const half = l.style === "cutout" && !garment && cropped[id];
    const hh = (size.h - floor - 70) * (h / 80) * (l.style === "card" ? (narrow ? 0.56 : 0.66) : garment ? 0.5 : half ? 0.74 : 1);
    let left = (size.w * x) / 100 - (hh * r) / 2;
    // keep the look in front clear of the words on the left
    if (k === 0 && id !== leaving) left = narrow ? Math.max(left, size.w * 0.5) : Math.max(left, Math.min(390, size.w * 0.3));
    return {
      height: hh, bottom: floor + (l.style === "card" ? 12 : 0), zIndex: z, opacity: o, filter: blur ? `blur(${blur}px)` : undefined,
      transform: `translateX(${left}px)`,
    };
  }

  if (!looks.length) {
    return (
      <div className="grid min-h-[60vh] place-items-center px-6 text-center">
        <div><h1 className="text-4xl font-light">The runway is getting ready</h1>
          <p className="mt-3 text-muted">Stores are putting their first looks together. Check back soon.</p>
          <Link href="/marketplace" className="mt-6 inline-flex h-12 items-center rounded-full bg-black px-6 font-semibold text-white">Shop all products</Link></div>
      </div>
    );
  }

  const total = front ? front.pieces.reduce((s, p) => s + p.price, 0) : 0;
  return (
    <>
      <section ref={stage} className={`rw-stage${walking ? " rw-walking" : ""}`} aria-roledescription="runway" aria-label="Runway looks">
        <div className="rw-intro">
          <p className="text-[13px] font-semibold text-brand">Runway</p>
          <h1>Looks from Zambian stores</h1>
          <p className="text-sm text-muted">Tap the look in front to see every piece and order on WhatsApp.</p>
        </div>
        <div className="rw-floor" aria-hidden />

        {looks.filter((l) => order0.some((o) => o.id === l.id)).map((l) => {
          const isFront = l.id === order[0] && l.id !== leaving;
          return (
            <div key={l.id} className={`rw-fig${isFront ? " rw-front" : ""}${l.id === leaving ? " rw-leaving" : ""}${l.style === "card" ? " rw-card" : ""}${cropped[l.id] ? " rw-half" : ""}`}
              style={pos(l.id)} aria-hidden={!isFront}>
              <div className="rw-body">
                {l.photo
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={l.photo} alt={isFront ? `${l.title}, from ${l.store.name}` : ""} draggable={false}
                      crossOrigin={l.style === "cutout" ? "anonymous" : undefined}
                      // a photo can finish loading before the page wakes up, so also measure it on mount
                      ref={(i) => { if (i?.complete && i.naturalHeight && !(l.id in ratio)) measure(l, i); }}
                      onLoad={(e) => measure(l, e.currentTarget)} />
                  : <span className="rw-noimg">{l.title}</span>}
              </div>
              {isFront && <button className="rw-hit" onClick={() => setOpen(true)} aria-label={`Shop the look: ${l.title}`} />}
            </div>
          );
        })}

        {front && (
          <div key={front.id + step} className="rw-look" aria-live="polite">
            <div className="rw-n">{String(looks.indexOf(front) + 1).padStart(2, "0")}</div>
            <h2 className="mt-1.5 text-[19px] font-semibold leading-tight">{front.title}</h2>
            <p className="text-sm text-muted">
              <Link href={`/${front.store.handle}`} className="font-semibold text-black hover:underline">{front.store.name}</Link>
              {" · "}{front.pieces.length} {front.pieces.length === 1 ? "piece" : "pieces"} · {formatMoney(total, front.pieces[0].currency)}
            </p>
            <button onClick={() => setOpen(true)} className="mt-3.5 inline-flex min-h-[46px] items-center gap-2.5 rounded-full bg-black px-5 text-[15px] font-semibold text-white hover:bg-[#0F766E]">
              Shop the look <span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-brand text-black"><ArrowRight className="h-3.5 w-3.5" /></span>
            </button>
          </div>
        )}

        <div className="rw-bar">
          <div key={`${order[0]}-${step}-${playing}-${open}`} className={`rw-prog${playing && !open && order.length > 1 ? " rw-run" : ""}`} style={{ animationDuration: `${DUR}ms` }} />
          <div className="rw-chips flex flex-1 gap-1.5 overflow-x-auto" role="group" aria-label="Filter looks">
            {filters.map(([f, label]) => (
              <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}
                className={`h-[38px] shrink-0 rounded-full border px-4 text-[13px] font-medium ${filter === f ? "border-black bg-black text-white" : "border-black/15 bg-white"}`}>{label}</button>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button className="rw-ctl" onClick={() => advance(-1)} aria-label="Previous look"><ChevronLeft className="h-4 w-4" /></button>
            <span className="w-[52px] text-center text-[13px] font-semibold tabular-nums">{order.length ? (((step % order.length) + order.length) % order.length) + 1 : 0} / {order0.length}</span>
            <button className="rw-ctl" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause runway" : "Play runway"}>
              {playing ? <Pause className="h-4 w-4" fill="currentColor" /> : <Play className="h-4 w-4" fill="currentColor" />}
            </button>
            <button className="rw-ctl" onClick={() => advance(1)} aria-label="Next look"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      </section>

      {front && <LookPanel look={front} open={open} onClose={() => setOpen(false)} />}
    </>
  );
}

function LookPanel({ look, open, onClose }: { look: RunwayLook; open: boolean; onClose: () => void }) {
  const items = useCart((s) => s.items);
  const add = useCart((s) => s.add);
  const remove = useCart((s) => s.remove);
  const setCartOpen = useCart((s) => s.setOpen);
  const panel = useRef<HTMLDivElement>(null);
  const cur = look.pieces[0].currency;
  const total = look.pieces.reduce((s, p) => s + p.price, 0);
  useEffect(() => { if (open) setTimeout(() => panel.current?.focus(), 60); }, [open]);

  function orderAll() {
    if (!look.store.whatsapp) return toast.error(`${look.store.name} hasn't added a WhatsApp number yet.`);
    const origin = location.origin;
    const text = orderMessage({
      store: look.store.name, total: formatMoney(total, cur),
      lines: look.pieces.map((p) => ({ title: p.title, quantity: 1, price: formatMoney(p.price, p.currency), url: `${origin}/p/${p.slug}` })),
    });
    fetch("/api/analytics", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "checkout_start", creatorId: look.store.id, productId: look.pieces[0].id }) }).catch(() => {});
    window.open(waLink(look.store.whatsapp, text), "_blank", "noopener");
  }

  return (
    <div className={`rw-shop${open ? " rw-open" : ""}`}>
      <div className="rw-scrim" onClick={onClose} />
      <div ref={panel} className="rw-panel" role="dialog" aria-modal="true" aria-labelledby="rw-title" tabIndex={-1}>
        <div className="relative border-b border-black/10 px-[22px] pb-3.5 pt-5">
          <p className="text-xs font-semibold text-[#0F766E]">{look.pieces.length} {look.pieces.length === 1 ? "piece" : "pieces"} in this look</p>
          <h3 id="rw-title" className="mt-1 pr-12 text-[26px] font-light leading-tight">{look.title}</h3>
          <p className="text-[13px] text-muted">By <Link href={`/${look.store.handle}`} className="underline underline-offset-2">{look.store.name}</Link></p>
          <button onClick={onClose} aria-label="Close" className="absolute right-3.5 top-3.5 grid h-10 w-10 place-items-center rounded-full bg-black/5"><X className="h-4 w-4" /></button>
        </div>
        <div className="flex-1 overflow-auto px-[22px] py-1.5">
          {look.pieces.map((p) => {
            const inCart = items.some((i) => i.productId === p.id);
            const soldOut = p.track_inventory && (p.inventory_qty ?? 0) <= 0;
            return (
              <div key={p.id} className="grid grid-cols-[64px_1fr_auto] items-center gap-3.5 border-b border-black/10 py-3">
                <Link href={`/p/${p.slug}`} className="block h-[76px] w-16 overflow-hidden rounded-xl bg-[#f4f4f2]" tabIndex={-1}>
                  {p.cover_url
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={p.cover_url} alt="" className="h-full w-full object-cover" loading="lazy" />
                    : null}
                </Link>
                <div className="min-w-0">
                  <Link href={`/p/${p.slug}`} className="block text-sm font-semibold leading-snug hover:underline">{p.title}</Link>
                  <span className="text-[13px]">{formatMoney(p.price, p.currency)}{soldOut && <b className="ml-2 text-xs text-danger">Sold out</b>}</span>
                </div>
                <button disabled={soldOut} aria-pressed={inCart} aria-label={`${inCart ? "Remove" : "Add"} ${p.title}`}
                  onClick={() => (inCart ? remove(p.id) : add(p))}
                  className={`h-9 min-w-16 rounded-full border border-black px-3.5 text-[13px] font-semibold disabled:opacity-40 ${inCart ? "bg-black text-white" : "bg-white"}`}>
                  {inCart ? "Added" : "Add"}
                </button>
              </div>
            );
          })}
        </div>
        <div className="grid gap-2 border-t border-black/10 px-[22px] pb-5 pt-3.5">
          {look.pieces.length > 1 && (
            <button onClick={() => { look.pieces.forEach((p) => { if (!items.some((i) => i.productId === p.id)) add(p); }); onClose(); setCartOpen(true); }}
              className="min-h-[50px] rounded-full bg-black text-[15px] font-semibold text-white">Add the whole look · {formatMoney(total, cur)}</button>
          )}
          <button onClick={orderAll} className="flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[#25D366] text-[15px] font-semibold text-black active:bg-[#1EBE5A]">
            <WhatsAppIcon className="h-5 w-5" /> Order {look.pieces.length > 1 ? "the look" : "it"} on WhatsApp
          </button>
          <p className="mt-1 text-center text-xs text-muted">Opens WhatsApp with the order written for {look.store.name}. Agree payment and delivery in the chat.</p>
        </div>
      </div>
    </div>
  );
}

/** True when the person is cut off at the bottom edge: the figure reaches the bottom of the photo and is solid across a wide part of it (legs or a body cut off, not two feet). */
function runsOffBottom(img: HTMLImageElement) {
  try {
    const w = Math.min(200, img.naturalWidth), h = Math.max(1, Math.round((img.naturalHeight * w) / img.naturalWidth));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(img, 0, 0, w, h);
    const rows = g.getImageData(0, h - 2, w, 2).data;
    let solid = 0;
    for (let x = 0; x < w; x++) if (rows[(w + x) * 4 + 3] > 160) solid++;
    return solid / w > 0.2;
  } catch { return false; }
}
