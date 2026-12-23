import Link from "next/link";
import { Library as LibraryIcon } from "lucide-react";
import { PageHeader, StatCard } from "@/components/dashboard/widgets";
import { Library } from "@/components/dashboard/library";
import { EmptyState, StatusBadge } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { getCustomerDownloads, getCustomerOrders, getWishlist } from "@/lib/data/dashboard";
import { formatDate, formatMoney } from "@/lib/utils";
import { getSiteFlags } from "@/lib/site-flags";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { Heart } from "lucide-react";

export default async function CustomerHome() {
  const { user } = await requireRole(["customer", "creator"], "/dashboard");
  const [orders, downloads, wishlist] = await Promise.all([getCustomerOrders(user.id), getCustomerDownloads(user.id), getWishlist(user.id)]);
  const first = (user.full_name ?? "").split(" ")[0];
  const whatsapp = (await getSiteFlags()).whatsapp_ordering;
  if (whatsapp && !orders.length && !downloads.length) {
    return (
      <>
        <PageHeader title={first ? `Welcome back, ${first}` : "Your account"} description="Your saved products and account settings." />
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <StatCard label="Saved for later" value={String(wishlist.length)} hint={wishlist.length ? "See them in Wishlist" : "Tap the heart on any product"} />
          <Link href="/marketplace" className="card flex items-center justify-between gap-4 p-5 hover:border-black"><span><span className="block font-semibold">Find something new</span><span className="text-sm text-muted">Browse all stores and products</span></span><span aria-hidden>→</span></Link>
        </div>
        <section className="card flex gap-4 p-6">
          <WhatsAppIcon className="h-8 w-8 shrink-0" />
          <div>
            <h2 className="mb-1 text-xl">Your orders are in WhatsApp</h2>
            <p className="max-w-2xl">On myMaket you order by sending the store a WhatsApp message. Your order, payment and delivery are all agreed in that chat, and stores send <b>digital files</b> (like e-books and templates) to you there too.</p>
            <p className="mt-3 text-sm text-muted">Tip: confirm the item and price with the seller before you pay. myMaket never asks you for payment or your PIN.</p>
          </div>
        </section>
        {wishlist.length > 0 && (
          <div className="mt-6"><ButtonLink href="/dashboard/wishlist" variant="secondary"><Heart className="mr-2 h-4 w-4" />Open your wishlist</ButtonLink></div>
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader title={first ? `Welcome back, ${first}` : "Your account"} description="Your purchases, downloads and saved products." />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Items in your library" value={String(downloads.length)} />
        <StatCard label="Orders" value={String(orders.length)} />
        <StatCard label="Saved for later" value={String(wishlist.length)} />
      </div>

      {whatsapp && (
        <section className="card mb-8 flex gap-4 p-5">
          <WhatsAppIcon className="h-7 w-7 shrink-0" />
          <p><b>New orders happen on WhatsApp.</b> When you order from a store now, payment, delivery and any digital files are handled in your WhatsApp chat with that store. Past purchases stay here.</p>
        </section>
      )}

      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-xl font-bold">Recently bought</h2>
        <Link href="/dashboard/downloads" className="text-sm text-brand hover:underline">Open library</Link>
      </div>
      {downloads.length ? <Library items={downloads.slice(0, 4)} /> : (
        <EmptyState icon={LibraryIcon} title="Nothing here yet" body="Things you buy show up here, ready to download." action={<ButtonLink href="/marketplace">Browse the marketplace</ButtonLink>} />
      )}

      {orders.some((o) => o.items?.some((i) => i.product_type === "physical")) && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">Deliveries</h2>
          <ul className="card divide-y">
            {orders.flatMap((o) => (o.items ?? []).filter((i) => i.product_type === "physical").map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-4 p-4">
                <span><span className="block font-medium">{i.title}</span><span className="text-sm text-muted">{o.order_number} · {formatDate(o.created_at)}</span></span>
                <span className="flex items-center gap-3"><StatusBadge status={i.fulfillment_status} /><span className="font-medium">{formatMoney(Number(i.line_total), o.currency)}</span></span>
              </li>
            )))}
          </ul>
        </section>
      )}
    </>
  );
}
