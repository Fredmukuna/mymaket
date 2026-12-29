import "server-only";
import { getAdminSupabase } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/env";

/* ───────────────────────── Visitors ───────────────────────── */

export type Range = "today" | "7d" | "30d" | "12m";
export const RANGES: { id: Range; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "12m", label: "12 months" },
];

type Row = { label: string; value: number };
export interface VisitorStats {
  visitors: number; views: number; prevVisitors: number; online: number; signups: number;
  series: { t: string; visitors: number; views: number; signups: number }[];
  bucket: "hour" | "day" | "month";
  pages: Row[]; sources: Row[]; countries: Row[]; devices: Row[];
}

function rangeBounds(range: Range) {
  const now = new Date();
  if (range === "today") {
    const since = new Date(now); since.setHours(0, 0, 0, 0);
    return { since, prev: new Date(since.getTime() - 86400000), bucket: "hour" as const, steps: 24 };
  }
  if (range === "12m") {
    const since = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    return { since, prev: new Date(now.getFullYear(), now.getMonth() - 23, 1), bucket: "month" as const, steps: 12 };
  }
  const days = range === "7d" ? 7 : 30;
  const since = new Date(now); since.setHours(0, 0, 0, 0); since.setDate(since.getDate() - (days - 1));
  return { since, prev: new Date(since.getTime() - days * 86400000), bucket: "day" as const, steps: days };
}

/** Every hour/day/month in the range, so quiet periods show as zero instead of disappearing. */
function fillSeries(rows: VisitorStats["series"], since: Date, bucket: VisitorStats["bucket"], steps: number) {
  const key = (d: Date) => bucket === "hour" ? d.toISOString().slice(0, 13) : bucket === "day" ? d.toISOString().slice(0, 10) : d.toISOString().slice(0, 7);
  const byKey = new Map(rows.map((r) => [key(new Date(r.t)), r]));
  const out: VisitorStats["series"] = [];
  for (let i = 0; i < steps; i++) {
    const d = new Date(since);
    if (bucket === "hour") d.setHours(i); else if (bucket === "day") d.setDate(d.getDate() + i); else d.setMonth(d.getMonth() + i);
    const hit = byKey.get(key(d));
    out.push({ t: d.toISOString(), visitors: hit?.visitors ?? 0, views: hit?.views ?? 0, signups: hit?.signups ?? 0 });
  }
  return out;
}

const SOURCE_LABEL: Record<string, string> = { Direct: "Typed the address" };
const PAGE_LABEL = (p: string) => (p === "/" ? "Home" : p);

export function countryName(code: string) {
  if (!/^[A-Z]{2}$/.test(code)) return "Unknown";
  const flag = String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
  let name = code;
  try { name = new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code; } catch { /* keep code */ }
  return `${flag} ${name}`;
}

export async function getVisitorStats(range: Range): Promise<VisitorStats> {
  const { since, prev, bucket, steps } = rangeBounds(range);
  if (isDemoMode) return demoVisitorStats(since, bucket, steps);

  const db = getAdminSupabase();
  const { data, error } = await db.rpc("imaket_visitor_stats", { since: since.toISOString(), prev_since: prev.toISOString(), bucket });
  if (error || !data) throw new Error(error?.message ?? "Couldn't load visitor stats");
  const d = data as {
    visitors: number; views: number; prev_visitors: number; online: number;
    series: VisitorStats["series"]; pages: Row[]; sources: Row[]; countries: Row[]; devices: Row[];
  };
  const { count: signups } = await db.from("imaket_users").select("id", { count: "exact", head: true }).gte("created_at", since.toISOString());
  const num = (rows: Row[]) => rows.map((r) => ({ label: r.label, value: Number(r.value) }));
  return {
    visitors: Number(d.visitors), views: Number(d.views), prevVisitors: Number(d.prev_visitors), online: Number(d.online), signups: signups ?? 0,
    series: fillSeries(d.series.map((s) => ({ t: s.t, visitors: Number(s.visitors), views: Number(s.views), signups: Number(s.signups) })), since, bucket, steps),
    bucket,
    pages: num(d.pages).map((r) => ({ ...r, label: PAGE_LABEL(r.label) })),
    sources: num(d.sources).map((r) => ({ ...r, label: SOURCE_LABEL[r.label] ?? r.label })),
    countries: num(d.countries).map((r) => ({ ...r, label: countryName(r.label) })),
    devices: num(d.devices).map((r) => ({ ...r, label: r.label === "phone" ? "📱 Phone" : r.label === "tablet" ? "Tablet" : "💻 Computer" })),
  };
}

/* ───────────────────────── Accounts ───────────────────────── */

export interface AccountRow {
  id: string; name: string; email: string; role: "admin" | "creator" | "customer";
  store: { id: string; name: string; handle: string; status: string } | null;
  country: string | null; joined: string; lastSeen: string | null; banned: boolean;
  /** Store has sales or payouts: must be kept, so the account can only be banned. */
  hasSales?: boolean;
}

export async function getAccounts(): Promise<AccountRow[]> {
  if (isDemoMode) return DEMO_ACCOUNTS;
  const db = getAdminSupabase();
  const [{ data: users }, { data: stores }, { data: seen }, { data: sold }, { data: paid }] = await Promise.all([
    db.from("imaket_users").select("id, full_name, email, role, country, created_at, is_banned").order("created_at", { ascending: false }).limit(5000),
    db.from("imaket_creators").select("id, user_id, store_name, handle, status"),
    db.rpc("imaket_accounts_last_seen"),
    db.from("imaket_order_items").select("creator_id").limit(20000),
    db.from("imaket_payouts").select("creator_id").limit(20000),
  ]);
  const withSales = new Set([...(sold ?? []), ...(paid ?? [])].map((r) => r.creator_id as string));
  const storeBy = new Map((stores ?? []).map((s) => [s.user_id as string, s]));
  const seenBy = new Map(((seen ?? []) as { user_id: string; last_seen: string | null }[]).map((s) => [s.user_id, s.last_seen]));
  return (users ?? []).map((u) => {
    const s = storeBy.get(u.id);
    return {
      id: u.id, name: u.full_name ?? u.email.split("@")[0], email: u.email, role: u.role, country: u.country ?? null,
      joined: u.created_at, lastSeen: seenBy.get(u.id) ?? null, banned: !!u.is_banned,
      store: s ? { id: s.id, name: s.store_name, handle: s.handle, status: s.status } : null,
      hasSales: s ? withSales.has(s.id) : false,
    };
  });
}

/* ───────────────────────── Activity feed ───────────────────────── */

export interface Activity { id: string; kind: "account" | "store" | "product" | "order" | "report" | "payout" | "sale"; text: string; strong: string; extra?: string; at: string; href?: string }

export async function getActivity(limit = 12): Promise<Activity[]> {
  if (isDemoMode) return DEMO_ACTIVITY;
  const db = getAdminSupabase();
  const [users, stores, products, orders, reports, payouts, sales] = await Promise.all([
    db.from("imaket_users").select("id, full_name, email, created_at").order("created_at", { ascending: false }).limit(limit),
    db.from("imaket_creators").select("id, store_name, handle, status, created_at").order("created_at", { ascending: false }).limit(limit),
    db.from("imaket_products").select("id, title, created_at, creator:imaket_creators(store_name)").order("created_at", { ascending: false }).limit(limit),
    db.from("imaket_orders").select("id, total, currency, paid_at, items:imaket_order_items(title)").not("paid_at", "is", null).order("paid_at", { ascending: false }).limit(limit),
    db.from("imaket_reports").select("id, listing, created_at").order("created_at", { ascending: false }).limit(limit),
    db.from("imaket_payouts").select("id, amount, currency, requested_at, creator:imaket_creators(store_name)").order("requested_at", { ascending: false }).limit(limit),
    db.from("imaket_recorded_sales").select("id, title, quantity, created_at, creator:imaket_creators(store_name)").gt("quantity", 0).order("created_at", { ascending: false }).limit(limit),
  ]);
  const money = (n: number, c: string) => new Intl.NumberFormat("en", { style: "currency", currency: c, maximumFractionDigits: 0 }).format(Number(n)).replace("ZMW", "K");
  const one = <T,>(v: T | T[] | null | undefined): T | undefined => (Array.isArray(v) ? v[0] : v ?? undefined);
  const all: Activity[] = [
    ...(users.data ?? []).map((u) => ({ id: `u${u.id}`, kind: "account" as const, strong: u.full_name ?? u.email.split("@")[0], text: "created an account", at: u.created_at, href: "/admin/accounts" })),
    ...(stores.data ?? []).map((s) => ({ id: `s${s.id}`, kind: "store" as const, strong: s.store_name, text: s.status === "pending" ? "asked to open a store" : "opened a store", at: s.created_at, href: s.status === "pending" ? "/admin/accounts" : "/admin/creators" })),
    ...(products.data ?? []).map((p) => ({ id: `p${p.id}`, kind: "product" as const, strong: one(p.creator as { store_name: string } | { store_name: string }[])?.store_name ?? "A store", text: "added a product:", extra: p.title, at: p.created_at, href: "/admin/moderation" })),
    ...(orders.data ?? []).map((o) => ({ id: `o${o.id}`, kind: "order" as const, strong: `New order ${money(o.total, o.currency)}`, text: "—", extra: (o.items as { title: string }[] | null)?.map((i) => i.title).join(", ") ?? "", at: o.paid_at as string, href: "/admin/transactions" })),
    ...(reports.data ?? []).map((r) => ({ id: `r${r.id}`, kind: "report" as const, strong: "A listing was reported:", text: "", extra: r.listing, at: r.created_at, href: "/admin/moderation" })),
    ...(sales.data ?? []).map((r) => ({ id: `w${r.id}`, kind: "sale" as const, strong: one(r.creator as { store_name: string } | { store_name: string }[])?.store_name ?? "A store", text: `sold ${r.quantity} ×`, extra: r.title, at: r.created_at, href: "/admin/transactions" })),
    ...(payouts.data ?? []).map((p) => ({ id: `y${p.id}`, kind: "payout" as const, strong: one(p.creator as { store_name: string } | { store_name: string }[])?.store_name ?? "A store", text: `asked for a payout of ${money(p.amount, p.currency)}`, at: p.requested_at, href: "/admin/payouts" })),
  ];
  return all.filter((a) => a.at).sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, limit);
}

/* ───────────────────────── Top stores / products ───────────────────────── */

export async function getTopSellers(days = 30): Promise<{ stores: Row[]; products: Row[] }> {
  if (isDemoMode) return {
    stores: [{ label: "Thandi Wellness", value: 38200 }, { label: "Chitenge Co.", value: 31050 }, { label: "Lusaka Prints", value: 22400 }, { label: "Harare Threads", value: 15800 }, { label: "Ruka Beauty", value: 9300 }],
    products: [{ label: "Chitenge Weekender Tote", value: 212 }, { label: "The Lusaka Budget Planner", value: 188 }, { label: "Ndola Wedding Planner", value: 140 }, { label: "Kitenge Shirt", value: 96 }, { label: "Shea Body Butter", value: 71 }],
  };
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const { data } = await getAdminSupabase().from("imaket_order_items")
    .select("title, quantity, line_total, creator:imaket_creators(store_name), order:imaket_orders!inner(paid_at)")
    .gte("order.paid_at", since).limit(5000);
  const stores = new Map<string, number>(), products = new Map<string, number>();
  for (const i of (data ?? []) as { title: string; quantity: number | null; line_total: number; creator: { store_name: string } | { store_name: string }[] | null }[]) {
    const c = Array.isArray(i.creator) ? i.creator[0] : i.creator;
    const q = i.quantity ?? 1;
    if (c) stores.set(c.store_name, (stores.get(c.store_name) ?? 0) + Number(i.line_total));
    products.set(i.title, (products.get(i.title) ?? 0) + q);
  }
  // Sales stores recorded after WhatsApp orders count too.
  const { data: rec } = await getAdminSupabase().from("imaket_recorded_sales")
    .select("title, quantity, unit_price, creator:imaket_creators(store_name)").gte("created_at", since).limit(20000);
  for (const r of (rec ?? []) as { title: string; quantity: number; unit_price: number; creator: { store_name: string } | { store_name: string }[] | null }[]) {
    const c = Array.isArray(r.creator) ? r.creator[0] : r.creator;
    if (c) stores.set(c.store_name, (stores.get(c.store_name) ?? 0) + Number(r.unit_price) * r.quantity);
    products.set(r.title, (products.get(r.title) ?? 0) + r.quantity);
  }
  const top = (m: Map<string, number>) => [...m].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, value]) => ({ label, value: Math.round(value) }));
  return { stores: top(stores), products: top(products) };
}

/* ───────────────────────── Demo data ───────────────────────── */

function demoVisitorStats(since: Date, bucket: VisitorStats["bucket"], steps: number): VisitorStats {
  const scale = bucket === "hour" ? 0.06 : bucket === "month" ? 30 : 1;
  const series = Array.from({ length: steps }, (_, i) => {
    const d = new Date(since);
    if (bucket === "hour") d.setHours(i); else if (bucket === "day") d.setDate(d.getDate() + i); else d.setMonth(d.getMonth() + i);
    const visitors = Math.max(0, Math.round((180 + i * (bucket === "day" ? 9 : 25) + 60 * Math.sin(i / 2.3)) * scale));
    return { t: d.toISOString(), visitors, views: Math.round(visitors * 2.7), signups: Math.round(visitors * 0.034) };
  });
  const visitors = series.reduce((a, s) => a + s.visitors, 0);
  const pct = (n: number) => Math.round(visitors * n);
  return {
    visitors, views: series.reduce((a, s) => a + s.views, 0), prevVisitors: Math.round(visitors / 1.32), online: 23,
    signups: series.reduce((a, s) => a + s.signups, 0), series, bucket,
    sources: [["WhatsApp", 0.33], ["Facebook", 0.23], ["Google", 0.14], ["Typed the address", 0.1], ["Instagram", 0.07], ["TikTok", 0.05]].map(([l, p]) => ({ label: l as string, value: pct(p as number) })),
    pages: [["Home", 0.55], ["/p/chitenge-weekender-tote", 0.19], ["/marketplace?audience=women", 0.15], ["/thandi-wellness", 0.1], ["/p/lusaka-budget-planner", 0.09], ["/register", 0.08]].map(([l, p]) => ({ label: l as string, value: pct((p as number) * 2.7) })),
    countries: [["ZM", 0.59], ["ZA", 0.12], ["MW", 0.07], ["ZW", 0.06], ["KE", 0.04]].map(([c, p]) => ({ label: countryName(c as string), value: pct(p as number) })),
    devices: [{ label: "📱 Phone", value: pct(0.81) }, { label: "💻 Computer", value: pct(0.16) }, { label: "Tablet", value: pct(0.03) }],
  };
}

const ago = (h: number) => new Date(Date.now() - h * 3600000).toISOString();
const DEMO_ACCOUNTS: AccountRow[] = [
  { id: "a1", name: "Chanda Mwila", email: "chanda.m@example.com", role: "creator", store: { id: "s1", name: "Chanda Prints", handle: "chanda", status: "active" }, country: "ZM", joined: ago(1.5), lastSeen: ago(0.2), banned: false },
  { id: "a2", name: "Natasha Phiri", email: "natasha.p@example.com", role: "customer", store: null, country: "ZM", joined: ago(3), lastSeen: ago(2.9), banned: false },
  { id: "a3", name: "Kelvin Banda", email: "kbanda@example.com", role: "customer", store: { id: "s3", name: "Banda Leather Co.", handle: "banda-leather", status: "pending" }, country: "MW", joined: ago(14), lastSeen: ago(13.5), banned: false },
  { id: "a4", name: "Lindiwe Dube", email: "lindiwe@example.com", role: "customer", store: null, country: "ZA", joined: ago(17), lastSeen: ago(4), banned: false },
  { id: "a5", name: "Ruth Kabwe", email: "ruth.k@example.com", role: "customer", store: { id: "s5", name: "Ruka Beauty", handle: "ruka", status: "pending" }, country: "ZM", joined: ago(22), lastSeen: ago(20), banned: false },
  { id: "a6", name: "Tariro Moyo", email: "tariro@example.com", role: "creator", store: { id: "s6", name: "Harare Threads", handle: "harare-threads", status: "active" }, country: "ZW", joined: ago(44), lastSeen: ago(16), banned: false, hasSales: true },
  { id: "a7", name: "Joseph Lungu", email: "jlungu@example.com", role: "customer", store: null, country: "ZM", joined: ago(50), lastSeen: ago(49.9), banned: false },
  { id: "a8", name: "Grace Nyirenda", email: "grace.ny@example.com", role: "customer", store: null, country: "ZM", joined: ago(66), lastSeen: ago(21), banned: false },
];
const DEMO_ACTIVITY: Activity[] = [
  { id: "1", kind: "store", strong: "Chanda Prints", text: "opened a store", at: ago(0.03) },
  { id: "2", kind: "sale", strong: "Thandi Makes", text: "sold 2 ×", extra: "Chitenge Weekender Tote", at: ago(0.1) },
  { id: "3", kind: "product", strong: "Thandi Wellness", text: "added a product:", extra: "Ndola Wedding Planner", at: ago(0.25) },
  { id: "4", kind: "account", strong: "Natasha Phiri", text: "created an account", at: ago(1) },
  { id: "5", kind: "report", strong: "A listing was reported:", text: "", extra: "Copy of Lusaka Planner", at: ago(1.2) },
  { id: "6", kind: "payout", strong: "Harare Threads", text: "asked for a payout of K2,300", at: ago(2) },
  { id: "7", kind: "order", strong: "New order K150", text: "—", extra: "The Lusaka Budget Planner", at: ago(3) },
];

/** Sales stores recorded after WhatsApp orders, for the admin Overview. */
export async function getRecordedSales(days = 30): Promise<{ count: number; value: number; today: number }> {
  if (isDemoMode) return { count: 412, value: 96350, today: 14 };
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const { data } = await getAdminSupabase().from("imaket_recorded_sales").select("quantity, unit_price, created_at").gte("created_at", since).limit(50000);
  let count = 0, value = 0, t = 0;
  for (const r of (data ?? []) as { quantity: number; unit_price: number; created_at: string }[]) {
    count += r.quantity; value += r.quantity * Number(r.unit_price);
    if (new Date(r.created_at) >= today) t += r.quantity;
  }
  return { count, value, today: t };
}

// ---------- Runway (admin) ----------
export interface RunwayAdminProduct { id: string; title: string; cover_url: string; store: string; creator_id: string; price: number; currency: string }
export interface RunwayAdminLook { id: string; title: string; photo_url: string | null; photo_style: "cutout" | "card"; status: string; store: string; products: number }

/** Every look on the runway, and the live clothes that still walk it as plain photo cards. */
export async function getRunwayAdmin(): Promise<{ looks: RunwayAdminLook[]; cards: RunwayAdminProduct[] }> {
  if (isDemoMode) {
    return {
      looks: [],
      cards: [1, 2, 3].map((i) => ({ id: `demo-card-${i}`, title: ["Linen suit", "Column gown", "Kaunda suit"][i - 1], cover_url: `/runway-demo/photo${i}.jpg`,
        store: "Jack Clothing Brand", creator_id: "cr-mutale", price: [1250, 1650, 890][i - 1], currency: "ZMW" })),
    };
  }
  const db = getAdminSupabase();
  const [{ data: looks }, { data: products }] = await Promise.all([
    db.from("imaket_looks").select("id, title, photo_url, photo_style, status, product_ids, creator:imaket_creators(store_name)").order("created_at", { ascending: false }),
    db.from("imaket_products").select("id, title, cover_url, price, currency, creator_id, creator:imaket_creators!inner(store_name, status)")
      .eq("status", "published").eq("type", "physical").eq("creator.status", "active").not("cover_url", "is", null)
      .order("published_at", { ascending: false }).limit(60),
  ]);
  type L = { id: string; title: string; photo_url: string | null; photo_style: "cutout" | "card"; status: string; product_ids: string[]; creator: { store_name: string } | null };
  type P = { id: string; title: string; cover_url: string; price: number; currency: string; creator_id: string; creator: { store_name: string } | null };
  const ls = (looks as unknown as L[] | null) ?? [];
  const used = new Set(ls.flatMap((l) => l.product_ids));
  return {
    looks: ls.map((l) => ({ id: l.id, title: l.title, photo_url: l.photo_url, photo_style: l.photo_style, status: l.status, store: l.creator?.store_name ?? "", products: l.product_ids.length })),
    cards: ((products as unknown as P[] | null) ?? []).filter((p) => !used.has(p.id))
      .map((p) => ({ id: p.id, title: p.title, cover_url: p.cover_url, store: p.creator?.store_name ?? "", creator_id: p.creator_id, price: p.price, currency: p.currency })),
  };
}
