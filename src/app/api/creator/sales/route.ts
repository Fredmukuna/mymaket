import { z } from "zod";
import { fail, ok, parseBody } from "@/lib/api";
import { getApiSession } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";

const Body = z.object({ productId: z.string().uuid().or(z.string().min(2).max(64)), quantity: z.number().int().min(-50).max(50).refine((n) => n !== 0) });

const REASONS: Record<string, [string, number]> = {
  not_enough_stock: ["You don't have that many in stock. Update the stock number first.", 409],
  not_your_product: ["That product isn't in your store.", 403],
  bad_quantity: ["Choose between 1 and 50.", 400],
};

/** POST /api/creator/sales: record (or undo) a WhatsApp sale. Lowers stock and counts the sale. */
export async function POST(req: Request) {
  const session = await getApiSession(["creator"]);
  if (!session?.creator) return fail("Log in to your store first.", 401);
  const parsed = await parseBody(req, Body);
  if ("response" in parsed) return parsed.response;
  const { productId, quantity } = parsed.data;

  if (session.demo) return ok({ inventory_qty: null, track_inventory: false, demo: true });

  const supabase = await getServerSupabase();
  const { data, error } = await supabase!.rpc("imaket_record_sale", { p_product: productId, p_qty: quantity });
  if (error) {
    const key = Object.keys(REASONS).find((k) => error.message.includes(k));
    return key ? fail(REASONS[key][0], REASONS[key][1]) : fail("Couldn't record the sale. Please try again.", 500);
  }
  return ok(data as { inventory_qty: number | null; track_inventory: boolean });
}
