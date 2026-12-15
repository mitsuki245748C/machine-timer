export const metadata = {
  title: "プライバシーポリシー | Perfect Muscle",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="home">
      <header className="banner">Perfect Muscle</header>
      <main
        style={{
          flex: 1,
          maxWidth: "720px",
          margin: "0 auto",
          padding: "3rem 1.5rem",
          color: "var(--text-list)",
          lineHeight: 1.8,
        }}
      >
        <h1 style={{ color: "var(--text)", fontSize: "2rem", marginBottom: "0.5rem" }}>
          プライバシーポリシー
        </h1>
        <p style={{ color: "var(--text-subtle)", fontSize: "0.9rem", marginBottom: "2rem" }}>
          最終更新日：2026年12月15日
        </p>

        <section style={{ marginBottom: "1.75rem" }}>
          <p>
            Perfect Muscle（以下「本アプリ」）は、ユーザーの個人情報の取り扱いについて、
            以下のとおりプライバシーポリシーを定めます。
            本アプリの利用条件については
            <a href="/terms" style={{ color: "var(--accent-text)" }}>
              利用規約
            </a>
            をご確認ください。
          </p>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            1. 取得する情報
          </h2>
          <p>本アプリは、サービスの提供のために以下の情報を取得します。</p>
          <ul style={{ paddingLeft: "1.25rem" }}>
            <li>
              Googleアカウントによるログイン時に提供される情報（メールアドレス、氏名、
              プロフィール画像など）
            </li>
            <li>トレーニング記録（種目、重量、回数、使用時間などの入力情報）</li>
            <li>器具の利用および予約の履歴（開始・終了時刻など）</li>
          </ul>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            2. 情報の利用目的
          </h2>
          <p>取得した情報は、以下の目的で利用します。</p>
          <ul style={{ paddingLeft: "1.25rem" }}>
            <li>ユーザーの認証およびアカウントの管理</li>
            <li>トレーニング記録の保存・表示</li>
            <li>器具の利用状況の表示</li>
            <li>予約に関するお知らせメールの送信</li>
            <li>本アプリの機能提供および改善</li>
          </ul>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            3. 情報の第三者提供
          </h2>
          <p>
            本アプリは、法令に基づく場合を除き、ユーザーの同意なく個人情報を第三者に
            提供することはありません。
          </p>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            4. 情報の管理
          </h2>
          <p>
            取得した情報は、認証基盤およびデータベースサービス（Supabase）上で
            適切に管理します。本アプリは、情報の漏洩・滅失・毀損の防止に努めます。
          </p>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            5. 保存期間と情報の削除
          </h2>
          <p>
            本アプリで取得したすべての情報は、
            <strong>
              【2027年○月○日】をもって、アカウント情報を含めて完全に消去します。
            </strong>
            消去後は、本アプリに保存された記録を参照することはできなくなります。
          </p>
          <p>
            上記の期日より前でも、ユーザーは自身のアカウントおよび記録の削除を
            請求できます。下記の連絡先までお問い合わせください。
          </p>
          <p>e245733@ie.u-ryukyu.ac.jp</p>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            6. お問い合わせ
          </h2>
          <p>本ポリシーに関するお問い合わせは、下記までご連絡ください。</p>
          <p>【運営者名】</p>
          <p>e245733@ie.u-ryukyu.ac.jp</p>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            7. 本ポリシーの変更
          </h2>
          <p>
            本アプリは、必要に応じて本プライバシーポリシーを変更することがあります。
            変更後のポリシーは、本ページに掲載された時点で効力を生じるものとします。
          </p>
        </section>
      </main>
    </div>
  );
}