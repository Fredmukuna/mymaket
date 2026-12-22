"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download, Search, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Avatar } from "@/components/ui/primitives";
import { cn, formatDate } from "@/lib/utils";

export interface AccountView {
  id: string; name: string; email: string; role: "admin" | "creator" | "customer";
  store: { id: string; name: string; handle: string; status: string } | null;
  country: string | null; countryLabel: string; joined: string; lastSeen: string | null; banned: boolean; hasSales?: boolean;
}

type Filter = "all" | "customer" | "creator" | "pending";
const FILTERS: [Filter, string][] = [["all", "Everyone"], ["customer", "Customers"], ["creator", "Creators"], ["pending", "Pending stores"]];

function when(d: string | null) {
  if (!d) return "—";
  const t = new Date(d), now = new Date();
  const y = new Date(now); y.setDate(now.getDate() - 1);
  const time = t.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  if (t.toDateString() === now.toDateString()) return `Today ${time}`;
  if (t.toDateString() === y.toDateString()) return `Yesterday ${time}`;
  return formatDate(t, { day: "numeric", month: "short", year: t.getFullYear() === now.getFullYear() ? undefined : "numeric" });
}

function TypeBadge({ a }: { a: AccountView }) {
  if (a.banned) return <span className="rounded-full bg-danger/10 px-2.5 py-0.5 text-xs font-semibold text-danger">Banned</span>;
  if (a.role === "admin") return <span className="rounded-full bg-black px-2.5 py-0.5 text-xs font-semibold text-lime">Admin</span>;
  if (a.store?.status === "pending") return <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#92400E]">Store pending</span>;
  if (a.store) return <span className="rounded-full bg-black px-2.5 py-0.5 text-xs font-semibold text-lime">Creator</span>;
  return <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">Customer</span>;
}

export function AccountsTable({ accounts }: { accounts: AccountView[] }) {
  const [deleting, setDeleting] = useState<AccountView | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [country, setCountry] = useState("");
  const countries = useMemo(() => [...new Map(accounts.filter((a) => a.country).map((a) => [a.country!, a.countryLabel])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [accounts]);

  const rows = accounts.filter((a) => {
    if (filter === "customer" && (a.store || a.role === "admin")) return false;
    if (filter === "creator" && !(a.store && a.store.status !== "pending")) return false;
    if (filter === "pending" && a.store?.status !== "pending") return false;
    if (country && a.country !== country) return false;
    const s = q.trim().toLowerCase();
    return !s || a.name.toLowerCase().includes(s) || a.email.toLowerCase().includes(s) || a.store?.name.toLowerCase().includes(s);
  });

  function download() {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [["Name", "Email", "Type", "Store", "Country", "Joined", "Last seen"].join(",")];
    for (const a of rows) {
      const type = a.role === "admin" ? "Admin" : a.store ? (a.store.status === "pending" ? "Store pending" : "Creator") : "Customer";
      lines.push([a.name, a.email, type, a.store?.name ?? "", a.countryLabel.replace(/^\S+\s/, ""), a.joined, a.lastSeen ?? ""].map((v) => esc(String(v))).join(","));
    }
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `mymaket-accounts-${new Date().toISOString().slice(0, 10)}.csv` });
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <label className="flex h-10 min-w-[220px] flex-1 items-center gap-2 border border-black/20 px-3 focus-within:border-black">
          <Search className="h-4 w-4 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, email or store…" className="w-full bg-transparent text-sm outline-none" aria-label="Search accounts" />
        </label>
        {FILTERS.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setFilter(id)}
            className={cn("h-10 rounded-full border px-4 text-sm", filter === id ? "border-black bg-black text-white" : "border-black/20 hover:border-black")}>{label}</button>
        ))}
        <select value={country} onChange={(e) => setCountry(e.target.value)} className="h-10 rounded-full border border-black/20 bg-white px-4 text-sm" aria-label="Country">
          <option value="">All countries</option>
          {countries.map(([c, label]) => <option key={c} value={c}>{label}</option>)}
        </select>
        <button type="button" onClick={download} className="inline-flex h-10 items-center gap-2 rounded-full border border-black px-4 text-sm font-semibold hover:bg-black hover:text-white">
          <Download className="h-4 w-4" /> Download list
        </button>
      </div>

      <p className="mb-2 text-sm text-muted">{rows.length.toLocaleString()} {rows.length === 1 ? "account" : "accounts"}</p>
      <div className="-mx-5 overflow-x-auto sm:mx-0">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-black/20 text-left text-muted">
              <th className="px-3 py-2.5 font-medium">Name</th><th className="px-3 py-2.5 font-medium">Email</th><th className="px-3 py-2.5 font-medium">Type</th>
              <th className="px-3 py-2.5 font-medium">Country</th><th className="px-3 py-2.5 font-medium">Joined</th><th className="px-3 py-2.5 font-medium">Last seen</th><th className="px-3 py-2.5"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="border-b border-black/10">
                <td className="px-3 py-3">
                  <span className="flex items-center gap-3">
                    <Avatar name={a.name} size={32} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{a.name}</span>
                      {a.store && <span className="block truncate text-xs text-brand">{a.store.name} · /{a.store.handle}</span>}
                    </span>
                  </span>
                </td>
                <td className="px-3 py-3"><a href={`mailto:${a.email}`} className="hover:underline">{a.email}</a></td>
                <td className="px-3 py-3"><TypeBadge a={a} /></td>
                <td className="px-3 py-3 whitespace-nowrap">{a.countryLabel}</td>
                <td className="px-3 py-3 whitespace-nowrap">{when(a.joined)}</td>
                <td className="px-3 py-3 whitespace-nowrap">{when(a.lastSeen)}</td>
                <td className="px-3 py-3 text-right">
                  {a.role !== "admin" && (
                    <button type="button" onClick={() => setDeleting(a)} aria-label={`Delete ${a.name}`} title="Delete account"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-danger/10 hover:text-danger">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className="px-3 py-10 text-center text-muted">No accounts match.</td></tr>}
          </tbody>
        </table>
      </div>
      <DeleteAccount account={deleting} onClose={() => setDeleting(null)} />
    </section>
  );
}

function DeleteAccount({ account, onClose }: { account: AccountView | null; onClose: () => void }) {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => { setTyped(""); onClose(); };
  const blocked = !!account?.hasSales;

  async function remove() {
    if (!account) return;
    setBusy(true);
    const res = await fetch(`/api/admin/accounts/${account.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return toast.error(data?.error ?? "Couldn't delete the account.");
    toast.success(`${account.name}'s account was deleted.`);
    close();
    router.refresh();
  }

  return (
    <Modal open={!!account} onClose={close} title={blocked ? "This account can't be deleted" : "Delete this account?"}
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" onClick={close} className="h-10 rounded-full border border-black/20 px-5 text-sm font-semibold hover:border-black">{blocked ? "OK" : "Cancel"}</button>
          {!blocked && (
            <button type="button" onClick={remove} disabled={typed !== "DELETE" || busy}
              className="h-10 rounded-full bg-danger px-5 text-sm font-semibold text-white disabled:opacity-40">{busy ? "Deleting…" : "Delete forever"}</button>
          )}
        </div>
      }>
      {account && (
        <div className="space-y-4 text-sm">
          <div className="flex items-center gap-3 border border-black/15 p-3">
            <Avatar name={account.name} size={36} />
            <span className="min-w-0"><b className="block truncate font-semibold">{account.name}</b><span className="block truncate text-muted">{account.email}</span></span>
          </div>
          {blocked ? (
            <p>The store <b>{account.store?.name}</b> has sales or payouts. Those records have to be kept for your accounts, so this account can&apos;t be deleted. To stop them using myMaket, <b>ban</b> them on the Users page and <b>suspend</b> the store on the Creators page.</p>
          ) : (
            <>
              <p>This permanently deletes their login, profile, wishlist, reviews, group posts and messages.{account.store && <> Their store <b>{account.store.name}</b> and all its products are deleted too.</>} Orders they placed are kept for your records, without their account.</p>
              <p className="font-semibold text-danger">This can&apos;t be undone.</p>
              <label className="block">
                <span className="mb-1.5 block">Type <b>DELETE</b> to confirm</span>
                <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="h-11 w-full border border-black/30 px-3 outline-none focus:border-black" aria-label="Type DELETE to confirm" />
              </label>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

export function StoreRequests({ stores }: { stores: { id: string; name: string; owner: string; country: string; handle: string }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  async function decide(id: string, status: "active" | "suspended") {
    setBusy(id);
    const res = await fetch(`/api/admin/creators/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    setBusy(null);
    if (!res.ok) return toast.error("Couldn't update the store.");
    toast.success(status === "active" ? "Store approved. It's live now." : "Store declined.");
    router.refresh();
  }
  if (!stores.length) return <p className="text-sm text-muted">No stores waiting. When “Approve stores before they go live” is on in Platform settings, new stores wait here.</p>;
  return (
    <ul className="divide-y">
      {stores.map((s) => (
        <li key={s.id} className="flex items-center gap-3 py-3">
          <Avatar name={s.name} size={36} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{s.name}</span>
            <span className="block truncate text-xs text-muted">{s.owner} · {s.country}</span>
          </span>
          <button type="button" disabled={busy === s.id} onClick={() => decide(s.id, "suspended")} className="h-8 rounded-full px-3 text-xs font-semibold text-muted hover:text-danger disabled:opacity-50">Decline</button>
          <button type="button" disabled={busy === s.id} onClick={() => decide(s.id, "active")} className="h-8 rounded-full bg-brand px-3 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50">Approve</button>
        </li>
      ))}
    </ul>
  );
}
