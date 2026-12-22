import Link from "next/link";

import { AppHeader } from "@/components/AppHeader";
import { requireAdminPage } from "@/lib/supabase/admin";
import { UsageDashboard } from "./UsageDashboard";
import styles from "./usage.module.css";

export const dynamic = "force-dynamic";

export default async function UsageAdminPage() {
  await requireAdminPage();

  return (
    <div className={styles.page} lang="ja">
      <AppHeader />
      <main className={styles.main}>
        <Link className={styles.back} href="/">‹ 器具一覧</Link>
        <h1>利用状況</h1>
        <UsageDashboard />
      </main>
    </div>
  );
}
