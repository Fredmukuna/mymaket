import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/providers";
import { PwaSetup } from "@/components/pwa/install-app";
import { env } from "@/lib/env";
import "./globals.css";

// Outfit (variable, 100–900) for headings and text — the EO Robotics Lab type system.
// Self-hosted so it loads with the page; the system stack covers the swap.
const outfit = localFont({ src: "./fonts/outfit-variable.woff2", variable: "--font-outfit", weight: "100 900", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: { default: `Home | ${env.appName}`, template: `%s | ${env.appName}` },
  description:
    "Sell e-books, courses, presets, coaching, event tickets and physical goods from one storefront. Customers pay with mobile money or card.",
  openGraph: { type: "website", siteName: env.appName },
  applicationName: "myMaket",
  appleWebApp: { capable: true, title: "myMaket", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

const APP_MODE_SCRIPT = `try{var s=sessionStorage,q=location.search;if(/[?&](source=app|app=1)\\b/.test(q))s.setItem("mm-app","1");if(/[?&]app=0\\b/.test(q))s.removeItem("mm-app");if(matchMedia("(display-mode: standalone)").matches||navigator.standalone||s.getItem("mm-app"))document.documentElement.setAttribute("data-app","1")}catch(e){}`;

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { color: "#2DD4BF" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={outfit.variable}>
      <head>
        {/* App mode: when opened from the installed app (or ?app=1 to preview), show the phone-app layout. Runs before paint so there's no flash. */}
        <script dangerouslySetInnerHTML={{ __html: APP_MODE_SCRIPT }} />
      </head>
      <body>
        <a href="#main" className="sr-only z-[100] rounded-full bg-black px-5 py-3 text-base font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to main content</a>
        <Providers>{children}</Providers>
        <PwaSetup />
      </body>
    </html>
  );
}
