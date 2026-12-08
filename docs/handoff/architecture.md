# Perfect Muscle のシステム設計

器具の利用時刻と予約は Supabase の PostgreSQL に保存し、Next.js のサーバーがそこからログイン中の人に見せる状態を組み立てる。

```mermaid
flowchart LR
    browser["ブラウザ"] -->|"画面・API"| next["Next.js サーバー"]
    browser -->|"ログイン開始"| auth["Supabase Auth"]
    auth <-->|"Google OAuth"| google["Google"]
    next -->|"認証コード交換・本人確認"| auth
    next -->|"業務データの読み書き"| db["Supabase PostgreSQL"]
    cron["Supabase の pg_cron / pg_net"] -->|"毎分 POST"| next
    next -->|"通知メールを送信"| gmail["Gmail SMTP"]
```

| 処理 | 担当とデータの流れ | 主な実装 |
| --- | --- | --- |
| 器具の一覧・QR 読み取り | ブラウザは器具名とタイマー状態を別々に取得する。サーバーから5秒間隔で状態を取り直し、表示秒数は受信後の経過時間で毎秒更新する。 | [器具一覧](../../app/stopwatch/Stopwatch.tsx)・[状態取得](../../app/stopwatch/use-stopwatches.ts)・[チェックイン画面](../../app/machines/%5BmachineId%5D/check-in/page.tsx) |
| 掲示済み QR の転送 | Next.js は認証の前に `/m/{id}` を同じ ID のチェックイン URL へ恒久転送する（HTTP 308）。利用開始・予約は転送先の画面が処理する。 | [転送設定](../../next.config.ts) |
| トレーニングの入力 | 入力途中の種目とセットは利用 ID ごとにブラウザの `sessionStorage` に保持し、保存時に API へ送る。 | [入力画面](../../app/history/page.tsx)・[入力値の検証](../../lib/workouts.ts) |
| 保存した記録の閲覧 | ブラウザが日付や部位などの条件を指定し、サーバーが本人の記録を DB 関数で検索する。 | [記録画面](../../app/records/page.tsx)・[記録 API](../../app/api/records/) |
| 管理画面 | ユーザー管理は専用 API を使う。QR 一覧はサーバーで器具を取得し、各器具の `/machines/{machineId}/check-in` をリンク先とする QR コードを生成する。 | [ユーザー管理](../../app/admin/users/)・[QR 一覧](../../app/admin/qr/page.tsx) |

## ログインとデータへのアクセス権

Google ログインから戻ると、[認証コールバック](../../app/auth/callback/route.ts)が認証コードをセッションに交換し、以後は [proxy.ts](../../proxy.ts) がリクエストの Cookie で利用者を確認する。

| 判定場所 | 条件と結果 |
| --- | --- |
| [Proxy](../../proxy.ts) | 未ログインで画面を開くと `/login` に転送し、通常の API には 401 を返す。`/login`、`/auth/*`、`/api/cron/*` はログイン要求の対象外。器具のチェックイン URL は `login-next` Cookie に10分間保持する。 |
| [認証コールバック](../../app/auth/callback/route.ts) | ログインに成功すると `login-next` を削除して元の器具のチェックイン画面に戻す。更新前の Cookie に旧 URL が残っていれば同じ器具の新 URL に変換し、有効な戻り先がなければ器具一覧を開く。 |
| [本人と役割](../../lib/supabase/auth.ts)・[DB 接続](../../lib/supabase/server.ts) | 公開キーとセッション Cookie を使う `auth.getUser()` で本人の ID を得る。業務データはサーバー専用の `SUPABASE_SECRET_KEY` で読み書きし、本人の記録を扱う API はその ID を DB の検索条件や関数の引数に渡す。 |
| [管理者判定](../../lib/supabase/admin.ts) | `public.users.role = 'admin'` が条件。役割を取得できない場合も管理者権限を与えない。一般利用者が管理画面を開くとトップへ転送し、管理 API は 403 を返す。 |
| [DB のアクセス制御](../../supabase/sql/db-auth-exercises.sql) | 同梱 SQL は業務用の8テーブルで行レベルセキュリティ（RLS）を有効にする。公開キーに読み書きを許可するポリシーはこの SQL に含まれず、サーバーの Secret key は RLS の制限を受けない。 |
| [定期通知 API](../../app/api/cron/notify-deadline/route.ts) | 呼び出し元が送る `Authorization: Bearer …` とサーバーの `CRON_SECRET` を照合する。 |

## API 一覧

| メソッド・パス | 入力と応答 | 読み書きする対象 |
| --- | --- | --- |
| [GET /api/machines](../../app/api/machines/route.ts) | 器具の ID と名前の一覧 | `machines` |
| [GET /api/me](../../app/api/me/route.ts) | ヘッダーのメニュー表示に使う `isAdmin` | `users.role` |
| [GET・POST /api/stopwatch](../../app/api/stopwatch/route.ts) | GET は使用中・予約者の順番待ちの器具を返す。POST は `machineId` と `action`（`start` 開始、`reset` 終了、`reserve` 予約、`cancel` 予約取消）を受け、操作後の状態を返す。 | `usages`・`reservations` |
| [GET /api/records](../../app/api/records/route.ts) | `machineId` → 器具、本人の進行中の利用 ID（なければ `null`）、選べる種目 | `machines`・`usages`・`history_exercises` |
| [POST /api/records](../../app/api/records/route.ts) | `machineId`・`usageId`・`exerciseId`・`sets` → セットを保存して利用を終了 | `save_and_finish_workout` |
| [POST /api/exercises](../../app/api/exercises/route.ts) | `machineId`・`name`・任意の `bodyPart` → 追加した種目 | `add_my_machine_exercise` |
| [GET /api/records/latest](../../app/api/records/latest/route.ts)・[GET /api/records/history](../../app/api/records/history/route.ts) | `machineId`・`exerciseId` → 最新1回（該当なしは `null`）／全履歴（新しい順） | `latest_workout`・`workout_history` |
| [GET /api/records/sessions](../../app/api/records/sessions/route.ts) | `from` 以上・`before` 未満の利用を新しい順に取得。境界は省略可能で、`limit` は既定30件、最大500件。 | `record_sessions` |
| [GET /api/records/exercises](../../app/api/records/exercises/route.ts) | 本人に記録のある器具・種目の組と部位 | `record_exercises` |
| [GET /api/records/adjacent](../../app/api/records/adjacent/route.ts) | 基準日時 `at` と方向 `dir=prev/next`、任意の部位 `part` → 該当する記録日時 | `record_adjacent` |
| [GET・PATCH /api/admin/users](../../app/api/admin/users/route.ts) | GET は本人の ID と利用者一覧。PATCH は対象の `userId` と `role` を受け、自分以外の役割を変更。 | `users` |
| [POST /api/cron/notify-deadline](../../app/api/cron/notify-deadline/route.ts) | 使用中の器具に対する予約を確認し、期限の通知処理を呼び出した件数を `sent` に返す。 | `reservations`・`usages`・メール |

`record_sessions`・`record_exercises`・`record_adjacent` の定義と、`add_my_machine_exercise` の引数 `p_body_part` は[同梱 SQL](../../supabase/sql/)にないため、別環境に移す前に稼働環境の関数定義を確認する。

## テーブルの関係

器具を1回使うたびに `usages` に1行を作り、その ID を使って「この利用を待っている予約」と「この利用で保存したセット」をたどる（[テーブルの関連図](database.md)）。

| テーブル | 1行が表すもの・結び付き |
| --- | --- |
| `auth.users`・`public.users` | ログイン用アカウントとアプリ用プロフィール。同じ UUID で対応し、同梱 SQL のトリガーが Auth への登録時にプロフィール行を作る。 |
| `machines`・`usages` | 器具台帳とその利用。`usages.machine_id` が器具、`user_id` が使用者。`started_at` を起点に時間を表示し、`ended_at IS NULL` を使用中と扱う。 |
| `reservations` | 次に使う人の予約。`user_id` は予約者、`usage_id` は待っている相手の利用、`machine_id` は対象器具。`deadline_at` と `last_notified_at` は使用者に期限を知らせるための時刻。 |
| `exercises`・`machine_exercises`・`user_exercises` | 種目名と器具への割当。初期種目は `owner_user_id IS NULL`、自作種目は本人の ID。器具の標準種目は `machine_exercises`、個別の種目リストは `user_exercises` に置く。 |
| `workout_sets` | 重量・回数を1セット1行で保存。`user_id`・`machine_id`・`exercise_id` で本人の履歴を絞り、`usage_id` で1回分にまとめる。 |

## 同時操作と保存の再送

| 操作 | サーバー・DB での扱い |
| --- | --- |
| 同じ器具を同時に開始 | [使用中の利用を器具ごとに1行にする一意インデックス](../../supabase/sql/stopwatch-supabase.sql)で重複を防ぐ。後続の `start` は一意制約エラーを吸収して最新状態を返すため、開始者は応答の `startedByMe` で判別できる。 |
| 使用中の器具を予約 | 同じ利用に付く予約は DB 側で1件に制限し、競合時は 409。同じ人が異なる器具を予約する場合は API の事前照会で判定するため、同梱 SQL の一意インデックスでは同時予約を防げない。 |
| 空いた器具を予約者が引き取る | サーバーは直近3分以内に終了した各器具の最後の利用と、その予約者から優先時間を計算する。後続の利用が開始済みなら使用中として表示し、優先時間内に別の人が開始を試みると 409 を返す。 |
| 記録なしで終了 | `reset` は該当する使用中の行だけに終了時刻を設定する。一般利用者では更新条件に本人の ID を含め、管理者は他人の利用も終了できる。 |
| 記録を保存して終了 | [保存関数](../../supabase/sql/machine-id-on-workout-sets.sql)が対象の利用行をロックし、本人・器具・選択可能な種目を照合する。セットの挿入と利用終了を1トランザクションで確定する。 |
| 保存リクエストを再送 | 終了済みでも、同じ本人・器具・種目でセットの内容と順序が一致すれば成功する。内容が異なると 409。SQL エラーから HTTP ステータスへの対応は[共通処理](../../lib/supabase/workouts.ts)にある。 |

## 予約時・利用期限・利用終了時のメール

| 時点 | 宛先・条件 | 担当 |
| --- | --- | --- |
| 予約成立 | 現在の使用者に利用期限を知らせる。予約が利用開始から15分未満なら開始20分後、それ以降なら予約5分後が期限。予約行に期限と初回通知時刻を保存し、応答後に送信する。 | [予約 API](../../app/api/stopwatch/route.ts)・[期限計算](../../lib/deadline.ts) |
| 利用継続中 | 定期呼び出しで現在の使用者に期限5分前、期限到達、以後5分間隔で送信する。該当する時刻を過ぎているかと前回通知時刻で対象を選び、同時実行時は前回時刻が一致する行だけを更新してから送信する。 | [定期通知 API](../../app/api/cron/notify-deadline/route.ts)・[期限通知](../../lib/notify-deadline.ts) |
| 利用終了 | 終了した利用 ID で予約者を検索し、終了操作をした人と別人であれば、空いた器具のリンクを応答後に送信する。 | [終了時の通知](../../lib/notify-reservation.ts)・[Gmail での送信](../../lib/mail.ts) |

メール送信に失敗しても利用や予約の更新結果は残り、定期通知の `sent` には送信関数がエラーを記録して戻った分も含まれる。
保存 API は利用が進行中かを保存関数の呼び出し前に調べるため、同じ保存要求が同時に届くと、セットが一度しか保存されなくても両方の要求が終了通知を手配する場合がある。
