import { CONTACT_EMAIL, CONTACT_MESSAGE_MAX, parseContact } from "@/lib/contact";
import { sendMail } from "@/lib/mail";
import { workoutContext, workoutError } from "@/lib/supabase/workouts";

export const dynamic = "force-dynamic";

const SEND_FAILED = "送信できませんでした。時間をおいて再試行してください。";

// お問い合わせを運営者にメールで届ける。返信できるよう、送信者のメールアドレスを返信先にする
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

  try {
    const sent = await sendMail({
      to: CONTACT_EMAIL,
      replyTo: email,
      subject: `【お問い合わせ】${contact.categoryLabel}`,
      text: `種類: ${contact.categoryLabel}\n送信者: ${email}\n\n${contact.message}\n`,
    });
    if (!sent) return workoutError(SEND_FAILED, 500);
  } catch (err) {
    console.error("[/api/contact] メールの送信に失敗しました:", err);
    return workoutError(SEND_FAILED, 500);
  }
  return Response.json({ ok: true });
}
