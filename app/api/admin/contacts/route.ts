import { adminContext, adminError } from "@/lib/supabase/admin";
import type { AdminContact, AdminContactsResponse } from "../../../admin/contacts/model";

export const dynamic = "force-dynamic";

// お問い合わせ一覧（新しい順）
export async function GET() {
  const context = await adminContext();
  if (context.response) return context.response;

  const { data, error } = await context.supabase
    .from("contacts")
    .select("id, user_id, email, category, message, created_at")
    .order("created_at", { ascending: false })
    .overrideTypes<AdminContact[]>();
  if (error) {
    console.error("[/api/admin/contacts] お問い合わせ一覧の取得に失敗しました:", error);
    return adminError("お問い合わせ一覧を取得できませんでした。", 500);
  }

  const body: AdminContactsResponse = { contacts: data ?? [] };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
