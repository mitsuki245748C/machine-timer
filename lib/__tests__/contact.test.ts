import { describe, expect, it } from "vitest";
import { CONTACT_MESSAGE_MAX, contactCategoryLabel, parseContact } from "@/lib/contact";

describe("お問い合わせの入力チェック（parseContact）", () => {
  it("種類と、前後の空白を除いた本文を返す", () => {
    expect(parseContact({ category: "broken", message: " ケーブルが切れています\n" })).toEqual({
      category: "broken",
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

describe("お問い合わせの種類の表示名（contactCategoryLabel）", () => {
  it("id を表示名にする", () => {
    expect(contactCategoryLabel("broken")).toBe("器具の故障");
  });

  it("一覧にない id はそのまま返す", () => {
    expect(contactCategoryLabel("old")).toBe("old");
  });
});
