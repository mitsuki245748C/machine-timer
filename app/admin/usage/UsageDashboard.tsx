"use client";

import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useEffect, useState } from "react";
import {
  addDays,
  FORGOTTEN_HOURS,
  formatDuration,
  isDateString,
  jstDate,
  type MachineStats,
  type PeriodDays,
  type UsageStatsResponse,
  type UserBucket,
} from "@/lib/usage-stats";
import styles from "./usage.module.css";

const PERIODS: { days: PeriodDays; label: string }[] = [
  { days: 1, label: "1日" },
  { days: 7, label: "7日間" },
  { days: 30, label: "30日間" },
];

function shortDate(date: string): string {
  const [, month, day] = date.split("-");
  return `${Number(month)}/${Number(day)}`;
}

// 日付バーの表示。例: 12/22（火） / 11/23〜12/22。今年でなければ年も付ける
function periodLabel(date: string, days: PeriodDays, today: string): string {
  const start = addDays(date, 1 - days);
  const withYear = (value: string) =>
    value.slice(0, 4) === today.slice(0, 4) ? shortDate(value) : `${value.slice(0, 4)}/${shortDate(value)}`;
  if (days > 1) return `${withYear(start)}〜${withYear(date)}`;
  const weekday = "日月火水木金土"[new Date(`${date}T00:00:00Z`).getUTCDay()];
  return `${withYear(date)}（${weekday}）`;
}

function bucketLabel(key: string, days: PeriodDays): string {
  return days === 1 ? `${key}時台` : shortDate(key);
}

export function UsageDashboard() {
  const [today] = useState(() => jstDate(Date.now()));
  const [date, setDate] = useState(today);
  const [days, setDays] = useState<PeriodDays>(1);
  const [data, setData] = useState<UsageStatsResponse | null>(null);
  // どの条件で失敗したかを一緒に持ち、条件を変えたら前のエラーを出さない
  const [failure, setFailure] = useState<{ query: string; message: string } | null>(null);
  const query = `date=${date}&days=${days}`;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/usage?${query}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body = await response.json().catch(() => null);
        if (!response.ok || !body) throw new Error(body?.error ?? "利用状況を取得できませんでした。");
        setData(body as UsageStatsResponse);
        setFailure(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const message = err instanceof Error ? err.message : "利用状況を取得できませんでした。";
        setFailure({ query, message });
      });
    return () => controller.abort();
  }, [query]);

  const error = failure?.query === query ? failure.message : null;
  const isStale = data !== null && (data.date !== date || data.days !== days);

  return (
    <>
      <div className={styles.filters}>
        <div className={styles.periods} role="group" aria-label="期間">
          {PERIODS.map((period) => (
            <button
              key={period.days}
              type="button"
              aria-pressed={days === period.days}
              onClick={() => setDays(period.days)}
            >
              {period.label}
            </button>
          ))}
        </div>
        <div className={styles.dates}>
          <button type="button" aria-label="前の期間" onClick={() => setDate(addDays(date, -days))}>
            <ChevronLeftIcon aria-hidden size={20} />
          </button>
          {/* 見た目は文字だけにし、上に透明な日付入力を重ねて、押すとカレンダーが開くようにする */}
          <div className={styles.datePicker}>
            <CalendarIcon aria-hidden size={16} />
            <span aria-hidden>{periodLabel(date, days, today)}</span>
            <input
              type="date"
              aria-label={days === 1 ? "日付" : "期間の最終日"}
              value={date}
              max={today}
              onClick={(event) => {
                try {
                  event.currentTarget.showPicker();
                } catch {
                  // 対応していないブラウザでは、標準の動作に任せる
                }
              }}
              onChange={(event) => {
                const next = event.target.value;
                if (isDateString(next) && next <= today) setDate(next);
              }}
            />
          </div>
          <button
            type="button"
            aria-label="次の期間"
            disabled={date >= today}
            onClick={() => {
              const next = addDays(date, days);
              setDate(next > today ? today : next);
            }}
          >
            <ChevronRightIcon aria-hidden size={20} />
          </button>
        </div>
      </div>

      {error && <p role="alert" className={styles.error}>{error}</p>}
      {!data && !error && <p role="status" className={styles.muted}>読み込んでいます…</p>}
      {/* 読み込み中は前の表示を薄く残す。失敗したときは、別の期間の数字を見せない */}
      {data && !(error && isStale) && (
        <div className={isStale ? styles.stale : undefined} aria-busy={isStale}>
          <Dashboard data={data} />
        </div>
      )}
    </>
  );
}

function Dashboard({ data }: { data: UsageStatsResponse }) {
  const period =
    data.days === 1
      ? shortDate(data.date)
      : `${shortDate(addDays(data.date, 1 - data.days))}〜${shortDate(data.date)}`;
  return (
    <>
      <dl className={styles.tiles}>
        <Tile label="利用人数" value={`${data.users}人`} />
        <Tile label="利用回数" value={`${data.count}回`} />
        <Tile label="合計使用時間" value={formatDuration(data.seconds)} />
        <Tile label="いま使用中" value={`${data.activeNow} / ${data.machines.length}台`} />
      </dl>
      {data.forgotten > 0 && (
        <p className={styles.note}>
          {FORGOTTEN_HOURS}時間以上の利用{data.forgotten}件は、終了の押し忘れとみなして使用時間に含めていません。
        </p>
      )}

      <section className={styles.card}>
        <h2>器具ごとの使用時間</h2>
        <p className={styles.muted}>{period}・長い順</p>
        <MachineBars machines={data.machines} />
        <details>
          <summary>回数・人数・平均時間を見る</summary>
          <MachineTable machines={data.machines} />
        </details>
      </section>

      <section className={styles.card}>
        <h2>{data.days === 1 ? "時間帯ごとの利用人数" : "日ごとの利用人数"}</h2>
        <p className={styles.muted}>{period}・同じ人は1人と数えます</p>
        <UserColumns buckets={data.buckets} days={data.days} />
        <details>
          <summary>数値を表で見る</summary>
          <table className={styles.table}>
            <thead>
              <tr><th scope="col">{data.days === 1 ? "時間帯" : "日付"}</th><th scope="col">人数</th></tr>
            </thead>
            <tbody>
              {data.buckets.map(({ key, users }) => (
                <tr key={key}><th scope="row">{bucketLabel(key, data.days)}</th><td>{users}人</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>
    </>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.tile}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function MachineBars({ machines }: { machines: MachineStats[] }) {
  const max = Math.max(1, ...machines.map(({ seconds }) => seconds));
  if (machines.length === 0) return <p className={styles.muted}>器具が登録されていません。</p>;
  return (
    <ul className={styles.bars}>
      {machines.map((machine) => (
        <li
          key={machine.id}
          title={`${machine.name}: ${formatDuration(machine.seconds)}・${machine.count}回・${machine.users}人`}
        >
          <span className={styles.barName}>{machine.name}</span>
          <span className={styles.barValue}>{formatDuration(machine.seconds)}</span>
          <span className={styles.barTrack} aria-hidden>
            {machine.seconds > 0 && (
              <span className={styles.bar} style={{ width: `${(machine.seconds / max) * 100}%` }} />
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

function MachineTable({ machines }: { machines: MachineStats[] }) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">器具</th>
            <th scope="col">回数</th>
            <th scope="col">人数</th>
            <th scope="col">合計</th>
            <th scope="col">平均</th>
          </tr>
        </thead>
        <tbody>
          {machines.map((machine) => (
            <tr key={machine.id}>
              <th scope="row">{machine.name}</th>
              <td>{machine.count}回</td>
              <td>{machine.users}人</td>
              <td>{formatDuration(machine.seconds)}</td>
              <td>{machine.averageSeconds === null ? "—" : formatDuration(machine.averageSeconds)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function UserColumns({ buckets, days }: { buckets: UserBucket[]; days: PeriodDays }) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const max = Math.max(...buckets.map(({ users }) => users));
  if (max === 0) return <p className={styles.empty}>この期間の利用はありません。</p>;

  // 何も選んでいないときは、最も多いところを読み上げ欄に出す
  const peak = buckets.find(({ users }) => users === max);
  const active = buckets.find(({ key }) => key === activeKey);
  const shown = active ?? peak;
  const labelEvery = days === 1 ? 6 : days === 7 ? 1 : 7;

  return (
    <>
      <p className={styles.readout}>
        {!active && "最多 "}
        {shown && <>{bucketLabel(shown.key, days)} <strong>{shown.users}人</strong></>}
      </p>
      <div className={styles.columns} data-dense={days === 30} onPointerLeave={() => setActiveKey(null)}>
        {buckets.map(({ key, users }, index) => (
          <button
            key={key}
            type="button"
            className={styles.column}
            data-active={key === activeKey}
            aria-label={`${bucketLabel(key, days)} ${users}人`}
            onPointerEnter={() => setActiveKey(key)}
            onFocus={() => setActiveKey(key)}
            onBlur={() => setActiveKey(null)}
            onClick={() => setActiveKey(key)}
          >
            <span className={styles.columnPlot}>
              {users > 0 && <span className={styles.columnBar} style={{ height: `${(users / max) * 100}%` }} />}
            </span>
            <span className={styles.columnLabel}>
              {index % labelEvery === 0 && (days === 1 ? `${key}時` : shortDate(key))}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
