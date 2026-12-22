"use client";

import { ClipboardListIcon, TimerIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useStopwatches } from "./use-stopwatches";
import { useRouter } from "next/navigation";
import { machineControl, machineStatusLabel, machineTime } from "./controls";

type Machine = {
  id: number;
  name: string;
};

type MachinesResponse = {
  machines?: Machine[];
  error?: string;
};

export function Stopwatch() {
  const router = useRouter();
  const { data, error, pending, sendAction } = useStopwatches();
  const [machines, setMachines] = useState<Machine[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusError, setStatusError] = useState("");
  const [updatingMachineId, setUpdatingMachineId] = useState<number | null>(
    null,
  );

  useEffect(() => {
    async function fetchMachines() {
      try {
        const response = await fetch("/api/machines");
        const data = (await response.json()) as MachinesResponse;

        if (!response.ok) {
          setStatusError(data.error ?? "器具の状態を取得できませんでした。");
          return;
        }

        setMachines(data.machines ?? []);
      } catch (error) {
        console.error(error);
        setStatusError("器具の状態を取得できませんでした。");
      } finally {
        setIsLoading(false);
      }
    }

    fetchMachines();
  }, []);

  async function handleRecordButtonClick(machineId: number, isRunning: boolean) {
    setStatusError("");
    setUpdatingMachineId(machineId);

    try {
      // 利用中ならそのまま記録画面へ。開始時のエラーは useStopwatches 側で表示する。
      if (isRunning || (await sendAction("start", machineId))) {
        router.push(`/history?machineId=${machineId}`);
      }
    } finally {
      setUpdatingMachineId(null);
    }
  }

  async function handleReservationButtonClick(machineId: number, action: "reserve" | "cancel") {
    setStatusError("");
    await sendAction(action, machineId);
  }

  // 管理者が、終了されずに残っている他人の利用を終了する
  async function handleForceEndButtonClick(machine: Machine) {
    if (!window.confirm(`${machine.name}の利用を強制終了しますか？`)) return;
    setStatusError("");
    await sendAction("reset", machine.id);
  }

  return (
    <>
      {error && (
        <p role="alert" className="machine-message">
          {error}
        </p>
      )}
      {statusError && (
        <p role="alert" className="machine-message machine-message-error">
          {statusError}
        </p>
      )}
      {isLoading && <p className="machine-message">Loading machines...</p>}
      {!isLoading && !statusError && machines.length === 0 && (
        <p className="machine-message">器具がまだ登録されていません。</p>
      )}
      <div className="machine-list">
        {machines.map((machine) => {
          const state = data?.machines.find(
            ({ id }) => id === machine.id,
          )?.state;
          const isUpdating = updatingMachineId === machine.id;
          const disabled = pending || isUpdating;
          const isRunning = state?.isRunning ?? false;
          const hold = state?.hold ?? null;
          const time = machineTime(state);
          const control = machineControl(
            state,
            data?.myReservationMachineId ?? null,
            machine.id,
          );
          const canForceEnd = (data?.isAdmin ?? false) && isRunning;

          return (
            <section
              key={machine.id}
              className="machine"
              aria-labelledby={`machine-${machine.id}`}
            >
              {/* この器具で行った種目の記録へ（記録画面の検索に器具名を入れて開く） */}
              <Link
                href={`/records?q=${encodeURIComponent(machine.name)}`}
                className="machine-records-link"
                aria-label={`${machine.name}の記録を見る`}
              >
                <ClipboardListIcon aria-hidden size={16} />
                記録
              </Link>
              <h2 id={`machine-${machine.id}`}>{machine.name}</h2>
              <p className="machine-status">
                {data ? machineStatusLabel(state) : "--"}
              </p>
              <div className="stopwatch">
                {time && (
                  <div className="machine-time">
                    <p className="machine-time-label">{time.label}</p>
                    <p className="machine-time-value">{time.value}</p>
                  </div>
                )}

                <div className="stopwatch-controls">
                  {control === "control" ? (
                    <>
                      <button
                        className={isRunning ? "machine-button machine-button-return" : "machine-button"}
                        onClick={() => void handleRecordButtonClick(machine.id, isRunning)}
                        disabled={disabled}
                      >
                        {isRunning && !isUpdating && <TimerIcon aria-hidden size={17} />}
                        {isUpdating ? "更新中..." : isRunning ? "記録に戻る" : "開始する"}
                      </button>
                      {hold?.forMe && (
                        <button
                          className="machine-button-danger"
                          onClick={() => void handleReservationButtonClick(machine.id, "cancel")}
                          disabled={disabled}
                        >
                          予約をキャンセル
                        </button>
                      )}
                    </>
                  ) : control === "reservedByMe" ? (
                    <>
                      <p className="machine-notice">空いたらメールでお知らせします</p>
                      <button
                        className="machine-button-danger"
                        onClick={() => void handleReservationButtonClick(machine.id, "cancel")}
                        disabled={disabled}
                      >
                        予約をキャンセル
                      </button>
                    </>
                  ) : control === "reservationLimit" ? (
                    <button className="machine-button-reserve" disabled>
                      予約は1人1つまで
                    </button>
                  ) : control === "reserve" ? (
                    <button
                      className="machine-button-reserve"
                      onClick={() => void handleReservationButtonClick(machine.id, "reserve")}
                      disabled={disabled}
                    >
                      {isUpdating ? "更新中..." : "予約する"}
                    </button>
                  ) : null}
                  {canForceEnd && (
                    <button
                      className="machine-button-danger"
                      onClick={() => void handleForceEndButtonClick(machine)}
                      disabled={disabled}
                    >
                      強制終了
                    </button>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
