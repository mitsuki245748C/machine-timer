import { describe, expect, it } from "vitest";
import { CONTACT_MESSAGE_MAX, parseContact } from "@/lib/contact";

describe("お問い合わせの入力チェック（parseContact）", () => {
  it("種類を表示名にし、本文の前後の空白を除く", () => {
    expect(parseContact({ category: "broken", message: " ケーブルが切れています\n" })).toEqual({
      categoryLabel: "器具の故障",
      message: "ケーブルが切れています",
    });
  });

  it("種類が未選択または一覧にないものは受け付けない", () => {
    expect(parseContact({ category: "", message: "本文" })).toBeNull();
    expect(parseContact({ category: "unknown", message: "本文" })).toBeNull();
  });

  it("本文が空白だけなら受け付けない", () => {
    expect(parseContact({ category: "other", message: " \n " })).toBeNull();
  });

  it("本文は上限の文字数まで受け付ける", () => {
    expect(parseContact({ category: "other", message: "あ".repeat(CONTACT_MESSAGE_MAX) })).not.toBeNull();
    expect(parseContact({ category: "other", message: "あ".repeat(CONTACT_MESSAGE_MAX + 1) })).toBeNull();
  });

  it("形式がおかしいものは受け付けない", () => {
    expect(parseContact(null)).toBeNull();
    expect(parseContact({ category: "other", message: 1 })).toBeNull();
  });
});
