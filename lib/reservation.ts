// 器具の利用・予約のルール。DB には触らず、取得済みのデータから判定だけを行う
// （app/api/stopwatch/route.ts から使う）
import {
  RESERVATION_HOLD_SECONDS,
  type StopwatchResponse,
} from "@/app/stopwatch/model";

// ended_at が空の usages が「使用中のタイマー」
export type ActiveUsage = {
  id: number;
  machine_id: number;
  user_id: string | null;
  started_at: string;
  reservations: { user_id: string | null; deadline_at: string | null }[];
};

// 直近に終わった利用
export type EndedUsage = {
  id: number;
  machine_id: number;
  ended_at: string;
  reservations: { user_id: string | null }[];
};

// 予約が付いた利用が終わった直後の器具。until まではその予約者だけが開始できる
export type Hold = {
  usageId: number;
  userId: string;
  until: number;
};

// 判定の結果、操作を断るときの内容
export type Rejection = { status: number; message: string };

function reservedBy(usage: { reservations: { user_id: string | null }[] }): string | null {
  return usage.reservations[0]?.user_id ?? null;
}

// 直近に終わった利用（ended_at の新しい順）のうち、器具ごとに最後の1件を見て、
// 予約が付いていれば予約者の順番とする。
// 予約者やほかの人がその後に使い始めていれば、その利用のほうが新しいので順番は終わっている
export function findHolds(endedUsages: EndedUsage[]): Map<number, Hold> {
  const holds = new Map<number, Hold>();
  const seen = new Set<number>();
  for (const usage of endedUsages) {
    if (seen.has(usage.machine_id)) continue;
    seen.add(usage.machine_id);
    const userId = reservedBy(usage);
    if (userId) {
      holds.set(usage.machine_id, {
        usageId: usage.id,
        userId,
        until: Date.parse(usage.ended_at) + RESERVATION_HOLD_SECONDS * 1000,
      });
    }
  }
  return holds;
}

export function holdSecondsLeft(hold: Hold, now: number): number {
  return Math.max(1, Math.ceil((hold.until - now) / 1000));
}

// 予約が入った利用の、終了の期限までの残り秒数。過ぎていれば 0、予約や期限がなければ null
export function deadlineSecondsLeft(usage: ActiveUsage, now: number): number | null {
  const deadlineAt = usage.reservations[0]?.deadline_at;
  if (!deadlineAt) return null;
  return Math.max(0, Math.ceil((Date.parse(deadlineAt) - now) / 1000));
}

// 使用中の器具は順番待ちではないので除く
function idleHolds(usages: ActiveUsage[], holds: Map<number, Hold>): [number, Hold][] {
  const activeMachineIds = new Set(usages.map(({ machine_id }) => machine_id));
  return [...holds].filter(([machineId]) => !activeMachineIds.has(machineId));
}

// 自分が予約している（または順番が来ている）器具。予約は1人1つまで
export function findMyReservation(
  usages: ActiveUsage[],
  holds: Map<number, Hold>,
  userId: string,
): number | null {
  return (
    usages.find((usage) => reservedBy(usage) === userId)?.machine_id ??
    idleHolds(usages, holds).find(([, hold]) => hold.userId === userId)?.[0] ??
    null
  );
}

export function buildStopwatchResponse(
  usages: ActiveUsage[],
  holds: Map<number, Hold>,
  userId: string,
  isAdmin: boolean,
  now: number,
): StopwatchResponse {
  return {
    isAdmin,
    myReservationMachineId: findMyReservation(usages, holds, userId),
    machines: [
      ...usages.map((usage) => {
        const reserver = reservedBy(usage);
        const elapsed = now - Date.parse(usage.started_at);
        return {
          id: usage.machine_id,
          state: {
            isRunning: true,
            seconds: Math.max(0, Math.floor(elapsed / 1000)),
            startedByMe: usage.user_id === userId,
            isReserved: reserver !== null,
            reservedByMe: reserver === userId,
            deadlineSecondsLeft: deadlineSecondsLeft(usage, now),
            hold: null,
          },
        };
      }),
      ...idleHolds(usages, holds).map(([machineId, hold]) => ({
        id: machineId,
        state: {
          isRunning: false,
          seconds: 0,
          startedByMe: false,
          isReserved: true,
          reservedByMe: hold.userId === userId,
          deadlineSecondsLeft: null,
          hold: { forMe: hold.userId === userId, secondsLeft: holdSecondsLeft(hold, now) },
        },
      })),
    ],
  };
}

// 開始できるか。予約者の順番の間は、予約者以外は開始できない
export function checkStart(hold: Hold | undefined, userId: string, now: number): Rejection | null {
  if (!hold || hold.userId === userId) return null;
  const left = holdSecondsLeft(hold, now);
  return {
    status: 409,
    message: `予約した人の順番です。あと${Math.floor(left / 60)}分${left % 60}秒で使えるようになります。`,
  };
}

// 他人の利用は管理者だけが終了できる（管理者の強制終了）
export function checkEnd(
  usage: { user_id: string | null } | null,
  userId: string,
  isAdmin: boolean,
): Rejection | null {
  if (isAdmin || !usage || usage.user_id === userId) return null;
  return { status: 403, message: "他の人の利用は終了できません。" };
}

export const OTHERS_RESERVED: Rejection = {
  status: 409,
  message: "ほかの人がすでに予約しているため、予約できませんでした。",
};

// 使用中の器具を予約できるか（予約は1人1つまでの判定は checkReservationLimit）。
// "already" は自分がすでに予約済みで、何もしなくてよい
export function checkReserve(usage: ActiveUsage, userId: string): Rejection | "already" | null {
  if (usage.user_id === userId) {
    return { status: 400, message: "自分が使用中の器具は予約できません。" };
  }
  const reserver = reservedBy(usage);
  if (reserver === null) return null;
  return reserver === userId ? "already" : OTHERS_RESERVED;
}

// 予約は1人1つまで（使用中の器具の予約と、順番が来ている器具を合わせて数える）
export function checkReservationLimit(
  usages: ActiveUsage[],
  holds: Map<number, Hold>,
  userId: string,
): Rejection | null {
  if (findMyReservation(usages, holds, userId) === null) return null;
  return {
    status: 409,
    message: "予約は1人1つまでです。ほかの器具の予約をキャンセルしてから予約してください。",
  };
}

// 予約を取り消せるか。使用中の器具ならその利用の予約、空いていれば順番待ちの予約が対象。
// 取り消す予約がなければ null（何もしない）
export function checkCancel(
  usage: ActiveUsage | undefined,
  hold: Hold | undefined,
  userId: string,
): Rejection | { usageId: number } | null {
  const target = usage
    ? { usageId: usage.id, reservedBy: reservedBy(usage) }
    : hold
      ? { usageId: hold.usageId, reservedBy: hold.userId }
      : null;
  if (!target || target.reservedBy === null) return null;
  if (target.reservedBy !== userId) {
    return { status: 403, message: "他の人の予約はキャンセルできません。" };
  }
  return { usageId: target.usageId };
}
