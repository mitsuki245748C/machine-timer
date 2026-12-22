export function TermsDocument() {
  return (
    <div
      style={{
        width: "100%",
        maxWidth: "720px",
        margin: "0 auto",
        color: "var(--text-list)",
        lineHeight: 1.8,
        textAlign: "left",
      }}
    >
      <h1 style={{ color: "var(--text)", fontSize: "2rem", marginBottom: "0.5rem" }}>
        利用規約・プライバシーポリシー
      </h1>
      <p style={{ color: "var(--text-subtle)", fontSize: "0.9rem", marginBottom: "2rem" }}>
        最終更新日：2026年12月15日
      </p>

      <section style={{ marginBottom: "1.75rem" }}>
        <p>
          Perfect Muscle（以下「本アプリ」）は、琉球大学工学部の授業の一環として、
          学生が開発・運営しているアプリです。本規約は、本アプリの利用条件および
          個人情報の取り扱いについて定めるものです。
          ご利用の前にお読みいただき、ご同意ください。
          <strong>同意いただけない場合、本アプリはご利用いただけません。</strong>
        </p>
      </section>

      <section style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
          1. 本アプリについて
        </h2>
        <p>
          本アプリは、授業「[知能339]ソフトウエア開発演習Ⅲ」の一環として学生が開発・運営しているものであり、
          <strong>琉球大学およびトレーニング室の公式サービスではありません。</strong>
        </p>
      </section>

      <section style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
          2. 利用条件
        </h2>
        <ul style={{ paddingLeft: "1.25rem" }}>
          <li>
            <strong>本アプリの利用は任意です。</strong>
            本アプリを利用しないことによって、トレーニング室の設備の利用が
            制限されることはありません。
          </li>
          <li>利用にはGoogleアカウントでのログインが必要です。</li>
          <li>本規約に同意いただけない場合、本アプリはご利用いただけません。</li>
        </ul>
      </section>

      <section style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
          3. 器具の利用と予約について
        </h2>
        <ul style={{ paddingLeft: "1.25rem" }}>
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
            <strong>
              いずれもお願いであり、アプリが利用を強制的に終了させることはありません。
            </strong>
          </li>
          <li>
            <strong>
              トレーニング室の既存のルールおよびマナーが、本アプリの表示に優先します。
            </strong>
          </li>
        </ul>
      </section>

      <section style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
          4. 禁止事項
        </h2>
        <p>本アプリの利用にあたり、以下の行為を禁止します。</p>
        <ul style={{ paddingLeft: "1.25rem" }}>
          <li>
            実際には利用していない器具で「開始する」を押すなど、
            事実と異なる利用状態を作る行為
          </li>
          <li>他の利用者の器具の利用を不当に妨げる行為</li>
          <li>他人になりすまして利用する行為</li>
          <li>本アプリの運営を妨害する行為、および不正アクセス</li>
        </ul>
      </section>

      <section style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
          5. リスクについて（重要）
        </h2>
        <ul style={{ paddingLeft: "1.25rem" }}>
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
        </ul>
      </section>

      <section style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
          6. 取得する情報と表示される情報
        </h2>
        <p>本アプリは、サービスの提供のために以下の情報を取得します。</p>
        <ul style={{ paddingLeft: "1.25rem" }}>
          <li>
            Googleアカウントによるログイン時に提供される情報
            （メールアドレス、氏名、プロフィール画像など）
          </li>
          <li>トレーニング記録（種目、重量、回数などの入力情報）</li>
          <li>器具の利用および予約の履歴（開始・終了時刻など）</li>
          <li>お問い合わせの内容（種類、本文）および送信時のメールアドレス</li>
        </ul>
        <p>
          他の利用者に表示されるのは、器具が「使用中か空いているか」および
          「使用開始からの経過時間」のみです。
          <strong>
            氏名やトレーニング記録の内容が他の利用者に表示されることはありません。
          </strong>
        </p>
        <p>
          なお、運営者（開発メンバー）は、管理機能により
          <strong>
            登録されている利用者の一覧、器具の利用状況、
            およびお問い合わせの内容と送信者のメールアドレスを確認できます。
          </strong>
        </p>
      </section>

      <section style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
          7. 情報の利用目的
        </h2>
        <p>取得した情報は、以下の目的で利用します。</p>
        <ul style={{ paddingLeft: "1.25rem" }}>
          <li>利用者の認証およびアカウントの管理</li>
          <li>トレーニング記録の保存・表示</li>
          <li>器具の利用状況の表示</li>
          <li>予約に関するお知らせメールの送信</li>
          <li>お問い合わせへの対応</li>
          <li>本アプリの機能提供、および授業における改善・評価</li>
        </ul>
      </section>

      <section style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
          8. 情報の第三者提供
        </h2>
        <p>
          本アプリは、法令に基づく場合を除き、利用者の同意なく個人情報を第三者に
          提供することはありません。
        </p>
      </section>

      <section style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
          9. 情報の管理
        </h2>
        <p>
          取得した情報は、認証基盤およびデータベースサービス（Supabase）上で
          管理します。本アプリは、情報の漏洩・滅失・毀損の防止に努めますが、
          第5条のとおり、完全な安全性を保証するものではありません。
        </p>
      </section>

      <section style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
          10. 保存期間と情報の削除
        </h2>
        <p>
          本アプリで取得したすべての情報は、
          <strong>
            2027年2月28日をもって、アカウント情報を含めて完全に消去します。
          </strong>
          消去後は、本アプリに保存された記録を参照することはできなくなります。
          <strong>必要な記録は、それまでにご自身で控えをお取りください。</strong>
        </p>
        <p>
          上記の期日より前でも、利用者はご自身のアカウントおよびトレーニング記録の
          削除を請求できます。下記の連絡先までご連絡いただければ、速やかに消去します。
        </p>
      </section>

      <section style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
          11. 本規約の変更
        </h2>
        <p>
          本アプリは、必要に応じて本規約を変更することがあります。
          変更後の規約は、本ページに掲載された時点で効力を生じます。
          重要な変更を行った場合は、
          <strong>改めて同意の確認を行うことがあります。</strong>
        </p>
      </section>

      <section style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ color: "var(--text)", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
          12. お問い合わせ
        </h2>
        <p>本規約に関するお問い合わせは、下記までご連絡ください。</p>
        <ul style={{ paddingLeft: "1.25rem" }}>
          <li>運営者：チームシーサーs</li>
          <li>運営代表：大田開</li>
          <li>連絡先：perfectmuscle.ryudai@gmail.com</li>
        </ul>
        <ul style={{ paddingLeft: "1.25rem" }}>
          <li>指導教員：國田樹</li>
          <li>連絡先：kunita@ie.u-ryukyu.ac.jp</li>
        </ul>
      </section>
    </div>
  );
}
