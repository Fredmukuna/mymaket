import type { Metadata } from "next";
import { PageHeader, Panel, StatCard } from "@/components/dashboard/widgets";
import { VisitorsChart } from "@/components/dashboard/charts";
import { AccountsTable, StoreRequests, type AccountView } from "@/components/admin/accounts";
import { requireRole } from "@/lib/auth";
import { countryName, getAccounts } from "@/lib/data/admin";
import { percentChange } from "@/lib/utils";

export const metadata: Metadata = { title: "New accounts" };
export const dynamic = "force-dynamic";

export default async function AdminAccountsPage() {
  await requireRole(["admin"], "/admin/accounts");
  const accounts = await getAccounts();

  const day = (d: Date) => d.toISOString().slice(0, 10);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = new Date(today); start.setDate(start.getDate() - 29);
  const prevStart = new Date(start); prevStart.setDate(prevStart.getDate() - 30);
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);

  const counts = new Map<string, number>();
  for (const a of accounts) counts.set(day(new Date(a.joined)), (counts.get(day(new Date(a.joined))) ?? 0) + 1);
  const series = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(start); d.setDate(d.getDate() + i);
    return { t: d.toISOString(), signups: counts.get(day(d)) ?? 0 };
  });

  const joined = (from: Date, to = new Date(8.64e15)) => accounts.filter((a) => new Date(a.joined) >= from && new Date(a.joined) < to).length;
  const month = joined(start), prevMonth = joined(prevStart, start);
  const todayCount = joined(today), yesterdayCount = joined(yesterday, today);
  const newCreators = accounts.filter((a) => a.store && new Date(a.joined) >= start).length;
  const pending = accounts.filter((a) => a.store?.status === "pending");
  const creators = accounts.filter((a) => a.store).length;
  const diff = todayCount - yesterdayCount;

  const view: AccountView[] = accounts.map((a) => ({ ...a, countryLabel: a.country ? countryName(a.country.toUpperCase()) : "—" }));

  return (
    <>
      <PageHeader title="New accounts" description="Everyone who has signed up, newest first." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard emphasis label="Sign-ups, last 30 days" value={month.toLocaleString()} change={prevMonth || month ? percentChange(month, prevMonth) : undefined} hint="vs the 30 days before" />
        <StatCard label="Today" value={todayCount.toLocaleString()} hint={diff === 0 ? "Same as yesterday" : `${Math.abs(diff)} ${diff > 0 ? "more" : "fewer"} than yesterday`} />
        <StatCard label="New stores, last 30 days" value={newCreators.toLocaleString()} hint={pending.length ? `${pending.length} waiting for approval` : "None waiting"} />
        <StatCard label="All accounts" value={accounts.length.toLocaleString()} hint={`${creators.toLocaleString()} with a store · ${(accounts.length - creators).toLocaleString()} shoppers`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Panel title="Sign-ups per day">
          <VisitorsChart data={series} bucket="day" primary="signups" primaryName="Sign-ups" height={240} />
        </Panel>
        <Panel title="Store requests" action={pending.length ? <span className="text-sm text-brand">{pending.length} waiting</span> : undefined}>
          <StoreRequests stores={pending.map((a) => ({ id: a.store!.id, name: a.store!.name, handle: a.store!.handle, owner: a.name, country: a.country ? countryName(a.country.toUpperCase()).replace(/^\S+\s/, "") : "—" }))} />
        </Panel>
      </div>

      <div className="mt-6"><AccountsTable accounts={view} /></div>
    </>
  );
}
