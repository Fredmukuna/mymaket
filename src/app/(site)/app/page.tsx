import type { Metadata } from "next";
import QRCode from "qrcode";
import { Monitor, Share, Smartphone, SquarePlus, Download, MoreVertical } from "lucide-react";
import { InstallAppButton } from "@/components/pwa/install-app";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: "Get the app",
  description: "Install myMaket on your phone or computer. Free, no app store needed.",
};

export default async function GetTheAppPage() {
  const url = `${env.appUrl.replace(/\/$/, "")}/app?source=qr`;
  const qr = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#FFFFFF" } });

  return (
    <div className="container max-w-6xl py-12 sm:py-16">
      <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-brand">Free · No app store needed</p>
          <h1 className="text-[2.6rem] leading-[1.05] sm:text-[3.4rem]">Get myMaket on your phone</h1>
          <p className="mt-4 max-w-xl text-lg">
            Install myMaket and it sits on your home screen like any other app. It opens full screen, loads fast and takes almost no space.
          </p>
          <InstallAppButton label="Install the app" className="mt-8 h-14 rounded-full bg-black px-7 text-lg font-semibold text-white hover:opacity-90" />
          <p className="mt-3 text-sm text-muted">On a computer? Scan the code with your phone camera.</p>
        </div>

        <div className="mx-auto w-full max-w-sm">
          <div className="border-[6px] border-black bg-white p-6 text-center">
            <div className="mx-auto aspect-square w-full max-w-[260px] [&>svg]:h-full [&>svg]:w-full" role="img" aria-label="QR code to open myMaket on your phone" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="mt-4 text-lg font-semibold">Scan to install</p>
            <p className="text-sm text-muted">Point your phone camera at the code, then tap the link.</p>
          </div>
        </div>
      </div>

      <div className="mt-16 grid gap-6 md:grid-cols-3">
        <section className="card p-6">
          <Smartphone className="mb-3 h-7 w-7 text-brand" aria-hidden />
          <h2 className="mb-3 text-xl">Android</h2>
          <ol className="space-y-2 text-base">
            <li>1. Open myMaket in <b>Chrome</b>.</li>
            <li>2. Tap <b>Install the app</b> above, or the <MoreVertical className="inline h-4 w-4 align-[-2px]" aria-label="menu" /> menu, then <b>Install app</b>.</li>
            <li>3. Tap <b>Install</b>. myMaket appears on your home screen.</li>
          </ol>
        </section>
        <section className="card p-6">
          <Smartphone className="mb-3 h-7 w-7 text-brand" aria-hidden />
          <h2 className="mb-3 text-xl">iPhone & iPad</h2>
          <ol className="space-y-2 text-base">
            <li>1. Open myMaket in <b>Safari</b>.</li>
            <li>2. Tap <b>Share</b> <Share className="inline h-4 w-4 align-[-2px]" aria-label="Share" /> at the bottom.</li>
            <li>3. Tap <b>Add to Home Screen</b> <SquarePlus className="inline h-4 w-4 align-[-2px]" aria-hidden />, then <b>Add</b>.</li>
          </ol>
        </section>
        <section className="card p-6">
          <Monitor className="mb-3 h-7 w-7 text-brand" aria-hidden />
          <h2 className="mb-3 text-xl">Computer</h2>
          <ol className="space-y-2 text-base">
            <li>1. Open myMaket in <b>Chrome</b> or <b>Edge</b>.</li>
            <li>2. Click <b>Install the app</b> above, or the <Download className="inline h-4 w-4 align-[-2px]" aria-hidden /> icon in the address bar.</li>
            <li>3. Click <b>Install</b>. It opens in its own window.</li>
          </ol>
        </section>
      </div>
    </div>
  );
}
