import { CONTACT_MESSAGE_MAX, parseContact } from "@/lib/contact";
import { workoutContext, workoutError } from "@/lib/supabase/workouts";

export const dynamic = "force-dynamic";

const SEND_FAILED = "送信できませんでした。時間をおいて再試行してください。";

// お問い合わせを、送信者のユーザーIDとメールアドレスに紐づけて保存する。管理者はお問い合わせ一覧で確認する。
// 送信者はログイン情報から決める（画面から送られた値は使わない）
export async function POST(request: Request) {
  const contact = parseContact(await request.json().catch(() => null));
  if (!contact) {
    return workoutError(`種類を選び、お問い合わせ内容を1〜${CONTACT_MESSAGE_MAX}文字で入力してください。`, 400);
  }
  const context = await workoutContext();
  if (context.response) return context.response;
  const { supabase, userId } = context;

  const { data, error } = await supabase.auth.admin.getUserById(userId);
  const email = data.user?.email;
  if (error || !email) {
    console.error("[/api/contact] 送信者のメールアドレスを取得できません:", error);
    return workoutError(SEND_FAILED, 500);
  }

  const { error: insertError } = await supabase
    .from("contacts")
    .insert({ user_id: userId, email, ...contact });
  if (insertError) {
    console.error("[/api/contact] お問い合わせの保存に失敗しました:", insertError);
    return workoutError(SEND_FAILED, 500);
  }

  return Response.json({ ok: true });
}
