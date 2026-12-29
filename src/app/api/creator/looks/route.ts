import { fail, ok, parseBody } from "@/lib/api";
import { LookBody, lookError } from "@/lib/looks";
import { getApiSession } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";

/** POST /api/creator/looks: a store adds a look to the runway. */
export async function POST(req: Request) {
  const session = await getApiSession(["creator"]);
  if (!session?.creator) return fail("Log in to your store first.", 401);
  const parsed = await parseBody(req, LookBody);
  if ("response" in parsed) return parsed.response;
  if (session.demo) return ok({ id: `demo-${Date.now()}`, ...parsed.data, demo: true });

  const supabase = await getServerSupabase();
  const { data, error } = await supabase!.from("imaket_looks")
    .insert({ ...parsed.data, creator_id: session.creator.id }).select("id").single();
  if (error) return lookError(error.message);
  return ok(data);
}
