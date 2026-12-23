import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/auth/forms";
import { getSiteFlags } from "@/lib/site-flags";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const [{ role }, flags] = await Promise.all([searchParams, getSiteFlags()]);
  if (!flags.signups_enabled) {
    return (
      <>
        <h1 className="text-[2.4rem]">Sign-ups are paused</h1>
        <p className="mb-8 mt-2 text-muted">We&apos;re not taking new accounts right now. Please check back soon.</p>
        <p className="mt-8 text-sm text-muted">Already have an account? <Link href="/login" className="underline underline-offset-4">Log in</Link></p>
      </>
    );
  }
  const storesOpen = flags.new_stores_enabled;
  const asCreator = storesOpen && role !== "customer";
  return (
    <>
      <h1 className="text-[2.4rem]">{asCreator ? "Open your store" : "Create an account"}</h1>
      <p className="mb-8 mt-2 text-muted">
        {storesOpen ? (flags.whatsapp_ordering ? "Free to start. Customers order straight to your WhatsApp and pay you directly." : "Free to start. You only pay 5% when you make a sale.") : "New stores are paused right now, but you can still sign up to shop."}
      </p>
      <RegisterForm defaultRole={asCreator ? "creator" : "customer"} />
      <p className="mt-8 text-center text-sm text-muted">Already have an account? <Link href="/login" className="underline underline-offset-4">Log in</Link></p>
    </>
  );
}
