import { describe, expect, it } from "vitest";
import { RESERVATION_HOLD_SECONDS } from "@/app/stopwatch/model";
import {
  buildStopwatchResponse,
  checkCancel,
  checkEnd,
  checkReservationLimit,
  checkReserve,
  checkStart,
  findHolds,
  findMyReservation,
  type ActiveUsage,
  type EndedUsage,
  type Hold,
} from "@/lib/reservation";

// 登場人物：自分（me）と、ほかの利用者（bob, carol）
const ME = "me";
const BOB = "bob";
const CAROL = "carol";

const NOW = Date.parse("2026-01-01T10:00:00Z");
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOLD_MS = RESERVATION_HOLD_SECONDS * SECOND;
const iso = (ms: number) => new Date(ms).toISOString();

let nextId = 1;
function using(
  machineId: number,
  userId: string,
  reservedBy: string | null = null,
  deadlineAt: string | null = null,
): ActiveUsage {
  return {
    id: nextId++,
    machine_id: machineId,
    user_id: userId,
    started_at: iso(NOW - 10 * MINUTE),
    reservations: reservedBy ? [{ user_id: reservedBy, deadline_at: deadlineAt }] : [],
  };
}
function ended(
  machineId: number,
  endedAgoMs: number,
  reservedBy: string | null = null,
): EndedUsage {
  return {
    id: nextId++,
    machine_id: machineId,
    ended_at: iso(NOW - endedAgoMs),
    reservations: reservedBy ? [{ user_id: reservedBy }] : [],
  };
}
function holdFor(userId: string, untilMs = NOW + HOLD_MS, usageId = 999): Hold {
  return { usageId, userId, until: untilMs };
}

describe("予約者の順番（findHolds）", () => {
  it("予約付きの利用が終わったら、終了から3分間はその予約者の順番", () => {
    const holds = findHolds([ended(1, 30 * SECOND, BOB)]);
    expect(holds.get(1)).toMatchObject({ userId: BOB, until: NOW - 30 * SECOND + HOLD_MS });
  });

  it("予約なしで終わった器具は順番待ちにならない", () => {
    expect(findHolds([ended(1, 30 * SECOND)]).size).toBe(0);
  });

  it("予約者の順番の後にほかの利用が終わっていれば、順番は終わっている（最新の1件だけを見る）", () => {
    // 新しい順：予約なしの利用 → 予約付きの利用
    const holds = findHolds([ended(1, 10 * SECOND), ended(1, 60 * SECOND, BOB)]);
    expect(holds.has(1)).toBe(false);
  });

  it("器具ごとに別々に判定する", () => {
    const holds = findHolds([ended(1, 10 * SECOND, BOB), ended(2, 20 * SECOND, CAROL)]);
    expect(holds.get(1)?.userId).toBe(BOB);
    expect(holds.get(2)?.userId).toBe(CAROL);
  });
});

describe("開始（checkStart）", () => {
  it("予約者の順番でなければ誰でも開始できる", () => {
    expect(checkStart(undefined, ME, NOW)).toBeNull();
  });

  it("自分の順番なら開始できる", () => {
    expect(checkStart(holdFor(ME), ME, NOW)).toBeNull();
  });

  it("ほかの人の順番の間は開始できず、残り時間を伝える", () => {
    const rejection = checkStart(holdFor(BOB, NOW + 2 * MINUTE + 5 * SECOND), ME, NOW);
    expect(rejection?.status).toBe(409);
    expect(rejection?.message).toContain("あと2分5秒");
  });

  it("残りが1秒未満でも「あと0分1秒」と出す（0秒にはしない）", () => {
    const rejection = checkStart(holdFor(BOB, NOW + 200), ME, NOW);
    expect(rejection?.message).toContain("あと0分1秒");
  });
});

describe("終了（checkEnd）", () => {
  it("自分の利用は終了できる", () => {
    expect(checkEnd({ user_id: ME }, ME, false)).toBeNull();
  });

  it("ほかの人の利用は終了できない", () => {
    expect(checkEnd({ user_id: BOB }, ME, false)?.status).toBe(403);
  });

  it("管理者はほかの人の利用も終了できる（強制終了）", () => {
    expect(checkEnd({ user_id: BOB }, ME, true)).toBeNull();
  });

  it("使用中でなければ何もしない（エラーにしない）", () => {
    expect(checkEnd(null, ME, false)).toBeNull();
  });
});

describe("予約（checkReserve）", () => {
  it("ほかの人が使用中で予約がなければ予約できる", () => {
    expect(checkReserve(using(1, BOB), ME)).toBeNull();
  });

  it("自分が使用中の器具は予約できない", () => {
    expect(checkReserve(using(1, ME), ME)).toMatchObject({ status: 400 });
  });

  it("ほかの人がすでに予約していれば予約できない", () => {
    expect(checkReserve(using(1, BOB, CAROL), ME)).toMatchObject({ status: 409 });
  });

  it("自分がすでに予約していれば何もしない（二重に押してもエラーにしない）", () => {
    expect(checkReserve(using(1, BOB, ME), ME)).toBe("already");
  });
});

describe("予約は1人1つまで（checkReservationLimit）", () => {
  it("ほかに予約がなければ予約できる", () => {
    expect(checkReservationLimit([using(1, BOB)], new Map(), ME)).toBeNull();
  });

  it("使用中の別の器具を予約していれば予約できない", () => {
    const usages = [using(1, BOB), using(2, CAROL, ME)];
    expect(checkReservationLimit(usages, new Map(), ME)).toMatchObject({ status: 409 });
  });

  it("空いた器具で自分の順番が来ている間も予約できない", () => {
    const holds = new Map([[2, holdFor(ME)]]);
    expect(checkReservationLimit([using(1, BOB)], holds, ME)).toMatchObject({ status: 409 });
  });

  it("自分の順番だった器具をほかの人が使い始めていれば、その順番は数えない", () => {
    // 器具2：自分の順番だったが、今は carol が使用中
    const usages = [using(1, BOB), using(2, CAROL)];
    const holds = new Map([[2, holdFor(ME)]]);
    expect(checkReservationLimit(usages, holds, ME)).toBeNull();
  });

  it("ほかの人の予約や順番は数えない", () => {
    const usages = [using(1, BOB), using(2, CAROL, BOB)];
    const holds = new Map([[3, holdFor(CAROL)]]);
    expect(checkReservationLimit(usages, holds, ME)).toBeNull();
  });
});

describe("予約のキャンセル（checkCancel）", () => {
  it("使用中の器具の自分の予約はキャンセルできる", () => {
    const usage = using(1, BOB, ME);
    expect(checkCancel(usage, undefined, ME)).toEqual({ usageId: usage.id });
  });

  it("自分の順番が来ている器具の予約もキャンセルできる（すぐにほかの人が使える）", () => {
    expect(checkCancel(undefined, holdFor(ME, NOW + MINUTE, 42), ME)).toEqual({ usageId: 42 });
  });

  it("ほかの人の予約はキャンセルできない", () => {
    expect(checkCancel(using(1, BOB, CAROL), undefined, ME)).toMatchObject({ status: 403 });
    expect(checkCancel(undefined, holdFor(CAROL), ME)).toMatchObject({ status: 403 });
  });

  it("取り消す予約がなければ何もしない", () => {
    expect(checkCancel(using(1, BOB), undefined, ME)).toBeNull();
    expect(checkCancel(undefined, undefined, ME)).toBeNull();
  });

  it("使用中の器具では、前の利用の順番待ちではなく今の利用の予約を見る", () => {
    // 器具1：前の利用で自分の順番だったが、今は bob が使用中（予約なし）
    expect(checkCancel(using(1, BOB), holdFor(ME), ME)).toBeNull();
  });
});

describe("画面に返す状態（buildStopwatchResponse）", () => {
  const stateOf = (data: ReturnType<typeof buildStopwatchResponse>, machineId: number) =>
    data.machines.find(({ id }) => id === machineId)?.state;

  it("使用中の器具：経過秒数と、誰が使っていて誰が予約しているか", () => {
    const data = buildStopwatchResponse(
      [using(1, ME, BOB), using(2, BOB, ME), using(3, CAROL)],
      new Map(),
      ME,
      false,
      NOW,
    );
    expect(stateOf(data, 1)).toEqual({
      isRunning: true,
      seconds: 600,
      startedByMe: true,
      isReserved: true,
      reservedByMe: false,
      deadlineSecondsLeft: null,
      hold: null,
    });
    expect(stateOf(data, 2)).toMatchObject({ startedByMe: false, isReserved: true, reservedByMe: true });
    expect(stateOf(data, 3)).toMatchObject({ startedByMe: false, isReserved: false, reservedByMe: false });
    expect(data.myReservationMachineId).toBe(2);
  });

  it("予約が入った使用中の器具：期限まであと何秒か（過ぎたら 0、予約がなければ null）", () => {
    const data = buildStopwatchResponse(
      [
        using(1, ME, BOB, iso(NOW + 10 * MINUTE)),
        using(2, BOB, ME, iso(NOW + 4 * MINUTE + 200)),
        using(3, BOB, CAROL, iso(NOW - MINUTE)),
        using(4, BOB),
      ],
      new Map(),
      ME,
      false,
      NOW,
    );
    expect(stateOf(data, 1)?.deadlineSecondsLeft).toBe(600);
    expect(stateOf(data, 2)?.deadlineSecondsLeft).toBe(241);
    expect(stateOf(data, 3)?.deadlineSecondsLeft).toBe(0);
    expect(stateOf(data, 4)?.deadlineSecondsLeft).toBeNull();
  });

  it("空いて予約者の順番の器具：誰の順番か、あと何秒か", () => {
    const holds = new Map([
      [1, holdFor(ME, NOW + 90 * SECOND)],
      [2, holdFor(BOB, NOW + 30 * SECOND)],
    ]);
    const data = buildStopwatchResponse([], holds, ME, false, NOW);
    expect(stateOf(data, 1)).toMatchObject({
      isRunning: false,
      isReserved: true,
      reservedByMe: true,
      hold: { forMe: true, secondsLeft: 90 },
    });
    expect(stateOf(data, 2)).toMatchObject({ hold: { forMe: false, secondsLeft: 30 } });
    expect(data.myReservationMachineId).toBe(1);
  });

  it("順番待ちだった器具をすでに誰かが使い始めていれば、使用中として返す（二重に出さない）", () => {
    const data = buildStopwatchResponse([using(1, CAROL)], new Map([[1, holdFor(ME)]]), ME, false, NOW);
    expect(data.machines.filter(({ id }) => id === 1)).toHaveLength(1);
    expect(stateOf(data, 1)).toMatchObject({ isRunning: true, hold: null });
    expect(data.myReservationMachineId).toBeNull();
  });

  it("使用中でも順番待ちでもない器具は返さない（空き）", () => {
    const data = buildStopwatchResponse([using(1, BOB)], new Map(), ME, false, NOW);
    expect(data.machines.map(({ id }) => id)).toEqual([1]);
  });

  it("管理者かどうかを返す", () => {
    expect(buildStopwatchResponse([], new Map(), ME, true, NOW).isAdmin).toBe(true);
  });
});

describe("findMyReservation", () => {
  it("予約も順番もなければ null", () => {
    expect(findMyReservation([using(1, BOB)], new Map([[2, holdFor(BOB)]]), ME)).toBeNull();
  });
});
