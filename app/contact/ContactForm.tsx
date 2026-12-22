"use client";

import { useRef, useState } from "react";

import { CONTACT_CATEGORIES, CONTACT_MESSAGE_MAX } from "@/lib/contact";
import styles from "./contact.module.css";

export function ContactForm() {
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, message }),
      });
      const body = await response.json().catch(() => null);
      if (response.ok && body?.ok) {
        setCategory("");
        setMessage("");
        setSent(true);
      } else {
        setError(body?.error ?? "送信できませんでした。時間をおいて再試行してください。");
      }
    } catch {
      setError("送信できませんでした。通信状況を確認して再試行してください。");
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className={styles.done}>
        <p role="status">お問い合わせを送信しました。ありがとうございます。</p>
        <button type="button" className={styles.submit} onClick={() => setSent(false)}>
          続けて送信する
        </button>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div>
        <label htmlFor="contact-category">
          お問い合わせの種類 <span className={styles.required} aria-hidden>*</span>
        </label>
        <select
          id="contact-category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          required
          disabled={sending}
        >
          <option value="">選択してください</option>
          {CONTACT_CATEGORIES.map(({ id, label }) => (
            <option key={id} value={id}>{label}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="contact-message">
          お問い合わせ内容 <span className={styles.required} aria-hidden>*</span>
        </label>
        <textarea
          id="contact-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="お問い合わせ内容を入力してください"
          rows={8}
          maxLength={CONTACT_MESSAGE_MAX}
          required
          disabled={sending}
        />
      </div>

      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button type="submit" className={styles.submit} disabled={sending}>
        {sending ? "送信中…" : "送信"}
      </button>
    </form>
  );
}