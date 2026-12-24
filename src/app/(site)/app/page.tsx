import type { Metadata } from "next";
import QRCode from "qrcode";
import { Monitor, Share, Smartphone, SquarePlus, Download, MoreVertical } from "lucide-react";
import { InstallAppButton } from "@/components/pwa/install-app";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: "Get the app",
  description: "Install myMaket on your phone or computer. Free, no app store needed.",
};

const APK = "/downloads/mymaket.apk";
const APK_SIZE = "1 MB";

function AndroidIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M17.6 9.48l1.84-3.18a.38.38 0 00-.66-.38l-1.86 3.23a11.4 11.4 0 00-9.84 0L5.22 5.92a.38.38 0 00-.66.38L6.4 9.48A10.8 10.8 0 001 18h22a10.8 10.8 0 00-5.4-8.52zM7 15.25a1.25 1.25 0 111.25-1.25A1.25 1.25 0 017 15.25zm10 0A1.25 1.25 0 1118.25 14 1.25 1.25 0 0117 15.25z" />
    </svg>
  );
}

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
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={APK} download className="inline-flex h-14 items-center gap-2.5 rounded-full bg-black px-7 text-lg font-semibold text-white hover:opacity-90">
              <AndroidIcon className="h-6 w-6" /> Download for Android
            </a>
            <InstallAppButton label="Install the app" className="h-14 rounded-full border-2 border-black px-7 text-lg font-semibold hover:bg-black hover:text-white" />
          </div>
          <p className="mt-3 text-sm text-muted">Android app · {APK_SIZE} · iPhone: use Add to Home Screen (steps below).</p>
          <p className="mt-1 text-sm text-muted">On a computer? Scan the code with your phone camera.</p>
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
            <li>1. Tap <b>Download for Android</b>.</li>
            <li>2. Open the downloaded <b>myMaket.apk</b>. If asked, allow your browser to <b>install unknown apps</b>.</li>
            <li>3. Tap <b>Install</b>. myMaket appears with your other apps.</li>
          </ol>
          <a href={APK} download className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-black px-5 text-base font-semibold text-white hover:opacity-90">
            <AndroidIcon className="h-5 w-5" /> Download for Android
          </a>
          <p className="mt-3 text-sm text-muted">Rather not download a file? Open myMaket in Chrome, tap the <MoreVertical className="inline h-4 w-4 align-[-2px]" aria-label="menu" /> menu, then <b>Install app</b>.</p>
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
