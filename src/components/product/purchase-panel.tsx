"use client";

import { useRouter } from "next/navigation";
import { startNavigation } from "@/components/ui/page-loader";
import { useState } from "react";
import { toast } from "sonner";
import { QtyStepper } from "./quick-view";
import { WishlistButton } from "./wishlist-button";
import { useCart } from "@/store/cart";
import { formatMoney } from "@/lib/utils";
import type { Product } from "@/lib/types";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { ShieldCheck } from "lucide-react";
import { orderMessage, waLink } from "@/lib/whatsapp";

/** Price, quantity, green "Add to Cart" and outlined "Buy Now" (Wix product page). */
export function PurchasePanel({ product: p, whatsapp }: {
  product: Product;
  /** WhatsApp ordering on: the store's name and number (null if the store hasn't added one). */
  whatsapp?: { store: string; number: string | null; url: string };
}) {
  const router = useRouter();
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);
  const multi = p.type === "physical" || p.type === "ticket";
  const soldOut = p.track_inventory && (p.inventory_qty ?? 0) <= 0;
  const low = p.track_inventory && !soldOut && (p.inventory_qty ?? 0) <= 3 ? p.inventory_qty! : 0;
  const maxQty = p.track_inventory ? p.inventory_qty ?? 50 : 50;
  const [qty, setQty] = useState(1);
  const [custom, setCustom] = useState(String(p.price));
  const customNum = Number(custom);
  const pwywError = p.pay_what_you_want && (Number.isNaN(customNum) || customNum < (p.min_price ?? 0))
    ? `Enter at least ${formatMoney(p.min_price ?? 0, p.currency)}` : null;

  function addToCart(goToCheckout = false) {
    if (pwywError) return toast.error(pwywError);
    add(p, { quantity: qty, customPrice: p.pay_what_you_want ? customNum : undefined });
    fetch("/api/analytics", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "add_to_cart", productId: p.id, creatorId: p.creator_id }) }).catch(() => {});
    if (goToCheckout) {
      setOpen(false);
      startNavigation();
      router.push("/checkout");
    }
  }

  function orderOnWhatsApp() {
    if (pwywError) return toast.error(pwywError);
    if (!whatsapp?.number) return;
    const unit = p.pay_what_you_want ? customNum : p.price;
    const text = orderMessage({
      store: whatsapp.store,
      lines: [{ title: p.title, quantity: qty, price: formatMoney(unit * qty, p.currency), url: whatsapp.url }],
      total: formatMoney(unit * qty + (p.requires_shipping ? p.shipping_fee ?? 0 : 0), p.currency) + (p.requires_shipping && p.shipping_fee ? " incl. delivery" : ""),
    });
    fetch("/api/analytics", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "checkout_start", productId: p.id, creatorId: p.creator_id }) }).catch(() => {});
    window.open(waLink(whatsapp.number, text), "_blank", "noopener,noreferrer");
  }

  return (
    <div>
      {p.pay_what_you_want ? (
        <div className="mt-2">
          <label htmlFor="pwyw" className="mb-1.5 block text-base">Name your price</label>
          <div className="relative">
            <input id="pwyw" inputMode="decimal" className="h-11 w-full border border-black/60 pl-14 pr-3 text-lg" value={custom}
              onChange={(e) => setCustom(e.target.value.replace(/[^\d.]/g, ""))} aria-invalid={!!pwywError} aria-describedby="pwyw-hint" />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm">{p.currency}</span>
          </div>
          <p id="pwyw-hint" className={`mt-1.5 text-sm ${pwywError ? "text-danger" : ""}`}>
            {pwywError ?? `Minimum ${formatMoney(p.min_price ?? 0, p.currency)}. Suggested ${formatMoney(p.price, p.currency)}.`}
          </p>
        </div>
      ) : (
        <p className="text-base">
          <span className="sr-only">Price</span>
          {p.compare_at_price && p.compare_at_price > p.price && <s className="mr-2 text-muted">{formatMoney(p.compare_at_price, p.currency)}</s>}
          {formatMoney(p.price, p.currency)}
        </p>
      )}
      {soldOut && <p className="mt-3 inline-block border border-black px-3 py-1 text-sm font-semibold">Sold out</p>}
      {low > 0 && <p className="mt-3 inline-block bg-[#FEF3C7] px-3 py-1 text-sm font-semibold text-[#78350F]">Only {low} left</p>}

      {multi && !soldOut && (
        <fieldset className="mt-6">
          <legend className="mb-1.5 text-base">{p.type === "ticket" ? "Tickets" : "Quantity"}</legend>
          <QtyStepper qty={qty} setQty={setQty} max={maxQty} />
        </fieldset>
      )}

      <div className="mt-6 space-y-3">
        <button disabled={soldOut} onClick={() => addToCart(false)}
          className="h-10 w-full rounded-[20px] bg-brand text-base text-white hover:bg-[#0B5C56] disabled:opacity-50">
          {soldOut ? "Sold out" : "Add to Cart"}
        </button>
        <div className="flex gap-3">
          {whatsapp ? (
            <button disabled={soldOut || !whatsapp.number} onClick={orderOnWhatsApp}
              className="inline-flex h-[42px] flex-1 items-center justify-center gap-2 rounded-[20px] bg-[#25D366] text-base font-semibold text-black hover:bg-[#1EBE5A] disabled:opacity-50">
              <WhatsAppIcon className="h-5 w-5" /> Order on WhatsApp
            </button>
          ) : (
            <button disabled={soldOut} onClick={() => addToCart(true)}
              className="h-[42px] flex-1 rounded-[20px] border border-black text-base hover:bg-black hover:text-white disabled:opacity-50">
              {p.type === "ticket" ? "Get Tickets" : "Buy Now"}
            </button>
          )}
          <WishlistButton productId={p.id} className="h-[42px] w-[42px] rounded-full border border-black" />
        </div>
      </div>
      {whatsapp && (
        <p className="mt-3 text-sm text-muted">
          {whatsapp.number
            ? <>Opens WhatsApp with your order to <b className="text-black">{whatsapp.store}</b>. You agree payment and delivery with them directly.</>
            : <><b className="text-black">{whatsapp.store}</b> hasn&apos;t added a WhatsApp number yet, so they can&apos;t take orders right now.</>}
        </p>
      )}
      {whatsapp?.number && (
        <p className="mt-3 flex gap-2 border-l-4 border-brand bg-brand-soft/60 px-3 py-2.5 text-sm">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
          <span><b>Stay safe:</b> confirm the item and price with the seller before you pay. myMaket never asks you for money or your PIN.</span>
        </p>
      )}

      {/* App mode: buy bar pinned above the tab bar, like a shopping app. */}
      <div className="app-buybar app-only fixed inset-x-0 z-30 flex items-center gap-3 border-t border-black/10 bg-white px-4 py-3"
        style={{ bottom: "calc(64px + env(safe-area-inset-bottom))" }}>
        <div className="min-w-0">
          <p className="text-lg font-semibold leading-tight">{formatMoney(p.pay_what_you_want ? customNum || p.price : p.price, p.currency)}</p>
          <p className="truncate text-xs text-muted">{soldOut ? "Sold out" : low ? `Only ${low} left` : whatsapp?.store ?? p.title}</p>
        </div>
        {whatsapp ? (
          <button disabled={soldOut || !whatsapp.number} onClick={orderOnWhatsApp}
            className="ml-auto inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 text-base font-semibold text-black active:bg-[#1EBE5A] disabled:opacity-50">
            <WhatsAppIcon className="h-5 w-5" /> {whatsapp.number ? "Order on WhatsApp" : "Not taking orders yet"}
          </button>
        ) : (
          <button disabled={soldOut} onClick={() => addToCart(false)}
            className="ml-auto h-12 flex-1 rounded-full bg-brand px-4 text-base font-semibold text-white disabled:opacity-50">
            {soldOut ? "Sold out" : "Add to Cart"}
          </button>
        )}
      </div>
    </div>
  );
}
