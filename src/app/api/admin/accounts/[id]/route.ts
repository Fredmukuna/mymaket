import { fail, ok } from "@/lib/api";
import { adminOnly } from "@/lib/admin-guard";
import { getAdminSupabase } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/env";

const REASONS: Record<string, string> = {
  self: "You can't delete your own account.",
  is_admin: "Admin accounts can't be deleted here. Change the role on the Users page first.",
  has_sales: "This store has sales or payouts, which must be kept for your records. Ban the account on the Users page instead.",
  not_found: "That account no longer exists.",
  not_admin: "Only admins can delete accounts.",
};

/** DELETE /api/admin/accounts/:id: permanently delete an account (admin only). */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await adminOnly();
  if ("response" in guard) return guard.response;
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fail("Invalid account.", 400);
  if (isDemoMode) return ok({ deleted: true, demo: true });

  const { error } = await getAdminSupabase().rpc("imaket_admin_delete_account", { target: id, acting_admin: guard.session.user.id });
  if (error) {
    const key = Object.keys(REASONS).find((k) => error.message.includes(k));
    return fail(key ? REASONS[key] : "Couldn't delete the account. Please try again.", key === "not_found" ? 404 : 400);
  }
  return ok({ deleted: true });
}
