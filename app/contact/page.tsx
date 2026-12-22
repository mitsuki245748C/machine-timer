import Link from "next/link";

import { AppHeader } from "@/components/AppHeader";
import { ContactForm } from "./ContactForm";
import styles from "./contact.module.css";

export const metadata = {
  title: "お問い合わせ | Perfect Muscle",
};

export default function ContactPage() {
  return (
    <div className={styles.page} lang="ja">
      <AppHeader />
      <main className={styles.main}>
        <Link className={styles.back} href="/">‹ 器具一覧</Link>
        <h1>お問い合わせ</h1>
        <ContactForm />
      </main>
    </div>
  );
}
