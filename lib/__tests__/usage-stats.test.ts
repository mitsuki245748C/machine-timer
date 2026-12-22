import { describe, expect, it } from "vitest";
import {
  addDays,
  buildUsageStats,
  formatDuration,
  isDateString,
  jstDate,
  parsePeriodDays,
  periodRange,
  type UsageRow,
} from "@/lib/usage-stats";

const DATE = "2026-12-01";
const NOW = Date.parse("2026-12-01T23:00:00+09:00");
const machines = [
  { id: 1, name: "ラットプルダウン" },
  { id: 2, name: "スミスマシン" },
];

let nextId = 1;
function usage(machineId: number, userId: string | null, start: string, end: string | null): UsageRow {
  const iso = (value: string) =>
    new Date(value.includes("T") ? `${value}:00+09:00` : `${DATE}T${value}:00+09:00`).toISOString();
  return {
    id: nextId++,
    machine_id: machineId,
    user_id: userId,
    started_at: iso(start),
    ended_at: end && iso(end),
  };
}

const activeHours = (rows: UsageRow[], now = NOW) =>
  buildUsageStats(machines, rows, DATE, 1, now)
    .buckets.filter(({ users }) => users > 0)
    .map(({ key, users }) => [key, users]);

describe("日付と期間", () => {
  it("日本時間の0時で日付が変わる", () => {
    expect(jstDate(Date.parse("2026-11-30T14:59:59Z"))).toBe("2026-11-30");
    expect(jstDate(Date.parse("2026-11-30T15:00:00Z"))).toBe("2026-12-01");
  });

  it("月をまたいで日付を足し引きできる", () => {
    expect(addDays("2026-12-01", -1)).toBe("2026-11-30");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("指定した日を最終日とする期間になる", () => {
    const { start, end } = periodRange(DATE, 7);
    expect(new Date(start).toISOString()).toBe("2026-11-24T15:00:00.000Z");
    expect(new Date(end).toISOString()).toBe("2026-12-01T15:00:00.000Z");
  });

  it("不正な日付と期間を受け付けない", () => {
    expect(isDateString("2026-12-01")).toBe(true);
    for (const value of ["2026-02-30", "2026-13-01", "2026-1-1", "", null]) {
      expect(isDateString(value)).toBe(false);
    }
    expect(parsePeriodDays("7")).toBe(7);
    expect(parsePeriodDays("2")).toBeNull();
    expect(parsePeriodDays(null)).toBeNull();
  });
});

describe("buildUsageStats", () => {
  it("同じ人が何度使っても、人数は1人と数える", () => {
    const stats = buildUsageStats(
      machines,
      [usage(1, "a", "10:00", "10:10"), usage(1, "a", "11:00", "11:20"), usage(2, "b", "10:00", "10:05")],
      DATE, 1, NOW,
    );
    expect(stats).toMatchObject({ users: 2, count: 3, seconds: 35 * 60, forgotten: 0 });
    expect(stats.machines[0]).toEqual({
      id: 1, name: "ラットプルダウン", count: 2, users: 1, seconds: 1800, averageSeconds: 900,
    });
  });

  it("使用時間の長い順に並べ、使われていない器具も残す", () => {
    const stats = buildUsageStats(machines, [usage(2, "a", "10:00", "10:10")], DATE, 1, NOW);
    expect(stats.machines.map(({ id }) => id)).toEqual([2, 1]);
    expect(stats.machines[1]).toMatchObject({ count: 0, users: 0, seconds: 0, averageSeconds: null });
  });

  it("使用中の利用は、いままでの時間を数える", () => {
    const stats = buildUsageStats(machines, [usage(1, "a", "22:30", null)], DATE, 1, NOW);
    expect(stats.seconds).toBe(30 * 60);
  });

  it("3時間以上の利用は押し忘れとみなし、回数と人数だけに含める", () => {
    const stats = buildUsageStats(
      machines,
      [usage(1, "a", "10:00", "13:00"), usage(1, "b", "10:00", "10:10")],
      DATE, 1, NOW,
    );
    expect(stats).toMatchObject({ users: 2, count: 2, seconds: 600, forgotten: 1 });
    expect(stats.machines[0].averageSeconds).toBe(600);
  });

  it("1日の表示では、使っていた時間帯すべてに人数を数える", () => {
    expect(activeHours([usage(1, "a", "10:50", "12:10"), usage(2, "b", "11:00", "11:30")]))
      .toEqual([["10", 1], ["11", 2], ["12", 1]]);
  });

  it("ちょうどの時刻に終わった利用は、次の時間帯に数えない", () => {
    expect(activeHours([usage(1, "a", "10:00", "11:00")])).toEqual([["10", 1]]);
  });

  it("押し忘れは始まった時間帯だけ、日をまたぐ利用はその日の分だけ数える", () => {
    expect(activeHours([usage(1, "a", "10:00", "20:00")])).toEqual([["10", 1]]);
    expect(activeHours([usage(1, "a", "23:30", "2026-12-02T00:30")])).toEqual([["23", 1]]);
  });

  it("複数日の表示では、日ごとの人数を0人の日も含めて返す", () => {
    const { buckets, users } = buildUsageStats(
      machines,
      [usage(1, "a", "2026-11-30T10:00", "2026-11-30T10:10"), usage(1, "a", "10:00", "10:10"), usage(1, "b", "10:20", "10:30")],
      DATE, 7, NOW,
    );
    expect(users).toBe(2);
    expect(buckets).toHaveLength(7);
    expect(buckets[0]).toEqual({ key: "2026-11-25", users: 0 });
    expect(buckets.slice(-2)).toEqual([{ key: "2026-11-30", users: 1 }, { key: "2026-12-01", users: 2 }]);
  });

  it("ユーザー不明の利用は、回数と時間だけに含める", () => {
    const stats = buildUsageStats(machines, [usage(1, null, "10:00", "10:10")], DATE, 1, NOW);
    expect(stats).toMatchObject({ users: 0, count: 1, seconds: 600 });
  });
});

it("使用時間を読みやすい単位で表示する", () => {
  expect([0, 59, 60, 3599, 3600, 3900].map(formatDuration)).toEqual([
    "0分", "59秒", "1分", "59分", "1時間", "1時間5分",
  ]);
});
