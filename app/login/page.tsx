"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { TermsDocument } from "@/components/TermsDocument";

export default function LoginPage() {
  async function handleGoogleLogin() {
    const supabase = createSupabaseBrowserClient();

    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        // ログイン後に戻ってくる先
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  }

  return (
    <div className="home">
      <AppHeader showMenu={false} />
      <main className="machine-panel" aria-label="ログイン">
        <p className="login-message">
          ログイン前に、利用規約、プラバシーポリシーを確認ください
        </p>

        <TermsDocument />

        <p style={{ maxWidth: "720px", textAlign: "center" }}>
          <strong>
            ログインすることで、上記の利用規約・プライバシーポリシーに
            同意したものとみなします。
          </strong>
        </p>

        <button className="login-button" onClick={() => void handleGoogleLogin()}>
          ログイン
        </button>
      </main>
    </div>
  );
}
