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
  const { isRunning, hold } = state ?? IDLE;
  if (isRunning) return "使用中";
  if (hold) return hold.forMe ? "あなたの番です" : "予約した人の順番";
  return "空き";
}
