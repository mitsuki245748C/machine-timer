import { describe, expect, it } from "vitest";
import {
  machineControl,
  machineStatusLabel,
  machineTime,
  userDeadlineMessage,
} from "@/app/stopwatch/controls";
import type { StopwatchState } from "@/app/stopwatch/model";

const MACHINE = 1;
const OTHER_MACHINE = 2;

const idle: StopwatchState = {
  isRunning: false,
  seconds: 0,
  startedByMe: false,
  isReserved: false,
  reservedByMe: false,
  deadlineSecondsLeft: null,
  hold: null,
};
const state = (patch: Partial<StopwatchState>): StopwatchState => ({ ...idle, ...patch });
const running = (patch: Partial<StopwatchState> = {}) =>
  state({ isRunning: true, seconds: 60, ...patch });

describe("器具ごとに出す操作（machineControl）", () => {
  describe("空いている器具", () => {
    it("「開始する」を出す", () => {
      expect(machineControl(state({}), null, MACHINE)).toBe("control");
      expect(machineControl(undefined, null, MACHINE)).toBe("control");
    });

    it("別の器具を予約していても開始はできる", () => {
      expect(machineControl(state({}), OTHER_MACHINE, MACHINE)).toBe("control");
    });

    it("自分の順番なら「開始する」を出す", () => {
      const mine = state({ isReserved: true, reservedByMe: true, hold: { forMe: true, secondsLeft: 60 } });
      expect(machineControl(mine, MACHINE, MACHINE)).toBe("control");
    });

    it("ほかの人の順番なら、開始も予約もできず待つだけ", () => {
      const others = state({ isReserved: true, hold: { forMe: false, secondsLeft: 60 } });
      expect(machineControl(others, null, MACHINE)).toBe("waitingForOthers");
    });
  });

  describe("自分が使用中の器具", () => {
    it("予約が入っていても「記録に戻る」を出す（自分の器具は予約できない）", () => {
      expect(machineControl(running({ startedByMe: true }), null, MACHINE)).toBe("control");
      expect(machineControl(running({ startedByMe: true, isReserved: true }), null, MACHINE)).toBe(
        "control",
      );
    });
  });

  describe("ほかの人が使用中の器具", () => {
    it("予約がなければ「予約する」を出す", () => {
      expect(machineControl(running(), null, MACHINE)).toBe("reserve");
    });

    it("自分が予約していれば、予約中の表示とキャンセルを出す", () => {
      const reserved = running({ isReserved: true, reservedByMe: true });
      expect(machineControl(reserved, MACHINE, MACHINE)).toBe("reservedByMe");
    });

    it("ほかの人が予約していれば予約できない", () => {
      expect(machineControl(running({ isReserved: true }), null, MACHINE)).toBe("reservedByOther");
    });

    it("別の器具を予約していれば予約できない（1人1つまで）", () => {
      expect(machineControl(running(), OTHER_MACHINE, MACHINE)).toBe("reservationLimit");
    });

    it("ほかの人の予約があるときは「1人1つまで」より「ほかの人が予約」を優先して出す", () => {
      expect(machineControl(running({ isReserved: true }), OTHER_MACHINE, MACHINE)).toBe(
        "reservedByOther",
      );
    });
  });
});

describe("器具の状態の表示（machineStatusLabel）", () => {
  it.each([
    ["空き", idle],
    ["使用中", running()],
    ["使用中・予約あり", running({ isReserved: true })],
    ["あなたが使用中", running({ startedByMe: true })],
    ["次の予約あり", running({ startedByMe: true, isReserved: true })],
    ["あなたが予約中", running({ isReserved: true, reservedByMe: true })],
    ["あなたの番です", state({ hold: { forMe: true, secondsLeft: 60 } })],
    ["予約した人の順番", state({ hold: { forMe: false, secondsLeft: 60 } })],
  ])("%s", (label, s) => {
    expect(machineStatusLabel(s)).toBe(label);
  });
});

describe("カードに大きく出す時間（machineTime）", () => {
  const mine = (deadlineSecondsLeft: number | null) =>
    running({ startedByMe: true, isReserved: true, deadlineSecondsLeft });
  const reserved = (deadlineSecondsLeft: number | null) =>
    running({ isReserved: true, reservedByMe: true, deadlineSecondsLeft });

  it("空きなら出さない", () => {
    expect(machineTime(idle)).toBeNull();
    expect(machineTime(undefined)).toBeNull();
  });

  it("使用中で予約に関係なければ経過時間", () => {
    expect(machineTime(running())).toEqual({ label: "経過時間", value: "01:00" });
    // ほかの人どうしの予約の期限は出さない
    expect(machineTime(running({ isReserved: true, deadlineSecondsLeft: 100 }))?.label).toBe("経過時間");
  });

  it("予約が入ったら、使用中の人には使える残り時間", () => {
    expect(machineTime(mine(605))).toEqual({ label: "使える残り時間", value: "10分05秒" });
    expect(machineTime(mine(0))?.value).toBe("終了してください");
  });

  it("予約した人には、空く予定までの時間", () => {
    expect(machineTime(reserved(605))).toEqual({ label: "空く予定まで", value: "10分05秒" });
    expect(machineTime(reserved(0))?.value).toBe("終了待ち");
  });

  it("期限のない予約では経過時間", () => {
    expect(machineTime(mine(null))?.label).toBe("経過時間");
    expect(machineTime(reserved(null))?.label).toBe("経過時間");
  });

  it("予約者の順番の間は、その残り時間", () => {
    expect(machineTime(state({ hold: { forMe: true, secondsLeft: 90 } }))).toEqual({
      label: "開始できる残り時間",
      value: "1分30秒",
    });
    expect(machineTime(state({ hold: { forMe: false, secondsLeft: 90 } }))?.label).toBe("使えるまで");
  });
});

describe("記録画面の予約の知らせ（userDeadlineMessage）", () => {
  it.each([
    ["次の予約あり・あと10分05秒", 605],
    ["次の予約あり・終了してください", 0],
    ["次の予約あり", null],
  ])("%s", (message, secondsLeft) => {
    expect(userDeadlineMessage(secondsLeft)).toBe(message);
  });
});
