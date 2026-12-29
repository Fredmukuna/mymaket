import { z } from "zod";
import { fail, ok, parseBody } from "@/lib/api";
import { adminOnly } from "@/lib/admin-guard";
import { getAdminSupabase } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/env";

const Body = z.object({
  productId: z.string().uuid().or(z.string().startsWith("demo-")),
  photo_url: z.string().url().startsWith("https://").max(600).or(z.string().startsWith("blob:")),
});

/** POST /api/admin/looks: put a product on the runway with a cut-out photo (admin only). The look belongs to the product's store. */
export async function POST(req: Request) {
  const guard = await adminOnly();
  if ("response" in guard) return guard.response;
  const parsed = await parseBody(req, Body);
  if ("response" in parsed) return parsed.response;
  if (isDemoMode) return ok({ id: `demo-${Date.now()}`, demo: true });
  if (!parsed.data.photo_url.startsWith("https://")) return fail("Upload the photo first.", 400);

  const db = getAdminSupabase();
  const { data: p } = await db.from("imaket_products").select("id, title, creator_id").eq("id", parsed.data.productId).maybeSingle();
  if (!p) return fail("That product no longer exists.", 404);
  const { data, error } = await db.from("imaket_looks").insert({
    creator_id: p.creator_id, title: p.title.slice(0, 80).padEnd(2, " "), photo_url: parsed.data.photo_url,
    photo_style: "cutout", product_ids: [p.id], status: "live",
  }).select("id").single();
  if (error) return fail("Couldn't add it to the runway. Please try again.", 500);
  return ok(data);
}

/** DELETE /api/admin/looks?id=…: take a look off the runway (admin only). Products stay in the store. */
export async function DELETE(req: Request) {
  const guard = await adminOnly();
  if ("response" in guard) return guard.response;
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fail("Invalid look.", 400);
  if (isDemoMode) return ok({ deleted: true, demo: true });
  const { error } = await getAdminSupabase().from("imaket_looks").delete().eq("id", id);
  if (error) return fail("Couldn't remove it. Please try again.", 500);
  return ok({ deleted: true });
}
