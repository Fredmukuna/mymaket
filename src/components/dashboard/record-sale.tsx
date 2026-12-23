"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";

/** Stock number with Sold out / Low labels. */
export function StockCell({ product: p, stock }: { product: Product; stock: number | null }) {
  if (!p.track_inventory) return <span title="Not tracked">∞</span>;
  const n = stock ?? 0;
  return (
    <span className="inline-flex items-center justify-end gap-2">
      {n <= 0 ? <span className="rounded-full border border-black px-2 py-0.5 text-xs font-semibold">Sold out</span>
        : n <= 3 ? <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-xs font-semibold text-[#78350F]">Low</span> : null}
      <span className="tabular-nums">{n}</span>
    </span>
  );
}

/** "− 1 + · Sold 1": record a WhatsApp sale in one tap. Lowers stock and counts the sale; undo from the toast. */
export function RecordSale({ product: p, stock, onChange }: {
  product: Product; stock: number | null; onChange: (stock: number | null, salesDelta: number) => void;
}) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const max = p.track_inventory ? Math.max(0, stock ?? 0) : 50;
  const soldOut = p.track_inventory && max <= 0;
  const n = Math.min(qty, Math.max(1, max));

  async function send(quantity: number) {
    setBusy(true);
    const res = await fetch("/api/creator/sales", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: p.id, quantity }) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { toast.error(json.error ?? "Couldn't record the sale."); return false; }
    const next = json.track_inventory ? json.inventory_qty : p.track_inventory ? (stock ?? 0) - quantity : null;
    onChange(next, quantity);
    router.refresh();
    return true;
  }

  async function sold() {
    if (!(await send(n))) return;
    setQty(1);
    toast.success(`Recorded: ${n} × ${p.title} sold.`, {
      description: p.track_inventory ? `${Math.max(0, (stock ?? 0) - n)} left in stock.` : undefined,
      action: { label: "Undo", onClick: () => { void send(-n).then((done) => done && toast("Sale removed. Stock put back.")); } },
    });
  }

  if (p.status !== "published" && p.status !== "archived") return <span className="text-xs text-muted">Publish to sell</span>;
  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="inline-flex h-9 items-center rounded-full border border-black/25">
        <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={busy || soldOut || n <= 1}
          className="grid h-9 w-8 place-items-center rounded-l-full disabled:opacity-30" aria-label={`Fewer ${p.title} sold`}><Minus className="h-3.5 w-3.5" /></button>
        <span className="w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">{soldOut ? 0 : n}</span>
        <button type="button" onClick={() => setQty((q) => Math.min(max || 1, q + 1))} disabled={busy || soldOut || n >= max}
          className="grid h-9 w-8 place-items-center rounded-r-full disabled:opacity-30" aria-label={`More ${p.title} sold`}><Plus className="h-3.5 w-3.5" /></button>
      </div>
      <button type="button" onClick={sold} disabled={busy || soldOut}
        className="h-9 whitespace-nowrap rounded-full bg-black px-4 text-sm font-semibold text-white hover:opacity-90 disabled:bg-black/20 disabled:text-black/50">
        {soldOut ? "Sold out" : busy ? "Saving…" : `Sold ${n}`}
      </button>
    </div>
  );
}
