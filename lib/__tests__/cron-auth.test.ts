import { describe, expect, it } from "vitest";
import { isCronAuthorized } from "@/lib/cron-auth";

// 期限通知の cron（/api/cron/notify-deadline）は、知られると誰でもメールを送らせられる
describe("cron の認証（isCronAuthorized）", () => {
  it("正しいシークレットなら通す", () => {
    expect(isCronAuthorized("Bearer s3cret", "s3cret")).toBe(true);
  });

  it("シークレットが違えば通さない", () => {
    expect(isCronAuthorized("Bearer wrong!", "s3cret")).toBe(false);
    expect(isCronAuthorized("Bearer s3cret2", "s3cret")).toBe(false);
    expect(isCronAuthorized("s3cret", "s3cret")).toBe(false);
  });

  it("Authorization ヘッダーがなければ通さない", () => {
    expect(isCronAuthorized(null, "s3cret")).toBe(false);
  });

  it("サーバーに CRON_SECRET が未設定なら、何を送られても通さない", () => {
    expect(isCronAuthorized("Bearer ", undefined)).toBe(false);
    expect(isCronAuthorized("Bearer ", "")).toBe(false);
    expect(isCronAuthorized(null, undefined)).toBe(false);
  });
});
