-- お問い合わせを保存するテーブルを追加する。管理者のお問い合わせページで表示する。
-- 開発用 → 確認 → main にマージする前に本番用、の順で SQL Editor から実行する。再実行可能。
-- db-auth-exercises.sql の後に実行する。
begin;

-- email は送信した時点のメールアドレス。category は lib/contact.ts の CONTACT_CATEGORIES の id
create table if not exists public.contacts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  email text not null,
  category text not null,
  message text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- ポリシーを作らないので、公開キー（ブラウザ）からは読み書きできない。
-- Secret key を使うサーバーだけが読み書きする。
alter table public.contacts enable row level security;
revoke all on table public.contacts from anon, authenticated;
grant select, insert on table public.contacts to service_role;

commit;
