"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useCart, lineUnit, type CartItem } from "@/store/cart";
import { ProductCover } from "@/components/product/product-cover";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { formatMoney } from "@/lib/utils";
import { orderMessage, waLink } from "@/lib/whatsapp";

type Store = { id: string; name: string; handle: string; whatsapp: string | null };

/**
 * Checkout when "Order on WhatsApp" is on: the cart is split by store, and each store
 * gets its own WhatsApp message with the store's name, the items, the total and the
 * shopper's details. Payment and delivery are agreed with the seller directly.
 */
export function WhatsAppCheckout({ prefill, origin }: { prefill?: { name: string; phone: string }; origin: string }) {
  const items = useCart((s) => s.items);
  const remove = useCart((s) => s.remove);
  const [mounted, setMounted] = useState(false);
  const [stores, setStores] = useState<Record<string, Store>>({});
  const [sent, setSent] = useState<Set<string>>(new Set());
  const [form, setForm] = useState({ name: prefill?.name ?? "", phone: prefill?.phone ?? "", delivery: "", notes: "" });
  useEffect(() => setMounted(true), []);

  const ids = useMemo(() => [...new Set(items.map((i) => i.creatorId))].sort().join(","), [items]);
  useEffect(() => {
    if (!ids) return;
    fetch(`/api/stores/contact?ids=${ids}`).then((r) => r.json())
      .then((d: { stores: Store[] }) => setStores(Object.fromEntries(d.stores.map((s) => [s.id, s]))))
      .catch(() => toast.error("Couldn't load the stores' WhatsApp numbers. Check your connection."));
  }, [ids]);

  const groups = useMemo(() => {
    const m = new Map<string, CartItem[]>();
    for (const i of items) m.set(`${i.creatorId}|${i.currency}`, [...(m.get(`${i.creatorId}|${i.currency}`) ?? []), i]);
    return [...m.entries()].map(([key, list]) => ({ key, creatorId: list[0].creatorId, currency: list[0].currency, items: list }));
  }, [items]);
  const needsDelivery = items.some((i) => i.requiresShipping);

  if (!mounted) return <div className="mt-8 h-64 animate-pulse bg-surface-2" />;
  if (!items.length) {
    return (
      <div className="mt-8">
        <EmptyState icon={ShoppingBag} title="Your cart is empty" body="Add something you love, then send your order to the store on WhatsApp."
          action={<ButtonLink href="/marketplace">Browse products</ButtonLink>} />
      </div>
    );
  }

  function send(g: (typeof groups)[number]) {
    const store = stores[g.creatorId];
    if (!store?.whatsapp) return;
    if (!form.name.trim()) return toast.error("Add your name so the store knows who's ordering.");
    if (needsDelivery && g.items.some((i) => i.requiresShipping) && !form.delivery.trim()) return toast.error("Add where you'd like it delivered.");
    const delivery = g.items.reduce((a, i) => a + (i.requiresShipping ? i.shippingFee : 0), 0);
    const subtotal = g.items.reduce((a, i) => a + lineUnit(i) * i.quantity, 0);
    const text = orderMessage({
      store: store.name,
      lines: g.items.map((i) => ({ title: i.title, quantity: i.quantity, price: formatMoney(lineUnit(i) * i.quantity, i.currency), url: `${origin}/p/${i.slug}` })),
      total: formatMoney(subtotal + delivery, g.currency) + (delivery ? ` (incl. ${formatMoney(delivery, g.currency)} delivery)` : ""),
      name: form.name.trim(), phone: form.phone.trim(),
      delivery: g.items.some((i) => i.requiresShipping) ? form.delivery.trim() : undefined,
      notes: form.notes.trim(),
    });
    fetch("/api/analytics", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "checkout_start", creatorId: g.creatorId, productId: g.items[0].productId }) }).catch(() => {});
    window.open(waLink(store.whatsapp, text), "_blank", "noopener,noreferrer");
    setSent((s) => new Set(s).add(g.key));
  }

  const field = "h-11 w-full border border-black/40 px-3 text-base outline-none focus:border-black";
  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:items-start">
      <section className="card p-6 lg:sticky lg:top-24">
        <h2 className="mb-1 text-xl">Your details</h2>
        <p className="mb-5 text-sm text-muted">These go into your WhatsApp message so the store can reply and deliver.</p>
        <div className="space-y-4">
          <label className="block"><span className="mb-1.5 block text-sm">Your name</span>
            <input className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" required /></label>
          <label className="block"><span className="mb-1.5 block text-sm">Phone number <span className="text-muted">(optional)</span></span>
            <input className={field} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" inputMode="tel" placeholder="+260 97…" /></label>
          {needsDelivery && (
            <label className="block"><span className="mb-1.5 block text-sm">Deliver to</span>
              <input className={field} value={form.delivery} onChange={(e) => setForm({ ...form, delivery: e.target.value })} autoComplete="street-address" placeholder="Area, street and town, e.g. Kabulonga, Lusaka" /></label>
          )}
          <label className="block"><span className="mb-1.5 block text-sm">Note for the store <span className="text-muted">(optional)</span></span>
            <textarea className={`${field} h-20 py-2`} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Size, colour, when you're free…" /></label>
        </div>
        <ol className="mt-6 space-y-1.5 border-t pt-5 text-sm">
          <li><b>1.</b> Tap <b>Send order on WhatsApp</b> for each store.</li>
          <li><b>2.</b> WhatsApp opens with your order written. Press send.</li>
          <li><b>3.</b> The store replies to confirm, and you agree payment and delivery with them.</li>
        </ol>
        <p className="mt-5 flex gap-2 border-l-4 border-brand bg-brand-soft/60 px-3 py-2.5 text-sm">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
          <span><b>Stay safe:</b> only pay once the seller has confirmed your order. myMaket never asks you for money or your PIN, and never messages you first about payment.</span>
        </p>
      </section>

      <div className="space-y-5">
        {groups.map((g) => {
          const store = stores[g.creatorId];
          const subtotal = g.items.reduce((a, i) => a + lineUnit(i) * i.quantity, 0);
          const delivery = g.items.reduce((a, i) => a + (i.requiresShipping ? i.shippingFee : 0), 0);
          const done = sent.has(g.key);
          return (
            <section key={g.key} className="card p-5 sm:p-6">
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 className="text-xl">{store?.name ?? g.items[0].creatorName}</h2>
                {store && <Link href={`/${store.handle}`} className="text-sm text-brand hover:underline">Visit store</Link>}
              </div>
              <ul className="divide-y">
                {g.items.map((i) => (
                  <li key={i.productId} className="flex items-center gap-3 py-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden"><ProductCover id={i.productId} title={i.title} type={i.type} creator={i.creatorName} coverUrl={i.coverUrl} size="sm" className="h-full w-full" /></div>
                    <div className="min-w-0 flex-1">
                      <Link href={`/p/${i.slug}`} className="block truncate font-medium hover:underline">{i.title}</Link>
                      <span className="text-sm text-muted">{i.quantity > 1 ? `${i.quantity} × ${formatMoney(lineUnit(i), i.currency)}` : formatMoney(lineUnit(i), i.currency)}</span>
                    </div>
                    <span className="font-semibold">{formatMoney(lineUnit(i) * i.quantity, i.currency)}</span>
                    <button type="button" onClick={() => remove(i.productId)} aria-label={`Remove ${i.title}`} className="grid h-8 w-8 place-items-center rounded-full text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
              <div className="mt-3 space-y-1 border-t pt-3 text-sm">
                {delivery > 0 && <p className="flex justify-between"><span>Delivery</span><span>{formatMoney(delivery, g.currency)}</span></p>}
                <p className="flex justify-between text-base font-semibold"><span>Total</span><span>{formatMoney(subtotal + delivery, g.currency)}</span></p>
              </div>

              {!store ? (
                <div className="mt-4 h-12 animate-pulse rounded-full bg-surface-2" />
              ) : store.whatsapp ? (
                <>
                  <button type="button" onClick={() => send(g)}
                    className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] text-base font-semibold text-black hover:bg-[#1EBE5A]">
                    <WhatsAppIcon className="h-5 w-5" /> {done ? "Open WhatsApp again" : `Send order to ${store.name} on WhatsApp`}
                  </button>
                  {done && (
                    <div className="mt-3 flex items-center justify-between gap-3 bg-brand-soft/60 px-4 py-3 text-sm">
                      <span className="flex items-center gap-2"><Check className="h-4 w-4 text-brand" /> Sent? {store.name} will reply on WhatsApp.</span>
                      <button type="button" onClick={() => g.items.forEach((i) => remove(i.productId))} className="font-semibold underline underline-offset-4">Clear from cart</button>
                    </div>
                  )}
                </>
              ) : (
                <p className="mt-4 bg-[#FEF3C7] px-4 py-3 text-sm text-[#92400E]">
                  <b>{store.name}</b> hasn&apos;t added a WhatsApp number yet, so they can&apos;t take orders right now. Try again later, or visit their store page.
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
