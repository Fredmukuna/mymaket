import Link from "next/link";
import { Logo } from "./logo";
import { CartButton, CartDrawer } from "./cart-drawer";
import { MobileNav } from "./mobile-nav";
import { AccountMenu } from "./account-menu";
import { AppBackButton, AppTabBar } from "./app-tab-bar";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { getSiteFlags } from "@/lib/site-flags";

export const NAV = [
  ["/runway", "Runway"],
  ["/marketplace", "All Products"],
  ["/marketplace?audience=men", "Men"],
  ["/marketplace?audience=women", "Women"],
  ["/marketplace?new=1", "New"],
  ["/groups", "Groups"],
  ["/members", "Members"],
] as const;

export async function SiteHeader() {
  const [session, flags] = await Promise.all([getSession(), getSiteFlags()]);
  const hidden = new Set([...(flags.groups_enabled ? [] : ["/groups"]), ...(flags.members_enabled ? [] : ["/members"])]);
  const nav = NAV.filter(([href]) => !hidden.has(href));
  const user = session
    ? {
        name: session.user.full_name ?? session.user.email,
        avatar: session.user.avatar_url,
        isAdmin: session.user.role === "admin",
        isCreator: !!session.creator,
        handle: session.creator?.handle ?? null,
      }
    : null;

  return (
    <>
      <header className="app-header sticky top-0 z-40 bg-lime text-black">
        <div className="relative flex h-[62px] items-center px-2.5 sm:px-3">
          {/* mobile: account left */}
          <div className="web-only lg:hidden"><AccountMenu user={user} compact /></div>
          <AppBackButton />

          <nav className="hidden min-w-0 max-w-[calc(50%-90px)] items-center gap-0.5 overflow-x-auto scrollbar-none lg:flex" aria-label="Main">
            {nav.map(([href, label]) => (
              <Link key={href} href={href} className="shrink-0 whitespace-nowrap px-2.5 py-1.5 text-sm font-semibold hover:underline hover:underline-offset-4 focus-visible:[outline-offset:-3px] xl:text-base">
                {label}
              </Link>
            ))}
          </nav>

          <Logo className="absolute left-1/2 -translate-x-1/2" />

          <div className="ml-auto flex items-center gap-1">
            <div className="hidden lg:block"><AccountMenu user={user} /></div>
            <div className="web-only flex items-center gap-1">
              <CartButton />
              <MobileNav signedIn={!!user} hidden={[...hidden]} />
            </div>
          </div>
        </div>
      </header>
      <CartDrawer whatsapp={flags.whatsapp_ordering} />
      <Suspense fallback={null}>
        <AppTabBar signedIn={!!user}
          accountHref={!user ? "/login" : user.isAdmin ? "/admin" : user.isCreator ? "/creator" : "/dashboard"} />
      </Suspense>
    </>
  );
}
