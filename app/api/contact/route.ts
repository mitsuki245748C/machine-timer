import { after } from "next/server";

import { CONTACT_EMAIL, CONTACT_MESSAGE_MAX, contactCategoryLabel, parseContact } from "@/lib/contact";
import { sendMail } from "@/lib/mail";
import { workoutContext, workoutError } from "@/lib/supabase/workouts";

export const dynamic = "force-dynamic";

const SEND_FAILED = "送信できませんでした。時間をおいて再試行してください。";

// お問い合わせを、送信者のユーザーIDとメールアドレスに紐づけて保存する。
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

  // 運営者への通知は、応答を返したあとで送る。保存は済んでいるので、失敗してもログだけ残す
  after(async () => {
    const label = contactCategoryLabel(contact.category);
    try {
      await sendMail({
        to: CONTACT_EMAIL,
        replyTo: email,
        subject: `【お問い合わせ】${label}`,
        text: `種類: ${label}\n送信者: ${email}\n\n${contact.message}\n`,
      });
    } catch (err) {
      console.error("[/api/contact] 運営者への通知に失敗しました:", err);
    }
  });
  return Response.json({ ok: true });
}
