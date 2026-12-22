import type { NextRequest } from "next/server";

import { adminContext, adminError } from "@/lib/supabase/admin";
import {
  buildUsageStats,
  isDateString,
  parsePeriodDays,
  periodRange,
  type UsageRow,
  type UsageStatsResponse,
} from "@/lib/usage-stats";

export const dynamic = "force-dynamic";

// Supabase が1回に返す行数の上限（既定値）
const PAGE_SIZE = 1000;

type SupabaseClient = NonNullable<Awaited<ReturnType<typeof adminContext>>["supabase"]>;

// 上限を超えた分が黙って欠けないよう、最後まで分けて取得する
async function fetchUsages(supabase: SupabaseClient, start: number, end: number) {
  const usages: UsageRow[] = [];
  let lastId = 0;
  while (true) {
    const { data, error } = await supabase
      .from("usages")
      .select("id, machine_id, user_id, started_at, ended_at")
      .gte("started_at", new Date(start).toISOString())
      .lt("started_at", new Date(end).toISOString())
      .gt("id", lastId)
      .order("id", { ascending: true })
      .limit(PAGE_SIZE)
      .overrideTypes<UsageRow[]>();
    if (error) return { usages: null, error };
    usages.push(...data);
    if (data.length < PAGE_SIZE) return { usages, error: null };
    lastId = data[data.length - 1].id;
  }
}

// 利用状況の集計（?date=YYYY-MM-DD&days=1|7|30。date は期間の最終日、日本時間）
export async function GET(request: NextRequest) {
  const context = await adminContext();
  if (context.response) return context.response;
  const { supabase } = context;

  const date = request.nextUrl.searchParams.get("date");
  const days = parsePeriodDays(request.nextUrl.searchParams.get("days"));
  if (!isDateString(date) || days === null) return adminError("日付または期間が不正です。", 400);

  const { start, end } = periodRange(date, days);
  const [machines, period, active] = await Promise.all([
    supabase
      .from("machines")
      .select("id, name")
      .order("id", { ascending: true })
      .overrideTypes<{ id: number; name: string }[]>(),
    fetchUsages(supabase, start, end),
    supabase.from("usages").select("id", { count: "exact", head: true }).is("ended_at", null),
  ]);
  const error = machines.error ?? period.error ?? active.error;
  if (error || !machines.data || !period.usages) {
    console.error("[/api/admin/usage] 利用状況の取得に失敗しました:", error);
    return adminError("利用状況を取得できませんでした。", 500);
  }

  const body: UsageStatsResponse = {
    ...buildUsageStats(machines.data, period.usages, date, days, Date.now()),
    date,
    days,
    activeNow: active.count ?? 0,
  };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
