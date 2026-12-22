// 管理者向けの利用状況の集計。DB には触らず、取得済みの利用から計算だけを行う
// （app/api/admin/usage/route.ts から使う）

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
// 日本時間には夏時間がないので、9時間の固定のずれとして扱う
const JST_OFFSET_MS = 9 * HOUR_MS;

// これ以上続いている利用は終了の押し忘れとみなし、使用時間には含めない
export const FORGOTTEN_HOURS = 3;

export const PERIOD_DAYS = [1, 7, 30] as const;
export type PeriodDays = (typeof PERIOD_DAYS)[number];

export type UsageRow = {
  id: number;
  machine_id: number;
  user_id: string | null;
  started_at: string;
  ended_at: string | null;
};

export type MachineStats = {
  id: number;
  name: string;
  count: number;
  users: number;
  seconds: number;
  // 使用時間に含めた利用の平均。1件もなければ null
  averageSeconds: number | null;
};

// 1日なら時間帯ごと（"0"〜"23"）、複数日なら日ごと（"YYYY-MM-DD"）の利用人数
export type UserBucket = { key: string; users: number };

export type UsageStats = {
  users: number;
  count: number;
  seconds: number;
  // 終了の押し忘れとみなして、使用時間に含めなかった件数
  forgotten: number;
  machines: MachineStats[];
  buckets: UserBucket[];
};

export type UsageStatsResponse = UsageStats & {
  date: string;
  days: PeriodDays;
  // 期間に関係なく、いま使用中の器具の数
  activeNow: number;
};

export function jstDate(time: number): string {
  return new Date(time + JST_OFFSET_MS).toISOString().slice(0, 10);
}

export function jstDayStart(date: string): number {
  return Date.parse(`${date}T00:00:00Z`) - JST_OFFSET_MS;
}

export function addDays(date: string, days: number): string {
  return jstDate(jstDayStart(date) + days * DAY_MS);
}

// 実在する日付（2026-02-30 などは不可）だけを受け付ける
export function isDateString(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function parsePeriodDays(value: string | null): PeriodDays | null {
  return PERIOD_DAYS.find((days) => String(days) === value) ?? null;
}

// date を最終日とする days 日間。end はその時刻を含まない
export function periodRange(date: string, days: number): { start: number; end: number } {
  const end = jstDayStart(date) + DAY_MS;
  return { start: end - days * DAY_MS, end };
}

// usages は期間内に始まった利用。日をまたいだ利用は、始まった日に数える
export function buildUsageStats(
  machines: { id: number; name: string }[],
  usages: UsageRow[],
  date: string,
  days: PeriodDays,
  now: number,
): UsageStats {
  const { start, end } = periodRange(date, days);
  const byMachine = new Map(
    machines.map(({ id, name }) => [
      id,
      { id, name, count: 0, timed: 0, seconds: 0, users: new Set<string>() },
    ]),
  );
  const bucketUsers = new Map<string, Set<string>>();
  for (let i = 0; i < (days === 1 ? 24 : days); i++) {
    bucketUsers.set(days === 1 ? String(i) : jstDate(start + i * DAY_MS), new Set());
  }

  const allUsers = new Set<string>();
  let seconds = 0;
  let forgotten = 0;

  for (const usage of usages) {
    const startedAt = Date.parse(usage.started_at);
    // 使用中なら、いままでの時間を数える
    const endedAt = Math.max(startedAt, usage.ended_at ? Date.parse(usage.ended_at) : now);
    const isForgotten = endedAt - startedAt >= FORGOTTEN_HOURS * HOUR_MS;
    const usageSeconds = isForgotten ? 0 : Math.floor((endedAt - startedAt) / 1000);

    if (isForgotten) forgotten++;
    seconds += usageSeconds;

    const machine = byMachine.get(usage.machine_id);
    if (machine) {
      machine.count++;
      machine.seconds += usageSeconds;
      if (!isForgotten) machine.timed++;
    }

    if (!usage.user_id) continue;
    allUsers.add(usage.user_id);
    machine?.users.add(usage.user_id);
    if (days === 1) {
      // 使っていた時間帯すべてに数える。押し忘れは終わりが分からないので、始まった時間帯だけ
      const last = isForgotten ? startedAt : Math.max(startedAt, Math.min(endedAt, end) - 1);
      const firstHour = Math.floor((startedAt - start) / HOUR_MS);
      const lastHour = Math.floor((last - start) / HOUR_MS);
      for (let hour = firstHour; hour <= lastHour; hour++) {
        bucketUsers.get(String(hour))?.add(usage.user_id);
      }
    } else {
      bucketUsers.get(jstDate(startedAt))?.add(usage.user_id);
    }
  }

  return {
    users: allUsers.size,
    count: usages.length,
    seconds,
    forgotten,
    machines: [...byMachine.values()]
      .map(({ id, name, count, timed, seconds: total, users }) => ({
        id,
        name,
        count,
        users: users.size,
        seconds: total,
        averageSeconds: timed > 0 ? Math.round(total / timed) : null,
      }))
      .sort((a, b) => b.seconds - a.seconds || b.count - a.count || a.id - b.id),
    buckets: [...bucketUsers].map(([key, users]) => ({ key, users: users.size })),
  };
}

// 例: 0分 / 45秒 / 12分 / 1時間5分
export function formatDuration(seconds: number): string {
  if (seconds === 0) return "0分";
  if (seconds < 60) return `${seconds}秒`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}分`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)}時間${rest > 0 ? `${rest}分` : ""}`;
}
