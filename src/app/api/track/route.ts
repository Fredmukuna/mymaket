import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { getAdminSupabase, getServerSupabase } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/env";

/**
 * POST /api/track: one anonymous page view. The visitor id is a random value in a
 * first-party cookie; no IP address or fingerprint is stored. Bots are ignored.
 */
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp\/|preview|headless|lighthouse|pingdom|uptime|curl|wget|python|node-fetch/i;
const COOKIE = "mm_vid";

function sourceOf(host: string | null, utm: string | null): string | null {
  const s = (utm || host || "").toLowerCase();
  if (!s) return null;
  if (/whatsapp|wa\.me/.test(s)) return "WhatsApp";
  if (/facebook|fb\.com|fb\.me|^fb$/.test(s)) return "Facebook";
  if (/instagram|^ig$/.test(s)) return "Instagram";
  if (/tiktok/.test(s)) return "TikTok";
  if (/google/.test(s)) return "Google";
  if (/bing|duckduckgo|yahoo/.test(s)) return "Other search";
  if (/t\.co$|twitter|x\.com/.test(s)) return "X (Twitter)";
  if (/youtube|youtu\.be/.test(s)) return "YouTube";
  if (/linkedin|lnkd/.test(s)) return "LinkedIn";
  if (/telegram|t\.me/.test(s)) return "Telegram";
  return utm ? utm.slice(0, 40) : host!.replace(/^www\./, "").slice(0, 40);
}

function deviceOf(ua: string) {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|android/i.test(ua)) return "phone";
  return "computer";
}

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  if (isDemoMode || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res;

  const h = await headers();
  const ua = h.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return res;

  let body: { path?: string; referrer?: string } = {};
  try { body = await req.json(); } catch { return res; }
  let url: URL;
  try { url = new URL(String(body.path ?? "/"), "https://x"); } catch { return res; }
  const path = url.pathname.slice(0, 300);
  if (/^\/(admin|creator|dashboard|api)(\/|$)/.test(path)) return res;

  const own = (h.get("host") ?? "").toLowerCase();
  let refHost: string | null = null;
  try { refHost = body.referrer ? new URL(body.referrer).hostname.toLowerCase() : null; } catch { refHost = null; }
  if (refHost && refHost === own) refHost = null;

  const jar = await cookies();
  let vid = jar.get(COOKIE)?.value;
  if (!vid || !/^[a-zA-Z0-9-]{8,64}$/.test(vid)) {
    vid = crypto.randomUUID();
    res.cookies.set(COOKIE, vid, { maxAge: 60 * 60 * 24 * 365, path: "/", sameSite: "lax", httpOnly: true, secure: true });
  }

  // Link the visit to the account only if someone is signed in (for "last seen").
  let userId: string | null = null;
  if (jar.getAll().some((c) => c.name.startsWith("sb-"))) {
    const supabase = await getServerSupabase();
    const { data } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
    userId = data.user?.id ?? null;
  }

  const country = (h.get("x-vercel-ip-country") ?? "").toUpperCase();
  await getAdminSupabase().from("imaket_page_views").insert({
    visitor_id: vid, user_id: userId, path,
    referrer_host: refHost?.slice(0, 200) ?? null,
    source: sourceOf(refHost, url.searchParams.get("utm_source")),
    country: /^[A-Z]{2}$/.test(country) ? country : null,
    device: deviceOf(ua),
  });
  return res;
}
