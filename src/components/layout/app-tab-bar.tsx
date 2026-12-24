"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, Home, Search, ShoppingBag, Store, User, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCart } from "@/store/cart";

/**
 * Only shown when myMaket runs as the installed app (see the data-app flag set in
 * the root layout). On the normal website these stay hidden by the .app-only class.
 */
export function AppTabBar({ accountHref, signedIn }: { accountHref: string; signedIn: boolean }) {
  const path = usePathname();
  const sp = useSearchParams();
  const count = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const cartOpen = useCart((s) => s.open);
  const setCart = useCart((s) => s.setOpen);
  const [search, setSearch] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isHome = path === "/";
  const isShop = path.startsWith("/marketplace") && !sp.get("q") || path.startsWith("/p/");
  const isAccount = ["/dashboard", "/login", "/register", "/creator", "/admin"].some((p) => path.startsWith(p));
  const active = search ? "search" : cartOpen ? "cart" : isHome ? "home" : isShop ? "shop" : isAccount ? "account" : "";

  const tab = (on: boolean) => cn(
    "relative flex flex-1 flex-col items-center justify-center gap-0.5 pt-1.5 text-[11px] font-semibold tracking-wide transition-colors",
    on ? "text-black" : "text-black/50",
  );
  const pill = (on: boolean) => cn("grid h-8 w-14 place-items-center rounded-full transition-colors", on && "bg-lime");

  return (
    <>
      <nav aria-label="App" className="app-only fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 backdrop-blur"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="mx-auto flex h-16 max-w-lg items-stretch">
          <Link href="/" className={tab(active === "home")} aria-current={active === "home" ? "page" : undefined}>
            <span className={pill(active === "home")}><Home className="h-[22px] w-[22px]" strokeWidth={2.2} /></span>Home
          </Link>
          <Link href="/marketplace" className={tab(active === "shop")} aria-current={active === "shop" ? "page" : undefined}>
            <span className={pill(active === "shop")}><Store className="h-[22px] w-[22px]" strokeWidth={2.2} /></span>Shop
          </Link>
          <button type="button" onClick={() => setSearch(true)} className={tab(active === "search")}>
            <span className={pill(active === "search")}><Search className="h-[22px] w-[22px]" strokeWidth={2.2} /></span>Search
          </button>
          <button type="button" onClick={() => setCart(true)} className={tab(active === "cart")} aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}>
            <span className={cn(pill(active === "cart"), "relative")}>
              <ShoppingBag className="h-[22px] w-[22px]" strokeWidth={2.2} />
              {mounted && count > 0 && (
                <span className="absolute -right-0.5 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-black px-1 text-[10px] font-bold text-white">{count}</span>
              )}
            </span>Cart
          </button>
          <Link href={accountHref} className={tab(active === "account")} aria-current={active === "account" ? "page" : undefined}>
            <span className={pill(active === "account")}><User className="h-[22px] w-[22px]" strokeWidth={2.2} /></span>{signedIn ? "Account" : "Log in"}
          </Link>
        </div>
      </nav>
      <SearchSheet open={search} onClose={() => setSearch(false)} />
    </>
  );
}

const QUICK: [string, string][] = [
  ["/marketplace", "All products"],
  ["/marketplace?audience=men", "Men"],
  ["/marketplace?audience=women", "Women"],
  ["/marketplace?new=1", "New in"],
];

function SearchSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 120); }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div role="dialog" aria-modal="true" aria-label="Search" className="app-only fixed inset-0 z-50 flex flex-col bg-white"
          style={{ paddingTop: "env(safe-area-inset-top)" }}
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.18 }}>
          <form role="search" className="flex items-center gap-2 border-b border-black/10 px-3 py-3"
            onSubmit={(e) => { e.preventDefault(); if (!q.trim()) return; onClose(); router.push(`/marketplace?q=${encodeURIComponent(q.trim())}`); }}>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-black/60" />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} type="search" enterKeyHint="search" aria-label="Search products and stores"
                placeholder="Search products and stores" className="h-12 w-full rounded-full bg-surface-2 pl-11 pr-4 text-base focus:outline-none focus:ring-2 focus:ring-brand" />
            </div>
            <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full" aria-label="Close search"><X className="h-6 w-6" /></button>
          </form>
          <div className="px-4 py-5">
            <p className="mb-3 text-sm font-semibold text-black/60">Browse</p>
            <div className="flex flex-wrap gap-2">
              {QUICK.map(([href, label]) => (
                <Link key={href} href={href} onClick={onClose} className="rounded-full border border-black/20 px-4 py-2.5 text-[15px] font-medium active:bg-lime">{label}</Link>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** App header: back arrow on inner pages, logo in the middle. */
export function AppBackButton() {
  const path = usePathname();
  const router = useRouter();
  if (path === "/") return null;
  return (
    <button type="button" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
      className="app-only absolute left-1.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full" aria-label="Go back">
      <ChevronLeft className="h-7 w-7" strokeWidth={2.2} />
    </button>
  );
}
