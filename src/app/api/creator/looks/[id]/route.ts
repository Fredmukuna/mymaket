import { fail, ok, parseBody } from "@/lib/api";
import { getApiSession } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";
import { LookBody, lookError } from "@/lib/looks";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/creator/looks/:id: edit a look, or switch it between live and draft. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const session = await getApiSession(["creator"]);
  if (!session?.creator) return fail("Log in to your store first.", 401);
  const parsed = await parseBody(req, LookBody.partial());
  if ("response" in parsed) return parsed.response;
  if (session.demo) return ok({ id, demo: true });

  const supabase = await getServerSupabase();
  const { data, error } = await supabase!.from("imaket_looks").update(parsed.data)
    .eq("id", id).eq("creator_id", session.creator.id).select("id").maybeSingle();
  if (error) return lookError(error.message);
  if (!data) return fail("That look isn't in your store.", 404);
  return ok(data);
}

/** DELETE /api/creator/looks/:id: take a look off the runway for good. */
export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const session = await getApiSession(["creator"]);
  if (!session?.creator) return fail("Log in to your store first.", 401);
  if (session.demo) return ok({ id, demo: true });
  const supabase = await getServerSupabase();
  const { data, error } = await supabase!.from("imaket_looks").delete()
    .eq("id", id).eq("creator_id", session.creator.id).select("id").maybeSingle();
  if (error) return fail("Couldn't delete the look. Please try again.", 500);
  if (!data) return fail("That look isn't in your store.", 404);
  return ok(data);
}
