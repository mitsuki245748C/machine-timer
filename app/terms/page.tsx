export const metadata = {
  title: "利用規約 | Perfect Muscle",
};

export default function TermsPage() {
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
          利用規約
        </h1>
        <p style={{ color: "var(--text-subtle)", fontSize: "0.9rem", marginBottom: "2rem" }}>
          最終更新日：2026年12月15日
        </p>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            1. 本アプリについて
          </h2>
          <p>
            本アプリは、琉球大学工学部の授業「ソフトウエア開発演習Ⅲ」の一環として、
            学生が開発・運営しているものです。
            <strong>琉球大学およびトレーニング室の公式サービスではありません。</strong>
          </p>
          <ul style={{ paddingLeft: "1.25rem" }}>
            <li>運営者：【琉球大学 工学部 知能情報コース ○○班】</li>
            <li>指導教員：【氏名】</li>
            <li>連絡先：【メールアドレス】</li>
          </ul>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            2. 利用条件
          </h2>
          <ol style={{ paddingLeft: "1.25rem" }}>
            <li>
              <strong>本アプリの利用は任意です。</strong>
              本アプリを利用しないことによって、トレーニング室の設備の利用が
              制限されることはありません。
            </li>
            <li>利用にはGoogleアカウントでのログインが必要です。</li>
            <li>本規約に同意いただけない場合、本アプリはご利用いただけません。</li>
          </ol>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            3. 器具の利用と予約について
          </h2>
          <ol style={{ paddingLeft: "1.25rem" }}>
            <li>
              器具のQRコードを読み取り「開始する」を押すと使用中となり、
              利用時間の計測が始まります。使い終えたら「終了」を押してください。
            </li>
            <li>
              使用中の器具は、他の利用者が予約できます。
              <strong>予約は、器具の優先的な利用権を保証するものではありません。</strong>
              利用者どうしの譲り合いを促すための機能です。
            </li>
            <li>
              予約が入った場合、使用中の方に目安の終了時刻をお知らせするメールを
              送信します。目安の時刻の前後にもお知らせが届きます。
              <strong>いずれもお願いであり、アプリが利用を強制的に終了させることはありません。</strong>
            </li>
            <li>
              <strong>
                トレーニング室の既存のルールおよびマナーが、本アプリの表示に優先します。
              </strong>
            </li>
          </ol>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            4. 禁止事項
          </h2>
          <p>本アプリの利用にあたり、以下の行為を禁止します。</p>
          <ol style={{ paddingLeft: "1.25rem" }}>
            <li>
              実際には利用していない器具で「開始する」を押すなど、
              事実と異なる利用状態を作る行為
            </li>
            <li>他の利用者の器具の利用を不当に妨げる行為</li>
            <li>他人になりすまして利用する行為</li>
            <li>本アプリの運営を妨害する行為、および不正アクセス</li>
          </ol>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            5. リスクについて（重要）
          </h2>
          <ol style={{ paddingLeft: "1.25rem" }}>
            <li>
              本アプリは学生が開発したものであり、
              <strong>商用のサービスと同等の品質・安定性を保証するものではありません。</strong>
            </li>
            <li>
              不具合や障害、操作の誤りなどにより、
              <strong>記録が失われたり、正しく表示されなかったりする可能性があります。</strong>
              必要な記録は、ご自身でも控えをお取りください。
            </li>
            <li>
              授業の進行や不具合の対応のため、
              <strong>予告なく機能の変更・停止を行う場合があります。</strong>
            </li>
          </ol>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            6. 個人情報の取り扱い
          </h2>
          <ol style={{ paddingLeft: "1.25rem" }}>
            <li>
              本アプリは、以下の情報を取得します。
              <ul style={{ paddingLeft: "1.25rem" }}>
                <li>
                  Googleアカウントによるログイン時に提供される情報
                  （メールアドレス、氏名など）
                </li>
                <li>トレーニング記録（種目、重量、回数など）</li>
                <li>器具の利用および予約の履歴（開始・終了時刻など）</li>
              </ul>
            </li>
            <li>
              他の利用者に表示されるのは、器具が
              「使用中か空いているか」と「使用開始からの経過時間」のみです。
              <strong>
                氏名やトレーニング記録の内容が他の利用者に表示されることはありません。
              </strong>
            </li>
            <li>
              運営者（開発メンバー）は、管理機能により
              <strong>登録されている利用者の一覧と、器具の利用状況を確認できます。</strong>
            </li>
            <li>
              取得した情報の詳細な取り扱いについては、
              <a href="/privacy" style={{ color: "var(--accent-text)" }}>
                プライバシーポリシー
              </a>
              をご確認ください。
            </li>
          </ol>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            7. データの保存期間と消去
          </h2>
          <ol style={{ paddingLeft: "1.25rem" }}>
            <li>
              本アプリで取得したすべての情報は、
              <strong>
                【2027年○月○日】をもって、アカウント情報を含めて完全に消去します。
              </strong>
            </li>
            <li>
              消去後は、本アプリに保存された記録を参照することはできなくなります。
              <strong>必要な記録は、それまでにご自身で控えをお取りください。</strong>
            </li>
            <li>
              上記の期日より前でも、お申し出により、ご自身のアカウントおよび記録を
              削除いたします。
            </li>
          </ol>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            8. 本規約の変更
          </h2>
          <p>
            本アプリは、必要に応じて本規約を変更することがあります。
            重要な変更を行った場合は、
            <strong>改めて同意の確認を行うことがあります。</strong>
          </p>
        </section>

        <section style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            9. お問い合わせ
          </h2>
          <p>【運営者名・メールアドレス】</p>
        </section>
      </main>
    </div>
  );
}