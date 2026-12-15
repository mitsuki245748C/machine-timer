# Perfect Muscle のデータベース設計

Perfect Muscle は器具の利用が始まるたびに Supabase の PostgreSQL の `usages` テーブルに1行を追加し、その利用 ID（`usages.id`）に予約とセットを結び付ける。

## 器具・利用者・セットの関係

図は現行アプリが読み書きする行の関係を示し、`auth_users` は Supabase Auth の `auth.users`、それ以外は `public` スキーマのテーブルを表す。

```mermaid
erDiagram
    auth_users ||--|| users : "同じ UUID"
    users ||--o{ usages : "器具を使う"
    machines ||--o{ usages : "利用の対象"
    usages ||--o| reservations : "この利用の終了を待つ予約"
    users ||--o{ reservations : "予約する"
    machines ||--o{ reservations : "予約の対象"
```

```mermaid
erDiagram
    users |o--o{ exercises : "自作種目の所有者"
    machines ||--o{ machine_exercises : "標準の割当"
    exercises ||--o{ machine_exercises : "割り当てる種目"
    users ||--o{ user_exercises : "本人の種目リスト"
    machines |o--o{ user_exercises : "対象器具"
    exercises ||--o{ user_exercises : "リストの種目"
    users ||--o{ workout_sets : "記録した人"
    usages |o--o{ workout_sets : "利用ごとのセット"
    machines |o--o{ workout_sets : "使った器具"
    exercises ||--o{ workout_sets : "行った種目"
```

| テーブル | 1行の意味 | 主な列と用途 |
| --- | --- | --- |
| `auth.users` | ログインアカウント1件 | `id` は認証済みユーザーの UUID。通知先のメールアドレスはサーバーが Auth から取得する。 |
| `users` | アプリの利用者1人 | `id` は `auth.users.id` への外部キー。Auth への登録時にトリガーが同じ ID を挿入する。管理画面は `name`、`email`、`role`、`created_at` を読む。 |
| `machines` | 現場の器具1台 | `id` は掲示する QR の器具 ID、`name` は画面に表示する名前。同じ名前の種目があっても器具と種目は別々の ID を持つ。 |
| `usages` | 1人が1台を使う1回の利用 | `id`、`machine_id`、`user_id`、`started_at`、`ended_at`。終了時刻が `NULL` の行が使用中の器具を表す。 |
| `reservations` | ある利用の終了を待つ1人の予約 | `usage_id` は待っている利用、`user_id` は予約者、`machine_id` は器具。`deadline_at` は現在の使用者に知らせる利用期限、`last_notified_at` は通知の重複を防ぐために送信前に書く時刻。 |
| `exercises` | 種目1件 | `id`、`name`、`owner_user_id`、`archived_at`。所有者が `NULL` なら共通種目、値があればその人の自作種目。 |
| `machine_exercises` | 器具で選べる標準種目の割当1件 | `(machine_id, exercise_id)` が複合主キー。1台に複数種目を割り当てられ、同じ種目を複数の器具で使える。 |
| `user_exercises` | 利用者の器具別リストにある種目1件 | `(user_id, machine_id, exercise_id)` が一意。`machine_id` は省略可で、`NULL` の組も重複不可。`sort_order` で表示順、`hidden_at` で本人のリストでの非表示を指定する。 |
| `workout_sets` | トレーニングの1セット | `user_id`、`machine_id`、`usage_id`、`exercise_id` とともに重量 `weight_kg`、回数 `reps`、実施日時 `performed_at` を保存する。 |

器具の種目選択では、`history_exercises` が標準の割当と本人のリストを合わせ、アーカイブした種目、他人の自作種目、本人が非表示にした種目を除く。[種目の選択条件](../../supabase/sql/history-workouts.sql)・[種目名の一意制約とトリガー](../../supabase/sql/db-auth-exercises.sql)

## 利用開始から終了までの書き込み

| 操作 | どの行が変わるか | 整合性を守る仕組み |
| --- | --- | --- |
| A さんが器具を使い始める | `usages` に器具・A さんの ID・開始時刻を挿入する。 | `ended_at IS NULL` の行だけを対象に `machine_id` を一意にするため、同じ器具で2件の利用を同時に開始できない。 |
| B さんがその器具を予約する | `reservations` に A さんの利用 ID、B さんの ID、器具 ID を挿入する。`deadline_at` に A さんの利用期限、`last_notified_at` に予約時刻を設定する。 | `usage_id` の一意索引で同じ利用への予約を1件に制限する。「1人が予約できる器具は1台」の判定は API の事前照会で行い、別々の器具への同時予約を防ぐ DB 制約は同梱 SQL にない。 |
| B さんが予約を取り消す | A さんの利用 ID と B さんの ID の両方に一致する予約を削除する。 | API は使用中の予約と、利用終了後に自分の順番を待っている予約の両方を対象にする。 |
| A さんが記録を付けずに終了する | `usages.ended_at` を更新する。セットの行数は増えない。 | 一般利用者の更新条件は器具 ID、使用中、本人の ID。管理者は他の利用者の行も終了できる。 |
| A さんがセットを保存して終了する | `save_and_finish_workout` が利用行をロックし、セットを挿入して同じ利用行の終了時刻を更新する。 | 本人・器具・種目・セットの値を照合し、挿入と終了を1トランザクションで確定する。同じ内容とセット順で再送しても二重に保存しない。 |

B さんの予約が残ったまま A さんが終了すると、次の利用が始まるまで、B さんだけが終了時刻から3分間その器具を開始できる。
API は器具の直近の `usages.ended_at` とそれに結び付く予約から優先時間を計算する。 [利用・予約 API](../../app/api/stopwatch/route.ts)・[一意索引](../../supabase/sql/stopwatch-supabase.sql)・[保存関数](../../supabase/sql/machine-id-on-workout-sets.sql)

## 履歴の検索キーと利用行を削除したときの影響

器具別の前回記録（`latest_workout`）と全履歴（`workout_history`）は、`workout_sets` を本人・器具・種目で絞り、`usage_id` があるセットを利用ごとにまとめる。

| 調べること | DB の動作 |
| --- | --- |
| 表示する日時とセット順 | 各利用の実施日時はセットの `max(performed_at)`、各セットは `id` の昇順。前回記録は実施日時が最新の1回を返す。[前回記録](../../supabase/sql/latest-workout.sql)・[全履歴](../../supabase/sql/workout-history.sql) |
| 器具による絞り込み | 新規保存では利用行と同じ `machine_id` を各セットにも書く。索引は `(user_id, machine_id, exercise_id, performed_at DESC)`。既存セットの器具 ID は、移行時に対応する利用行を特定できた分だけ補完する。[器具 ID の追加と索引](../../supabase/sql/machine-id-on-workout-sets.sql) |
| 利用行を削除した場合 | 対応するセットの `usage_id` は外部キーの `ON DELETE SET NULL` で空になる。セット自体は残るが、`latest_workout` と `workout_history`の集計対象から外れる。利用行を参照する予約が残っていれば、その外部キーが利用行の削除を妨げる。[セットの外部キー](../../supabase/sql/db-auth-exercises.sql)・[予約の外部キー](../../supabase/sql/stopwatch-supabase.sql) |

## アクセス権と移行時に照合する定義

Next.js サーバーはセッションから本人の ID を取得し、RLS（行レベルセキュリティ）を迂回するサーバー専用の Secret key で業務データに接続するため、本人の記録を読む条件は API が DB に渡す。 [本人確認](../../lib/supabase/auth.ts)・[DB クライアント](../../lib/supabase/server.ts)・[記録 API](../../app/api/records/route.ts)

| 対象 | 同梱 SQL と引き継ぎ時の確認箇所 |
| --- | --- |
| テーブルと関数の権限 | 同梱 SQL は `public` の業務8表で RLS を有効にし、ブラウザー向けの許可ポリシーを追加しない。同梱の記録用関数は呼び出し元の権限（`SECURITY INVOKER`）を使い、実行権限を `service_role` に付与する。Auth 登録時のプロフィール作成には関数所有者の権限（`SECURITY DEFINER`）を使う。[RLS と Auth トリガー](../../supabase/sql/db-auth-exercises.sql)・[記録用関数の権限](../../supabase/sql/history-workouts.sql) |
| 基礎4表 | `public.users`、`machines`、`usages`、`reservations` の初期 `CREATE TABLE` は未収録。とくに `usages.user_id` と `usages.machine_id` は API が使う対応関係で、外部キーの有無・削除時の動作・NULL の可否は移行元の定義で確認する。プロフィール作成トリガーが設定するのは ID だけなので、`users.name`、`email`、`role` の既定値や設定元も確認する。 |
| 部位と記録画面 | `exercises.body_part`、種目追加関数 `add_my_machine_exercise` の4引数版、履歴画面が呼ぶ `record_sessions`、`record_exercises`、`record_adjacent` の定義は未収録。移行元の列定義、関数本体・引数・戻り値・実行権限を照合する。[種目追加 API](../../app/api/exercises/route.ts)・[記録画面の API](../../app/api/records/) |

移行元から受け取るスキーマ定義、差分 SQL の適用順、関数の引数を照合するクエリは[セットアップと運用](operations.md#supabase-のスキーマを用意する)にまとめている。
