import { describe, expect, it } from "vitest";
import { computeDeadline, nextNotice } from "@/lib/deadline";

const MINUTE = 60 * 1000;
const base = new Date("2026-01-01T10:00:00Z");
const at = (minutes: number) => new Date(base.getTime() + minutes * MINUTE);

describe("computeDeadline", () => {
  it("利用開始から15分未満で予約が入ったら、開始から20分が期限", () => {
    expect(computeDeadline(base, at(0))).toEqual(at(20));
    expect(computeDeadline(base, at(10))).toEqual(at(20));
    expect(computeDeadline(base, new Date(at(15).getTime() - 1))).toEqual(at(20));
  });

  it("利用開始からちょうど15分で予約が入ったら、予約から5分が期限", () => {
    expect(computeDeadline(base, at(15))).toEqual(at(20));
  });

  it("利用開始から15分以上で予約が入ったら、予約から5分が期限", () => {
    expect(computeDeadline(base, at(30))).toEqual(at(35));
    expect(computeDeadline(base, at(60))).toEqual(at(65));
  });
});

describe("nextNotice", () => {
  const deadline = at(20);

  describe("期限の5分前より前", () => {
    it("何も通知しない", () => {
      expect(nextNotice(deadline, null, at(0))).toBeNull();
      expect(nextNotice(deadline, null, new Date(at(15).getTime() - 1))).toBeNull();
    });
  });

  describe("期限の5分前から期限まで", () => {
    it("まだ「5分前」を送っていなければ before", () => {
      expect(nextNotice(deadline, null, at(15))).toBe("before");
      expect(nextNotice(deadline, null, at(19))).toBe("before");
    });

    it("最後の通知が5分前より前（予約時の通知など）なら before", () => {
      expect(nextNotice(deadline, at(5), at(16))).toBe("before");
    });

    it("5分前以降にすでに通知していれば送らない", () => {
      expect(nextNotice(deadline, at(15), at(16))).toBeNull();
      expect(nextNotice(deadline, at(17), at(19))).toBeNull();
    });
  });

  describe("期限を過ぎたあと", () => {
    it("期限ちょうどで、期限の通知をまだ送っていなければ deadline", () => {
      expect(nextNotice(deadline, at(15), at(20))).toBe("deadline");
    });

    it("一度も通知していなくても deadline（before は飛ばす）", () => {
      expect(nextNotice(deadline, null, at(25))).toBe("deadline");
    });

    it("期限の通知から5分未満なら送らない", () => {
      expect(nextNotice(deadline, at(20), at(24))).toBeNull();
      expect(nextNotice(deadline, at(20), new Date(at(25).getTime() - 1))).toBeNull();
    });

    it("最後の通知から5分以上たてば overdue を送り直す", () => {
      expect(nextNotice(deadline, at(20), at(25))).toBe("overdue");
      expect(nextNotice(deadline, at(25), at(31))).toBe("overdue");
    });
  });
});
