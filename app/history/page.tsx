"use client";

import Link from "next/link";
import { LayoutGridIcon } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { userDeadlineMessage } from "../stopwatch/controls";
import { useStopwatches } from "../stopwatch/use-stopwatches";
import { BODY_PARTS, isPositiveId, parseSets, type BodyPart, type Exercise, type HistoryData, type SetInput, type LatestWorkout, type WorkoutSession } from "@/lib/workouts";
import styles from "./history.module.css";

type WorkoutDraft = {
  exerciseId: string;
  sets: SetInput[];
  showAdd: boolean;
  name: string;
  retryBody: string | null;
  saveError: string;
};

const workoutDraftKey = (usageId: number) => `machine-timer:workout-draft:${usageId}`;

function readWorkoutDraft(usageId: number): WorkoutDraft | undefined {
  try {
    const draft = JSON.parse(sessionStorage.getItem(workoutDraftKey(usageId)) ?? "null");
    // 入力途中の空欄も復元するため、値の妥当性ではなくデータの形だけを確認する。
    if (typeof draft?.exerciseId === "string"
      && Array.isArray(draft.sets) && draft.sets.length > 0 && draft.sets.length <= 100
      && draft.sets.every((set: SetInput | null) => set && typeof set.weight === "string" && typeof set.reps === "string")
      && typeof draft.showAdd === "boolean" && typeof draft.name === "string"
      && (draft.retryBody === null || typeof draft.retryBody === "string")
      && typeof draft.saveError === "string") return draft;
  } catch {
    // 壊れた下書きやストレージの利用制限で、記録画面を開けなくしない。
  }
}

function writeWorkoutDraft(usageId: number, draft: WorkoutDraft | null) {
  try {
    if (draft) {
      sessionStorage.setItem(workoutDraftKey(usageId), JSON.stringify(draft));
    } else {
      sessionStorage.removeItem(workoutDraftKey(usageId));
    }
  } catch {
    // ストレージが使えなくても、入力や記録の保存は続けられるようにする。
  }
}

function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}

async function responseData(response: Response) {
  if (response.redirected) throw new Error("ログインし直してから再試行してください。");
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "処理に失敗しました。再試行してください。");
  return body;
}

function HistoryForm({ machineId }: { machineId: number }) {
  const router = useRouter();
  const { data: timerData, error: timerError, sendAction } = useStopwatches();
  const timer = timerData?.machines.find(({ id }) => id === machineId)?.state;
  const [history, setHistory] = useState<HistoryData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [exerciseId, setExerciseId] = useState("");
  const [sets, setSets] = useState<SetInput[]>([{ weight: "", reps: "" }]);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [bodyPart, setBodyPart] = useState<BodyPart>("other");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [ending, setEnding] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [retryBody, setRetryBody] = useState<string | null>(null);
  const [latest, setLatest] = useState<LatestWorkout | null>(null); 
  const [history2, setHistory2] = useState<WorkoutSession[] | null>(null); // 全履歴
  const [showHistory, setShowHistory] = useState(false); // モーダル開閉
  const inFlight = useRef(false);
  const addingInFlight = useRef(false);
  const hasSetInput = sets.some(({ weight, reps }) => weight !== "" || reps !== "");

  // 器具の情報・利用状態・種目リストを読み込む。
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/records?machineId=${machineId}`, {
          cache: "no-store", signal: controller.signal,
        });
        const next: HistoryData = await responseData(response);
        if (controller.signal.aborted) return;
        setHistory(next);
        const draft = next.usageId ? readWorkoutDraft(next.usageId) : undefined;
        if (draft) {
          setExerciseId(draft.exerciseId);
          setSets(draft.sets);
          setShowAdd(draft.showAdd);
          setName(draft.name);
          setRetryBody(draft.retryBody);
          setSaveError(draft.saveError);
        } else if (next.exercises.length === 1) {
          setExerciseId(String(next.exercises[0].id));
        }
        setLoadError("");
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error instanceof Error ? error.message : "種目を取得できませんでした。");
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [machineId, reload]);

  useEffect(() => {
    if (!history?.usageId || saving || ending) return;
    writeWorkoutDraft(history.usageId, { exerciseId, sets, showAdd, name, retryBody, saveError });
  }, [history?.usageId, exerciseId, sets, showAdd, name, retryBody, saveError, saving, ending]);

  // 選択中の種目が変わったら、その種目の前回の記録を取りに行く。
    useEffect(() => {
    const controller = new AbortController();
    async function loadLatest() {
      if (!exerciseId) { setLatest(null); return; }
      try {
        const response = await fetch(`/api/records/latest?machineId=${machineId}&exerciseId=${exerciseId}`, {
          cache: "no-store", signal: controller.signal,
        });
        const body = await responseData(response);
        if (!controller.signal.aborted) setLatest(body.latest ?? null);
      } catch {
        if (!controller.signal.aborted) setLatest(null);
      }
    }
    void loadLatest();
    return () => controller.abort();
  }, [machineId, exerciseId]);

  async function addExercise(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (addingInFlight.current || inFlight.current || retryBody || !name.trim()) return;
    addingInFlight.current = true;
    setAdding(true);
    setAddError("");
    setNotice("");
    try {
      const response = await fetch("/api/exercises", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ machineId, name: name.trim(), bodyPart }),
      });
      const { exercise }: { exercise: Exercise } = await responseData(response);
      setHistory((current) => current ? {
        ...current,
        exercises: current.exercises.some(({ id }) => id === exercise.id)
          ? current.exercises : [...current.exercises, exercise],
      } : current);
      setExerciseId(String(exercise.id));
      setName("");
      setBodyPart("other");
      setShowAdd(false);
      setNotice(`「${exercise.name}」を追加しました。`);
    } catch (error) {
      setAddError(error instanceof Error ? error.message : "種目を追加できませんでした。");
    } finally {
      addingInFlight.current = false;
      setAdding(false);
    }
  }

  async function finishWorkout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || addingInFlight.current || !history?.usageId) return;
    if (!retryBody && !hasSetInput) {
      await finishWithoutSaving();
      return;
    }
    if (!retryBody && (!exerciseId || !parseSets(sets))) {
      setSaveError("種目を選び、全セットの重量と回数を入力してください。");
      return;
    }
    const body = retryBody ?? JSON.stringify({ machineId, usageId: history.usageId, exerciseId: Number(exerciseId), sets });
    inFlight.current = true;
    setSaving(true);
    setSaveError("");
    try {
      const response = await fetch("/api/records", {
        method: "POST", headers: { "Content-Type": "application/json" }, body,
      });
      if (!response.ok || response.redirected) {
        // 明示的な失敗応答なら編集可能に戻す。DB処理は全体がロールバックされる。
        setRetryBody(null);
        await responseData(response);
        throw new Error("保存できませんでした。ログイン状態を確認してください。");
      }
      // 保存済みの応答を確認してから移動する。
      await responseData(response);
      writeWorkoutDraft(history.usageId, null);
      router.push("/");
      router.refresh();
    } catch (error) {
      // 通信が途切れた場合は同一の利用ID・内容で再試行し、DB側で重複を防ぐ。
      if (error instanceof TypeError || error instanceof SyntaxError) {
        setRetryBody(body);
        setSaveError("保存結果を確認できませんでした。同じ内容で再試行してください。記録は重複しません。");
      } else {
        setSaveError(error instanceof Error ? error.message : "保存できませんでした。");
      }
      inFlight.current = false;
      setSaving(false);
    }
  }

  async function finishWithoutSaving() {
    if (inFlight.current || addingInFlight.current || retryBody || !history?.usageId) return;
    inFlight.current = true;
    setEnding(true);
    setSaveError("");
    if (await sendAction("reset", machineId)) {
      writeWorkoutDraft(history.usageId, null);
      router.push("/");
      router.refresh();
    } else {
      inFlight.current = false;
      setEnding(false);
    }
  }

  function changeSet(index: number, field: keyof SetInput, value: string) {
    setSets((current) => current.map((set, i) => i === index ? { ...set, [field]: value } : set));
  }

  // 履歴ボタンを押したら、その種目の全履歴を取ってモーダルを開く。
  async function openHistory() {
    if (!exerciseId) return;
    setShowHistory(true);
    setHistory2(null);
    try {
      const response = await fetch(`/api/records/history?machineId=${machineId}&exerciseId=${exerciseId}`, {
        cache: "no-store",
      });
      const body = await responseData(response);
      setHistory2(body.history ?? []);
    } catch {
      setHistory2([]);
    }
  }

  const locked = saving || ending || adding || retryBody !== null;
  const isTiming = history?.usageId != null && timer?.startedByMe === true;

  return (
    <main className={styles.main}>
      <header className={styles.heading}>
        <h1>{history?.machine.name ?? "トレーニング記録"}</h1>
      </header>
      <section className={styles.timer} aria-label={history?.usageId ? "器具の利用時間" : undefined}>
        {history?.usageId && <strong>{isTiming ? formatTime(timer.seconds) : "--:--"}</strong>}
        <Link href="/" className={styles.machineListLink}>
          <LayoutGridIcon size={17} aria-hidden="true" />
          器具一覧を見る
        </Link>
        {isTiming && timer.isReserved && <p>{userDeadlineMessage(timer.deadlineSecondsLeft)}</p>}
      </section>

      {!history && !loadError && <p role="status">種目を読み込んでいます…</p>}
      {loadError && <div className={styles.message}>
        <p role="alert">{loadError}</p>
        <button type="button" className={styles.secondary} onClick={() => { setLoadError(""); setReload((value) => value + 1); }}>再読み込み</button>
        <Link className={styles.back} href="/login">ログインを確認する</Link>
      </div>}

      {history && <>
        {timerError && <p role="status" className={styles.muted}>{timerError}</p>}
        {!history.usageId && <p className={styles.message}>器具一覧から利用を開始してください。</p>}

        <section className={styles.exercise} aria-label="種目">
          <label className={styles.srOnly} htmlFor="exercise">種目を選択</label>
          <select id="exercise" form="workout-form" value={exerciseId} onChange={(event) => { setExerciseId(event.target.value); setNotice(""); }} required={hasSetInput} disabled={locked || !history.usageId || history.exercises.length === 0}>
            <option value="">{history.exercises.length ? "種目を選択" : "種目なし"}</option>
            {history.exercises.map((exercise) => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}
          </select>
          {!showAdd ? <button className={styles.addExercise} type="button" disabled={locked} onClick={() => { setShowAdd(true); setNotice(""); }}>＋ 種目を追加</button> : (
            <form className={styles.addForm} onSubmit={addExercise}>
              <label className={styles.srOnly} htmlFor="exercise-name">種目名</label>
              <input id="exercise-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required disabled={locked} placeholder="種目名" />
              <label className={styles.srOnly} htmlFor="exercise-body-part">メインの部位</label>
              <select id="exercise-body-part" value={bodyPart} onChange={(event) => setBodyPart(event.target.value as BodyPart)} disabled={locked}>
                {BODY_PARTS.map(({ id, label }) => <option key={id} value={id}>{id === "other" ? "部位：その他" : `部位：${label}`}</option>)}
              </select>
              {addError && <p role="alert" className={styles.error}>{addError}</p>}
              <div className={styles.addActions}>
                <button className={styles.secondary} type="button" disabled={locked} onClick={() => { setShowAdd(false); setAddError(""); }}>キャンセル</button>
                <button className={styles.primary} type="submit" disabled={locked || !name.trim()}>{adding ? "追加中…" : "追加"}</button>
              </div>
            </form>
          )}
          <span role="status" className={styles.srOnly}>{notice}</span>
        </section>

                {latest && (
          <section className={styles.lastWorkout} aria-label="前回の記録">
            <div className={styles.lastWorkoutHead}>
              <h2>前回の記録（{new Date(latest.performed_at).toLocaleDateString("ja-JP")}）</h2>
              <button type="button" className={styles.historyButton} onClick={() => openHistory()}>
                履歴
              </button>
            </div>
            <ul>
              {latest.sets.map((set, index) => (
                <li key={index}>{index + 1}セット目：{set.weight_kg}kg × {set.reps}回</li>
              ))}
            </ul>
          </section>
        )}

        {showHistory && (
          <div className={styles.modalOverlay} onClick={() => setShowHistory(false)}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
              <div className={styles.modalHead}>
                <h2>記録の履歴</h2>
                <button type="button" className={styles.modalClose} aria-label="閉じる" onClick={() => setShowHistory(false)}>✕</button>
              </div>
              <div className={styles.modalBody}>
                {history2 === null && <p>読み込んでいます…</p>}
                {history2 !== null && history2.length === 0 && <p>まだ記録がありません。</p>}
                {history2 !== null && history2.map((session, i) => (
                  <div key={i} className={styles.historySession}>
                    <h3>{new Date(session.performed_at).toLocaleDateString("ja-JP")}</h3>
                    <ul>
                      {session.sets.map((set, j) => (
                        <li key={j}>{j + 1}セット目：{set.weight_kg}kg × {set.reps}回</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {history.usageId && <form id="workout-form" className={styles.workout} onSubmit={finishWorkout}>
          {sets.map((set, index) => <fieldset key={index} className={styles.set} disabled={locked}>
            <legend>{index + 1}セット目</legend>
            <div className={styles.setFields} onKeyDown={(event) => {
              // 変換確定時に isComposing が false になる場合に備え、IME のキーコードも確認する。
              const { isComposing, keyCode } = event.nativeEvent;
              if (event.key === "Enter" && !isComposing && keyCode !== 229) event.preventDefault();
            }}>
              <div>
                <label htmlFor={`weight-${index}`}>重量（kg）</label>
                <input
                  id={`weight-${index}`}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  pattern="0*[0-9]{1,3}([.][0-9]{1,2})?"
                  title="0〜999.99の半角数字（小数点以下は2桁まで）"
                  required={hasSetInput}
                  value={set.weight}
                  onChange={(event) => changeSet(index, "weight", event.target.value)}
                  placeholder="20"
                />
              </div>
              <div><label htmlFor={`reps-${index}`}>回数（回）</label><input id={`reps-${index}`} type="number" inputMode="numeric" min="1" max="2147483647" step="1" required={hasSetInput} value={set.reps} onChange={(event) => changeSet(index, "reps", event.target.value)} placeholder="10" /></div>
            </div>
            {sets.length > 1 && <button type="button" className={styles.remove} aria-label={`${index + 1}セット目を削除`} onClick={() => setSets((current) => current.filter((_, i) => i !== index))}>削除</button>}
          </fieldset>)}
          <button type="button" className={styles.secondary} disabled={locked || sets.length >= 100} onClick={() => setSets((current) => [...current, { weight: "", reps: "" }])}>＋ セットを追加</button>
          <div className={styles.saveArea}>
            {saveError && <p role="alert" className={styles.error}>{saveError}</p>}
            <button type="submit" className={styles.primary} disabled={saving || ending || adding}>{saving ? "保存しています…" : ending ? "終了しています…" : retryBody ? "同じ内容で再試行" : hasSetInput ? "保存して終了" : "終了"}</button>
          </div>
        </form>}
      </>}
    </main>
  );
}

function HistoryContent() {
  const machineId = Number(useSearchParams().get("machineId"));
  if (!isPositiveId(machineId)) return <main className={styles.main}><h1>器具を選択してください</h1><p>器具一覧から利用を開始してください。</p><Link className={styles.back} href="/">器具一覧へ戻る</Link></main>;
  return <HistoryForm key={machineId} machineId={machineId} />;
}

export default function History() {
  return <div className={styles.page} lang="ja"><AppHeader /><Suspense fallback={<p className={styles.main}>読み込んでいます…</p>}><HistoryContent /></Suspense></div>;
}
