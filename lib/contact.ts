// お問い合わせの届け先。利用規約（components/TermsDocument.tsx）に載せた連絡先と同じにする
export const CONTACT_EMAIL = "perfectmuscle.ryudai@gmail.com";

// お問い合わせの種類。項目を増やすときはここに1行足す
export const CONTACT_CATEGORIES = [
  { id: "broken", label: "器具の故障" },
  { id: "request", label: "器具の希望" },
  { id: "other", label: "その他" },
] as const;

export const CONTACT_MESSAGE_MAX = 2000;

export type Contact = { categoryLabel: string; message: string };

// 送信された内容を確認する。種類が一覧にない・本文が空または長すぎるときは null
export function parseContact(value: unknown): Contact | null {
  if (!value || typeof value !== "object") return null;
  const { category, message } = value as Record<string, unknown>;
  const found = CONTACT_CATEGORIES.find(({ id }) => id === category);
  if (!found || typeof message !== "string") return null;
  const trimmed = message.trim();
  if (trimmed.length < 1 || trimmed.length > CONTACT_MESSAGE_MAX) return null;
  return { categoryLabel: found.label, message: trimmed };
}
