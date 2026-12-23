"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Switch } from "@/components/ui/primitives";

const PROVIDERS = [
  ["mobile_money", "Mobile money", "MTN, Airtel, Zamtel, M-Pesa via your aggregator"],
  ["flutterwave", "Flutterwave", "Cards, bank transfer, USSD, mobile money"],
  ["dusupay", "DusuPay", "Mobile money and cards across East and Southern Africa"],
  ["stripe", "Stripe", "International cards"],
  ["paypal", "PayPal", "USD, EUR and GBP stores only"],
] as const;

const FEATURES = [
  ["whatsapp_ordering", "Order on WhatsApp", "Customers send their order straight to the store on WhatsApp and pay the seller directly. Turn off once online payments are connected."],
  ["signups_enabled", "New sign-ups", "Let new people create accounts."],
  ["new_stores_enabled", "New stores", "Let people open their own store. Turn off to pause new sellers."],
  ["approve_new_stores", "Approve stores before they go live", "New stores wait for you in New accounts → Store requests."],
  ["groups_enabled", "Groups", "The Groups page and community posts."],
  ["members_enabled", "Members page", "The public list of members."],
  ["affiliates_enabled", "Affiliate links", "Let people earn commission by sharing products."],
  ["newsletter_popup_enabled", "Newsletter pop-up", "Show the welcome-code pop-up to new visitors."],
  ["reviews_enabled", "Reviews", "Let buyers leave star reviews on products."],
] as const;
type FeatureKey = (typeof FEATURES)[number][0];

const ON_BY_DEFAULT: Record<FeatureKey, boolean> = {
  whatsapp_ordering: true, signups_enabled: true, new_stores_enabled: true, approve_new_stores: false, groups_enabled: true,
  members_enabled: true, affiliates_enabled: true, newsletter_popup_enabled: true, reviews_enabled: true,
};

export function PlatformSettingsForm({ settings, configured }: { settings: Record<string, unknown>; configured: Record<string, boolean> }) {
  const router = useRouter();
  const ann = (settings.announcement as { enabled?: boolean; text?: string } | undefined) ?? {};
  const [s, setS] = useState({
    fee_percent: String(settings.fee_percent ?? 5),
    payout_hold_days: String(settings.payout_hold_days ?? 7),
    auto_approve_products: Boolean(settings.auto_approve_products),
    maintenance_mode: Boolean(settings.maintenance_mode),
    maintenance_message: String(settings.maintenance_message ?? "We're making myMaket better. Back in a few minutes!"),
    enabled_providers: (settings.enabled_providers as string[]) ?? [],
    announcement: { enabled: Boolean(ann.enabled), text: ann.text ?? "" },
    ...(Object.fromEntries(FEATURES.map(([k]) => [k, settings[k] === undefined ? ON_BY_DEFAULT[k] : Boolean(settings[k])])) as Record<FeatureKey, boolean>),
  });
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const fee = Number(s.fee_percent);
    if (Number.isNaN(fee) || fee < 0 || fee > 30) return toast.error("Platform fee must be between 0 and 30%.");
    if (s.announcement.enabled && !s.announcement.text.trim()) return toast.error("Write the announcement text, or switch the bar off.");
    if (s.maintenance_mode && !confirm("Maintenance mode closes the site for everyone except admins. Turn it on?")) return;
    setBusy(true);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...s, fee_percent: fee, payout_hold_days: Number(s.payout_hold_days) }),
    });
    setBusy(false);
    if (!res.ok) return toast.error("Couldn't save settings.");
    toast.success("Settings saved");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="grid gap-6 xl:grid-cols-2 xl:items-start">
      <div className="space-y-6">
        <section className="card p-6">
          <h2 className="mb-1 font-sans text-base font-semibold tracking-normal">Site features</h2>
          <p className="mb-3 text-sm text-muted">Switch parts of myMaket on or off for everyone.</p>
          <div className="divide-y">
            {FEATURES.map(([k, label, desc]) => (
              <div key={k} className="py-3"><Switch label={label} description={desc} checked={s[k]} onChange={(v) => setS({ ...s, [k]: v })} /></div>
            ))}
          </div>
        </section>

        <section className="card p-6">
          <h2 className="mb-1 font-sans text-base font-semibold tracking-normal">Payment methods</h2>
          <p className="mb-4 text-sm text-muted">A method only appears at checkout when it&apos;s enabled here and its API keys are set in the environment.</p>
          <div className="divide-y">
            {PROVIDERS.map(([id, label, desc]) => (
              <div key={id} className="py-3">
                <Switch label={label} checked={s.enabled_providers.includes(id)}
                  description={`${desc}${configured[id] ? "" : " · keys not configured"}`}
                  onChange={(v) => setS({ ...s, enabled_providers: v ? [...s.enabled_providers, id] : s.enabled_providers.filter((x) => x !== id) })} />
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="space-y-6">
        <section className="card space-y-4 p-6">
          <h2 className="font-sans text-base font-semibold tracking-normal">Announcement bar</h2>
          {s.announcement.text.trim() && (
            <div className="bg-black px-3 py-2.5 text-center text-sm text-lime">{s.announcement.text}</div>
          )}
          <Input label="Message" name="announcement" maxLength={160} placeholder="e.g. Festive sale: 25% off with TEES25 until 31 Dec"
            value={s.announcement.text} onChange={(e) => setS({ ...s, announcement: { ...s.announcement, text: e.target.value } })} />
          <Switch label="Show at the top of every page" checked={s.announcement.enabled} onChange={(v) => setS({ ...s, announcement: { ...s.announcement, enabled: v } })} />
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-sans text-base font-semibold tracking-normal">Maintenance mode</h2>
          <Switch label="Close the site for maintenance" description="Visitors see a “Back soon” page and checkout is paused. You and other admins can still use everything."
            checked={s.maintenance_mode} onChange={(v) => setS({ ...s, maintenance_mode: v })} />
          <Input label="Message visitors see" name="maintenance_message" maxLength={200} value={s.maintenance_message} onChange={(e) => setS({ ...s, maintenance_message: e.target.value })} />
        </section>

        <section className="card grid gap-4 p-6 sm:grid-cols-2">
          <h2 className="font-sans text-base font-semibold tracking-normal sm:col-span-2">Fees and payouts</h2>
          <Input label="Platform fee (%)" name="fee" inputMode="decimal" value={s.fee_percent} onChange={(e) => setS({ ...s, fee_percent: e.target.value })} hint="Applied to new orders only" />
          <Input label="Clearing period (days)" name="hold" inputMode="numeric" value={s.payout_hold_days} onChange={(e) => setS({ ...s, payout_hold_days: e.target.value.replace(/\D/g, "") })} hint="How long before sales can be withdrawn" />
        </section>

        <section className="card p-6">
          <h2 className="mb-3 font-sans text-base font-semibold tracking-normal">Products</h2>
          <Switch label="Approve new products automatically" description="Skip manual review. Products go live as soon as creators submit them." checked={s.auto_approve_products} onChange={(v) => setS({ ...s, auto_approve_products: v })} />
        </section>

        <Button type="submit" size="lg" loading={busy} className="w-full sm:w-auto">Save settings</Button>
      </div>
    </form>
  );
}
