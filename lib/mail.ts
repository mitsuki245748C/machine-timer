import nodemailer from "nodemailer";

type Mail = {
  to: string;
  subject: string;
  text: string;
  // 返信ボタンを押したときの宛先。省略すると送信元になる
  replyTo?: string;
};

// Gmail の SMTP でメールを送る。送信元は環境変数のアカウント（アプリパスワードで認証）。
// 環境変数が未設定で送らなかったときは false を返す。
// 送信手段を変えるときは、このファイルだけ差し替える。
export async function sendMail({ to, subject, text, replyTo }: Mail): Promise<boolean> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    console.error(
      "[mail] GMAIL_USER / GMAIL_APP_PASSWORD が未設定のため、メールを送信しません。",
    );
    return false;
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
  await transporter.sendMail({ from: user, to, subject, text, replyTo });
  console.log(`[mail] 送信しました: ${to} 件名「${subject}」`);
  return true;
}
