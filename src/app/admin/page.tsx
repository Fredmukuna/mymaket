import Link from "next/link";
import { Flag, Package, ShoppingBag, Store, UserPlus, Wallet } from "lucide-react";
import { HBarList, PageHeader, Panel, StatCard } from "@/components/dashboard/widgets";
import { RevenueChart } from "@/components/dashboard/charts";
import { getAdminStats, getModerationQueue } from "@/lib/data/dashboard";
import { getAccounts, getActivity, getRecordedSales, getTopSellers, getVisitorStats, type Activity } from "@/lib/data/admin";
import { getSiteFlags } from "@/lib/site-flags";
import { requireRole } from "@/lib/auth";
import { env } from "@/lib/env";
import { formatMoney, percentChange, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

const ICON: Record<Activity["kind"], { Icon: React.ElementType; cls: string }> = {
  account: { Icon: UserPlus, cls: "bg-brand-soft text-brand" },
  store: { Icon: Store, cls: "bg-brand-soft text-brand" },
  product: { Icon: Package, cls: "bg-brand-soft text-brand" },
  order: { Icon: ShoppingBag, cls: "bg-black text-lime" },
  report: { Icon: Flag, cls: "bg-[#FEF3C7] text-[#92400E]" },
  payout: { Icon: Wallet, cls: "bg-brand-soft text-brand" },
  sale: { Icon: ShoppingBag, cls: "bg-[#25D366]/25 text-black" },
};

export default async function AdminOverview() {
  await requireRole(["admin"], "/admin");
  const [s, queue, visitors, accounts, activity, top, recorded, flags] = await Promise.all([
    getAdminStats(), getModerationQueue(), getVisitorStats("30d"), getAccounts(), getActivity(8), getTopSellers(30), getRecordedSales(30), getSiteFlags(),
  ]);
  const cur = env.defaultCurrency;
  const since30 = Date.now() - 30 * 86400000;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const new30 = accounts.filter((a) => +new Date(a.joined) >= since30).length;
  const newToday = accounts.filter((a) => new Date(a.joined) >= today).length;
  const pendingStores = accounts.filter((a) => a.store?.status === "pending").length;

  return (
    <>
      <PageHeader title="Platform overview" description={`Last 30 days, shown in ${cur}.`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard emphasis label="Gross sales" value={formatMoney(s.gmv30, cur)} change={percentChange(s.gmv30, s.gmvPrev30)} hint="vs previous 30 days" />
        <Link href="/admin/visitors" className="block hover:opacity-90"><StatCard label="Visitors" value={visitors.visitors.toLocaleString()} hint={`🟢 ${visitors.online} online now`} /></Link>
        <Link href="/admin/accounts" className="block hover:opacity-90"><StatCard label="New accounts" value={new30.toLocaleString()} hint={`${newToday} today`} /></Link>
        {flags.whatsapp_ordering
          ? <StatCard label="Sales recorded by stores" value={recorded.count.toLocaleString()} hint={`${formatMoney(recorded.value, cur)} · ${recorded.today} today`} />
          : <StatCard label="Paid orders" value={s.orders30.toLocaleString()} hint={`${formatMoney(s.fees30, cur)} in fees`} />}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Gross sales and fees" action={<span className="flex gap-3 text-xs"><span><span className="text-brand" aria-hidden>■</span> Sales</span><span><span className="text-accent" aria-hidden>■</span> Fees</span></span>}>
          <RevenueChart data={s.series as unknown as Record<string, number | string>[]} currency={cur} dataKey="gmv" secondKey="fees" height={340} />
        </Panel>
        <Panel title="Live activity" action={<span className="inline-flex items-center gap-1.5 text-sm text-brand"><span className="h-2 w-2 animate-pulse rounded-full bg-success" />Latest</span>}>
          {activity.length ? (
            <ul className="divide-y">
              {activity.map((a) => {
                const { Icon, cls } = ICON[a.kind];
                const line = (
                  <span className="flex items-start gap-3 py-2.5">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${cls}`}><Icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1 text-sm">
                      <b className="font-semibold">{a.strong}</b> {a.text !== "—" && a.text}{a.text === "—" ? " — " : " "}{a.extra && <b className="font-semibold">{a.extra}</b>}
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-xs text-muted">{timeAgo(a.at)}</span>
                  </span>
                );
                return <li key={a.id}>{a.href ? <Link href={a.href} className="block hover:bg-surface-2/60">{line}</Link> : line}</li>;
              })}
            </ul>
          ) : <p className="text-sm text-muted">Nothing yet. New accounts, stores, products and orders will appear here.</p>}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Needs attention">
          <ul className="space-y-3">
            {[
              ["/admin/moderation", "Products awaiting review", queue[0] ? `Next: ${queue[0].title}` : "Oldest first", s.pendingProducts],
              ["/admin/accounts", "Store requests", "New stores waiting to go live", pendingStores],
              ["/admin/payouts", "Payout requests", "Requested or processing", s.pendingPayouts],
            ].map(([href, title, sub, n]) => (
              <li key={href as string}>
                <Link href={href as string} className="flex items-center justify-between gap-3 border border-black/20 p-4 hover:border-black">
                  <span className="min-w-0"><span className="block font-medium">{title}</span><span className="block truncate text-sm text-muted">{sub}</span></span>
                  <span className={`font-display text-3xl font-bold ${Number(n) ? "text-warning" : "text-muted"}`}>{n}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Top stores this month">
          {top.stores.length ? <HBarList rows={top.stores} currency={cur} /> : <p className="text-sm text-muted">No sales yet this month.</p>}
        </Panel>
        <Panel title="Best-selling products" action={<Link href="/admin/transactions" className="text-sm text-brand hover:underline">All sales</Link>}>
          {top.products.length ? <HBarList rows={top.products} /> : <p className="text-sm text-muted">No sales yet this month.</p>}
        </Panel>
      </div>
    </>
  );
}
