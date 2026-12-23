import type { Metadata } from "next";
import Link from "next/link";
import { HBarList, PageHeader, Panel, StatCard } from "@/components/dashboard/widgets";
import { VisitorsChart } from "@/components/dashboard/charts";
import { requireRole } from "@/lib/auth";
import { getVisitorStats, RANGES, type Range } from "@/lib/data/admin";
import { cn, percentChange } from "@/lib/utils";

export const metadata: Metadata = { title: "Visitors" };
export const dynamic = "force-dynamic";

export default async function AdminVisitorsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireRole(["admin"], "/admin/visitors");
  const sp = await searchParams;
  const range: Range = RANGES.some((r) => r.id === sp.range) ? (sp.range as Range) : "30d";
  const v = await getVisitorStats(range);
  const label = RANGES.find((r) => r.id === range)!.label.toLowerCase();
  const phone = v.devices.find((d) => d.label.includes("Phone"))?.value ?? 0;
  const phonePct = v.visitors ? Math.round((phone / v.visitors) * 100) : 0;
  const empty = v.views === 0;

  return (
    <>
      <PageHeader
        title="Visitors"
        description="Who's coming to myMaket. Anonymous counts, no personal tracking."
        actions={RANGES.map((r) => (
          <Link key={r.id} href={`/admin/visitors?range=${r.id}`} scroll={false}
            className={cn("rounded-full border px-4 py-2 text-sm", r.id === range ? "border-black bg-black text-white" : "border-black/20 hover:border-black")}>
            {r.label}
          </Link>
        ))}
      />

      {empty && (
        <div className="mb-6 border-l-4 border-brand bg-brand-soft/60 px-4 py-3 text-sm">
          Counting has started. Visits from now on will show here. It can take a few minutes for the first ones to appear.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard emphasis label="Visitors" value={v.visitors.toLocaleString()} change={range === "today" || v.prevVisitors ? percentChange(v.visitors, v.prevVisitors) : undefined} hint={range === "today" ? "vs yesterday" : `vs previous ${label}`} />
        <StatCard label="Page views" value={v.views.toLocaleString()} hint={v.visitors ? `${(v.views / v.visitors).toFixed(1)} pages per visitor` : undefined} />
        <StatCard label="Online now" value={v.online.toLocaleString()} hint="🟢 On the site in the last 5 minutes" />
        <StatCard label="New accounts" value={v.signups.toLocaleString()} hint={v.visitors ? `${((v.signups / v.visitors) * 100).toFixed(1)}% of visitors signed up` : undefined} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Panel title={v.bucket === "hour" ? "Visitors per hour" : v.bucket === "month" ? "Visitors per month" : "Visitors per day"}
          action={<span className="flex gap-3 text-xs"><span><span className="text-brand" aria-hidden>■</span> Visitors</span><span><span className="text-accent" aria-hidden>■</span> New accounts</span></span>}>
          <VisitorsChart data={v.series} bucket={v.bucket} second="signups" secondName="New accounts" />
        </Panel>
        <Panel title="Where they came from"><Bars rows={v.sources} /></Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Most viewed pages"><Bars rows={v.pages} /></Panel>
        <Panel title="Countries"><Bars rows={v.countries} /></Panel>
        <Panel title="Devices">
          <Bars rows={v.devices} />
          {phonePct >= 50 && <p className="mt-5 border-l-4 border-brand bg-brand-soft/60 px-4 py-3 text-sm">{phonePct}% visit on a phone, so mobile pages matter most.</p>}
        </Panel>
      </div>
    </>
  );
}

function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  return rows.length ? <HBarList rows={rows} /> : <p className="text-sm text-muted">Nothing yet for this period.</p>;
}
