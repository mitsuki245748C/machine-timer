import { describe, expect, it } from "vitest";
import { parseSets } from "@/lib/workouts";

// 記録の保存 API に届いたセットの入力チェック。おかしな記録を DB に残さないためのもの
describe("記録するセットの入力チェック（parseSets）", () => {
  it("入力された重量と回数を数値にして保存する", () => {
    expect(
      parseSets([
        { weight: "60", reps: "10" },
        { weight: "62.5", reps: "8" },
      ]),
    ).toEqual([
      { weight_kg: 60, reps: 10 },
      { weight_kg: 62.5, reps: 8 },
    ]);
  });

  it("自重の種目のために重量0kgは受け付ける", () => {
    expect(parseSets([{ weight: "0", reps: "15" }])).toEqual([{ weight_kg: 0, reps: 15 }]);
  });

  it("空欄を0として保存しない", () => {
    expect(parseSets([{ weight: "", reps: "10" }])).toBeNull();
    expect(parseSets([{ weight: "60", reps: "" }])).toBeNull();
  });

  it("セットが1つもなければ保存しない", () => {
    expect(parseSets([])).toBeNull();
  });

  it.each([
    ["重量がマイナス", { weight: "-5", reps: "10" }],
    ["回数が0", { weight: "60", reps: "0" }],
    ["回数が小数", { weight: "60", reps: "2.5" }],
    ["数値でない文字", { weight: "abc", reps: "10" }],
  ])("%s なら、ほかのセットが正しくても全体を保存しない", (_, set) => {
    expect(parseSets([{ weight: "60", reps: "10" }, set])).toBeNull();
  });

  it("想定外の形（配列でない・セットが null）なら保存しない", () => {
    expect(parseSets({ weight: "60", reps: "10" })).toBeNull();
    expect(parseSets([null])).toBeNull();
  });
});
