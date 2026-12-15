# Perfect Muscle のセットアップと運用

最初に、現担当者から開発用 Supabase のスキーマと器具一覧を受け取ってください。

| 引き継ぐもの | 照合する内容 |
| --- | --- |
| Supabase プロジェクト | 開発用・本番用の対応、接続先、スキーマ定義（列・既定値・制約・関数・権限・トリガー）、適用済みの SQL、バックアップと復元方法 |
| 現場の器具台帳 | `machines.id` と器具名・設置場所・掲示済み QR の対応。既存の QR は ID を含むため、別環境の連番で付け直すと別の器具を指す |
| 認証と通知 | Supabase Auth・Google OAuth クライアント・通知送信用 Gmail の管理権限、初期管理者を依頼できる相手、秘密値の管理場所 |
| 配備先 | [基準コミットの Vercel デプロイ](https://vercel.com/mitsuki-taharas-projects/machine-timer/H6y32BC2bDn8CQrPTpK4WCgmqj8p)を手掛かりに配備プロジェクトの閲覧・管理権限を取得。開発・本番の公開 URL、環境変数、アプリのログ、デプロイ履歴、期限通知ジョブを確認する |

## 環境変数

ローカルではリポジトリ直下の `.env.local` に、配備時はホスティング側の環境変数に、対象環境の値を設定します。

| 変数 | 用途・必要になる条件 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | 全画面・API。接続する Supabase プロジェクトの URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 全画面・API のセッション確認と Google ログイン。同じプロジェクトの公開キー |
| `SUPABASE_SECRET_KEY` | 業務データを読み書きするサーバー専用キー。同じプロジェクトの Secret key を指定する |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | 通知メールの送信元 Gmail アドレスとアプリパスワード。どちらかが欠けると送信をスキップし、サーバーログに記録する |
| `CRON_SECRET` | 期限通知を定期実行する際に必要。ジョブから送る Bearer トークンと同じ値を設定する |
| `NEXT_PUBLIC_SITE_URL` | メール内の器具リンクを作るアプリの公開 URL（末尾の `/` を除く）。未設定だとメールには `/machines/<器具ID>/check-in` だけが入る |
| `NEXT_PUBLIC_BASE_URL` | 印刷用 QR の公開 URL。省略すると QR 管理画面に届いたリクエストのホストとプロトコルを使う |

`NEXT_PUBLIC_` で始まる値はブラウザーに公開され得るので、Secret key・アプリパスワード・ジョブの秘密値はそれぞれ上表のサーバー専用変数に置きます。

## Supabase のスキーマを用意する

同梱の差分 SQL が前提とする４表（`public.users`、`machines`、`usages`、`reservations`）の定義と器具の ID・名称を、引き継ぎ元から新規環境に復元します。
移行が必要な場合は対象 DB のバックアップを確保し、開発用の複製で下表の未適用分だけを順に確認してください。

| 順 | 差分 | 適用前後に見る点 |
| --- | --- | --- |
| 1 | [stopwatch-supabase.sql](../../supabase/sql/stopwatch-supabase.sql) | 使用中の利用は器具ごとに１件、予約は利用ごとに１件という一意索引と `reservations.usage_id` を追加。旧データの重複があると索引を作成できない |
| 2 | [db-auth-exercises.sql](../../supabase/sql/db-auth-exercises.sql) | Auth に存在しない旧ユーザーと対応する利用・予約を削除し、`users.created_at` を作り直す。Auth と利用者を結ぶトリガー・外部キー、種目・セット記録用の４表、行単位のセキュリティ（RLS）、共通種目を追加。制約の追加を含むため一括再実行には不向き |
| 3 | [machine-exercises-seed.sql](../../supabase/sql/machine-exercises-seed.sql) | 既存の器具名「ベンチプレス」を「ベンチ台」に変更し、名前が一致した器具に共通種目を割り当てる。末尾の照会で期待した器具・種目の組み合わせを確認する |
| 4 | [history-workouts.sql](../../supabase/sql/history-workouts.sql) | 器具の種目一覧、種目追加（３引数）、セット保存と利用終了の関数を追加 |
| 5 | [machine-id-on-workout-sets.sql](../../supabase/sql/machine-id-on-workout-sets.sql) | セットに `machine_id` を追加し、利用に結び付く既存セットを補完。保存関数が新しいセットにも器具 ID を書き込むように更新する |
| 6 | [latest-workout.sql](../../supabase/sql/latest-workout.sql)・[workout-history.sql](../../supabase/sql/workout-history.sql) | 器具・種目別の前回記録と全履歴を取得する関数を追加 |
| 7 | [deadline-notify.sql](../../supabase/sql/deadline-notify.sql) | 前半の `ALTER TABLE` は予約の作成に必要。`deadline_at` と `last_notified_at` の２列はメール無効時も使用する。後半の拡張機能とジョブ登録は期限通知を使う場合に実行する（下の「期限通知」参照） |

次の列と関数には同梱 SQL だけでは用意できないものがあるため、引き継ぎ元と移行先の定義・実行権限を比較し、移行先に不足するものを補ってください。

| 対象 | 現行コードとの照合点 |
| --- | --- |
| `public.users` | [管理 API](../../app/api/admin/users/route.ts) が `id, name, email, role, created_at` を読む。`role` の値は `user` / `admin`。同梱の新規ユーザートリガーが挿入するのは ID のみなので、ほかの列の既定値も受け取る |
| `exercises.body_part`・`add_my_machine_exercise` | [種目追加 API](../../app/api/exercises/route.ts) は `p_user_id, p_machine_id, p_name, p_body_part` の４引数を渡す。上記の手順 4 が定義する３引数版だけでは追加できない |
| `record_exercises`・`record_sessions`・`record_adjacent` | それぞれ[部位別の種目一覧](../../app/api/records/exercises/route.ts)、[期間別の利用記録](../../app/api/records/sessions/route.ts)、[前後に記録がある日](../../app/api/records/adjacent/route.ts)に必要な DB 関数。引数と戻り値、`service_role` からの実行権限を受領した定義で確認する |

```sql
-- 現行環境と開発環境で実行し、関数の引数名・型を照合する
select p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as arguments
from pg_proc as p
join pg_namespace as n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('add_my_machine_exercise', 'record_exercises',
                    'record_sessions', 'record_adjacent')
order by function_name, arguments;
```

## Google ログインと最初の管理者

| 手順 | 設定・確認 |
| --- | --- |
| 1. Google 側 | ウェブ アプリケーション用 OAuth クライアントで、承認済みの JavaScript 生成元にはアプリのオリジンを、承認済みのリダイレクト URI には対象 Supabase プロジェクトが表示する Google 用コールバック URL を登録する。[Supabase 公式の Google 認証設定](https://supabase.com/docs/guides/auth/social-sign-in/auth-google#project-setup) |
| 2. Supabase Auth 側 | Google プロバイダーを有効にしてクライアント ID とシークレットを登録する。Site URL を環境に合わせ、アプリへのリダイレクト許可リストに `http://localhost:3000/auth/callback` または対象の公開オリジンに `/auth/callback` を付けた URL を登録する |
| 3. 起動後にログイン | 次節の手順でアプリを起動してから、[ログイン画面](../../app/login/page.tsx)からテスト用アカウントでログインし、[コールバック](../../app/auth/callback/route.ts)でセッションが確立して器具一覧に戻ること、`auth.users.id` と同じ ID の行が `public.users` にあることを確認する |
| 4. 最初の管理者 | 管理者がいれば、ログイン済みの後任を `/admin/users` で `admin` に変更してもらう。最初の１人は DB 管理者が対象者の Auth ID を照合し、該当する `public.users.role` を `admin` に設定する。本人は自分の役割を画面から変更できない |

## ローカル起動と配備

ローカルでは [package-lock.json](../../package-lock.json) の依存パッケージが対応する Node.js（例として 22.13 以降の 22 系）と npm を用意し、リポジトリ直下で起動します。

```sh
npm ci
npm run dev
```

[ローカルのログイン画面](http://localhost:3000/login)を開き、配備前には別のターミナルで次の静的検査とビルドを実行します。

```sh
npm run lint
npx tsc --noEmit
npm run build
```

[レイアウト](../../app/layout.tsx)が `next/font/google` でフォントを取得するため、ビルド環境には Google Fonts への接続が必要です。
配備先には API と認証コールバックを実行できる Next.js 環境を使い、Node.js サーバーで運用する場合はビルド後に `npm start` で起動します。

## 期限通知

`reservations` に `deadline_at` と `last_notified_at` があることを確認してから、[deadline-notify.sql](../../supabase/sql/deadline-notify.sql) の `YOUR_SITE_URL` と `YOUR_CRON_SECRET` を Supabase から到達できるアプリの URL と配備先の `CRON_SECRET` にそれぞれ置き換え、後半の拡張機能作成・ジョブ登録だけを SQL Editor で実行します。
値を埋めた SQL は Git に含めず、Supabase の `pg_cron` に毎分の `notify-deadline` ジョブが１件あり、`pg_net` から `POST /api/cron/notify-deadline` が届くことを確認します。
[通知 API](../../app/api/cron/notify-deadline/route.ts) は各予約の `last_notified_at`（最終通知時刻）を先に更新し、通知関数を呼んだ件数を `sent` として返すため、配信の成否は[メール送信処理](../../lib/mail.ts)のログとテスト用受信箱で確かめます。

## 開発環境での動作確認と切り分け

テスト用器具を１台、受信箱を確認できる２アカウント（一般利用者 A・管理者 B）、それぞれに使うログアウト済みのブラウザープロファイルを用意します。

| 操作 | 期待する結果 | 失敗時に見る場所 |
| --- | --- | --- |
| 1. 未ログインで `/` と `/api/machines` を開き、A で Google ログイン | 画面は `/login` へ移動し、API は 401。ログイン後には器具一覧を表示 | ログイン画面に戻る場合は Google と Supabase それぞれのリダイレクト先、認証 Cookie。ログイン後に API が 500 ならサーバーの `[GET /api/machines]` ログと接続先 |
| 2. A が空いている器具を開始し、B が同じ器具を予約 | A は記録入力ができ、B には予約済みと表示。A に予約を知らせるメールが届く | `/api/stopwatch` の応答、`usages` と `reservations` の紐づき、`deadline_at` と `last_notified_at` |
| 3. 予約したまま A が期限まで使用 | 利用中の A が対象の時刻に期限通知を受信 | ジョブの実行履歴と API のステータス。401 なら秘密値、500 ならサーバーの DB ログ。API が成功しても未着なら `[notify]`・`[mail]` ログと受信箱 |
| 4. A が器具で種目を追加し、１セット入力して保存・終了 | A の `/records` で当日のセットを確認できる。B には器具が空いた旨のメールが届き、終了から３分間は B に開始の優先権がある | 追加だけ失敗する場合は４引数の種目追加関数、一覧やカレンダーだけ失敗する場合は上記３つの `record_*` 関数。サーバーログの `[workouts]` も参照 |
| 5. B が優先時間内に器具の QR を開き、重量・回数を空欄のまま終了 | B の利用開始から記録画面に進み、終了後は器具が空く。B の履歴にセットは増えない | QR に表示された URL・器具 ID、`/api/stopwatch` の開始・終了応答 |
| 6. 一般利用者と管理者で `/admin/users` と `/admin/qr` を開く | 一般利用者は器具一覧へ戻り、管理者はユーザー一覧と印刷用 QR を表示できる。QR のリンク先は `/machines/{machineId}/check-in` | `public.users.id` と Auth ID の一致、`role` の値、`/api/admin/users` の 403 とサーバーの `[isAdmin]` ログ |
| 7. B がログアウトして、テスト用器具の新しい QR を開く。次に同じ器具の旧 URL `/m/{id}` でも試す | どちらも10分以内に B でログインすると、その器具の利用が始まり記録画面に進む。各回の最後に「終了」で器具を空け、ログアウトする | 管理画面のリンク先と器具 ID、旧 URL の転送先、ログイン時の `login-next` Cookie |
