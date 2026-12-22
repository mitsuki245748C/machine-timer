"use client";

import { useEffect, useState } from "react";

import { contactCategoryLabel } from "@/lib/contact";
import type { AdminContact, AdminContactsResponse } from "./model";
import styles from "./contacts.module.css";

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("ja-JP", { dateStyle: "medium", timeStyle: "short" });
}

export function ContactsAdmin() {
  const [contacts, setContacts] = useState<AdminContact[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/contacts", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body = await response.json().catch(() => null);
        if (!response.ok || !body) {
          throw new Error(body?.error ?? "お問い合わせ一覧を取得できませんでした。");
        }
        setContacts((body as AdminContactsResponse).contacts);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "お問い合わせ一覧を取得できませんでした。");
      });
    return () => controller.abort();
  }, []);

  if (error) return <p role="alert" className={styles.error}>{error}</p>;
  if (!contacts) return <p role="status" className={styles.muted}>読み込んでいます…</p>;
  if (contacts.length === 0) return <p className={styles.muted}>お問い合わせはまだありません。</p>;

  return (
    <ul className={styles.list}>
      {contacts.map((contact) => (
        <li key={contact.id} className={styles.contact}>
          <div className={styles.header}>
            <span className={styles.badge} data-category={contact.category}>
              {contactCategoryLabel(contact.category)}
            </span>
            <time className={styles.date} dateTime={contact.created_at}>
              {formatDateTime(contact.created_at)}
            </time>
          </div>
          <p className={styles.email}>{contact.email}</p>
          <p className={styles.message}>{contact.message}</p>
        </li>
      ))}
    </ul>
  );
}
