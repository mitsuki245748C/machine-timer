import Link from "next/link";

import { AppHeader } from "@/components/AppHeader";
import { requireAdminPage } from "@/lib/supabase/admin";
import { ContactsAdmin } from "./ContactsAdmin";
import styles from "./contacts.module.css";

export const dynamic = "force-dynamic";

export default async function ContactsAdminPage() {
  await requireAdminPage();

  return (
    <div className={styles.page} lang="ja">
      <AppHeader />
      <main className={styles.main}>
        <Link className={styles.back} href="/">‹ 器具一覧</Link>
        <h1>お問い合わせ一覧</h1>
        <ContactsAdmin />
      </main>
    </div>
  );
}
