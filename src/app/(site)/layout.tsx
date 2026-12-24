import { Suspense } from "react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { DemoBanner } from "@/components/layout/demo-banner";
import { NewsletterPopup } from "@/components/marketing/newsletter";
import { PageTracker } from "@/components/analytics/page-tracker";
import { Logo } from "@/components/layout/logo";
import { getSiteContent } from "@/lib/site-content";
import { getSiteFlags } from "@/lib/site-flags";
import { getSession } from "@/lib/auth";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [c, flags, session] = await Promise.all([getSiteContent(), getSiteFlags(), getSession()]);

  // Maintenance mode: everyone except admins sees a "back soon" page.
  if (flags.maintenance_mode && session?.user.role !== "admin") {
    return (
      <main id="main" className="flex min-h-screen flex-col items-center justify-center gap-6 bg-lime px-6 text-center text-black">
        <Logo size="lg" />
        <h1 className="max-w-xl text-[2.2rem] leading-tight sm:text-[2.8rem]">Back soon</h1>
        <p className="max-w-md text-lg">{flags.maintenance_message}</p>
        <a href="/login" className="text-sm underline underline-offset-4">Admin log in</a>
      </main>
    );
  }

  return (
    <>
      <DemoBanner />
      {flags.maintenance_mode && (
        <div role="region" aria-label="Maintenance notice" className="bg-[#FDE68A] px-3 py-2 text-center text-sm font-semibold text-black">Maintenance mode is on. Only admins can see the site right now.</div>
      )}
      {flags.announcement.enabled && flags.announcement.text && (
        <div className="bg-black px-3 py-2 text-center text-sm text-lime" role="region" aria-label="Announcement">{flags.announcement.text}</div>
      )}
      <SiteHeader />
      <main id="main">{children}</main>
      <div className="web-only"><SiteFooter /></div>
      {flags.newsletter_popup_enabled && <div className="web-only"><NewsletterPopup title={c.newsletter_title} text={c.newsletter_text} /></div>}
      <Suspense fallback={null}><PageTracker /></Suspense>
    </>
  );
}
