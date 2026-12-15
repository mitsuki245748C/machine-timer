import { timingSafeEqual } from "node:crypto";

// cron からの呼び出しか。Authorization: Bearer <CRON_SECRET> を定数時間で比べる。
// CRON_SECRET が未設定なら誰も通さない
export function isCronAuthorized(
  authorization: string | null,
  secret: string | undefined,
): boolean {
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(authorization ?? "");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
