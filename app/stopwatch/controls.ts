import type { StopwatchState } from "./model";

// 器具ごとに出す操作（Stopwatch.tsx で使う）
export type MachineControl =
  | "waitingForOthers" // 空いたが予約した人の順番。ほかの人は待つだけ
  | "control" // 「開始する」/「記録に戻る」
  | "reservedByMe" // 自分が予約している（キャンセルできる）
  | "reservedByOther" // ほかの人が予約している
  | "reservationLimit" // 別の器具を予約しているので予約できない
  | "reserve"; // 「予約する」

const IDLE: StopwatchState = {
  isRunning: false,
  seconds: 0,
  startedByMe: false,
  isReserved: false,
  reservedByMe: false,
  deadlineSecondsLeft: null,
  hold: null,
};

export function machineControl(
  state: StopwatchState | undefined,
  myReservationMachineId: number | null,
  machineId: number,
): MachineControl {
  const { isRunning, startedByMe, isReserved, reservedByMe, hold } = state ?? IDLE;
  if (!isRunning && hold !== null && !hold.forMe) return "waitingForOthers";
  if (!isRunning || startedByMe) return "control";
  if (reservedByMe) return "reservedByMe";
  if (isReserved) return "reservedByOther";
  if (myReservationMachineId !== null && myReservationMachineId !== machineId) {
    return "reservationLimit";
  }
  return "reserve";
}

export function machineStatusLabel(state: StopwatchState | undefined): string {
  const { isRunning, startedByMe, isReserved, reservedByMe, hold } = state ?? IDLE;
  if (isRunning) {
    if (reservedByMe) return "あなたが予約中";
    if (startedByMe) return isReserved ? "次の予約あり" : "あなたが使用中";
    return isReserved ? "使用中・予約あり" : "使用中";
  }
  if (hold) return hold.forMe ? "あなたの番です" : "予約した人の順番";
  return "空き";
}

export function formatElapsed(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes.toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}

export function formatRemaining(seconds: number): string {
  return `${Math.floor(seconds / 60)}分${(seconds % 60).toString().padStart(2, "0")}秒`;
}

// 器具のカードに大きく出す時間。見る人にとって一番大事なものを1つだけ選ぶ。空きなら null。
// 期限が来ても自動では終了しないので、予約した人には「空く予定」と伝える
export function machineTime(
  state: StopwatchState | undefined,
): { label: string; value: string } | null {
  const { isRunning, seconds, startedByMe, reservedByMe, deadlineSecondsLeft, hold } =
    state ?? IDLE;
  if (!isRunning) {
    if (!hold) return null;
    return {
      label: hold.forMe ? "開始できる残り時間" : "使えるまで",
      value: formatRemaining(hold.secondsLeft),
    };
  }
  if (deadlineSecondsLeft !== null && startedByMe) {
    return deadlineSecondsLeft === 0
      ? { label: "終了時刻を過ぎています", value: "終了してください" }
      : { label: "使える残り時間", value: formatRemaining(deadlineSecondsLeft) };
  }
  if (deadlineSecondsLeft !== null && reservedByMe) {
    return deadlineSecondsLeft === 0
      ? { label: "終了予定を過ぎています", value: "終了待ち" }
      : { label: "空く予定まで", value: formatRemaining(deadlineSecondsLeft) };
  }
  return { label: "経過時間", value: formatElapsed(seconds) };
}

// 記録画面で、使用中の人に出す予約の知らせ
export function userDeadlineMessage(secondsLeft: number | null): string {
  if (secondsLeft === null) return "次の予約あり";
  if (secondsLeft === 0) return "次の予約あり・終了してください";
  return `次の予約あり・あと${formatRemaining(secondsLeft)}`;
}
