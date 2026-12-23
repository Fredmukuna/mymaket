import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/env";
import { DEMO_CREATORS } from "@/lib/demo-data";
import { normalizeWhatsApp } from "@/lib/whatsapp";

/** GET /api/stores/contact?ids=a,b → each store's name and WhatsApp number (public info on the store page). */
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter((s) => /^[\w-]{2,64}$/.test(s)).slice(0, 30);
  if (!ids.length) return NextResponse.json({ stores: [] });

  type Row = { id: string; store_name: string; handle: string; country: string | null; socials: { whatsapp?: string } | null };
  let rows: Row[] = [];
  if (isDemoMode) rows = DEMO_CREATORS.filter((c) => ids.includes(c.id)) as unknown as Row[];
  else {
    const supabase = await getServerSupabase();
    const { data } = (await supabase?.from("imaket_creators").select("id, store_name, handle, country, socials").in("id", ids).eq("status", "active")) ?? { data: [] };
    rows = (data ?? []) as Row[];
  }
  return NextResponse.json({
    stores: rows.map((r) => ({ id: r.id, name: r.store_name, handle: r.handle, whatsapp: normalizeWhatsApp(r.socials?.whatsapp, r.country) })),
  });
}
