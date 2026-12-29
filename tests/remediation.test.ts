import { test, expect } from "vitest";
import { estimate, plans, snapshot } from "../src/lib/calc";
import { allPlans } from "../src/lib/all-plans";
import { restricted, resetUpdate } from "../src/lib/conditions";
import { buildSearch } from "../src/lib/search";
import { revisionFor } from "../src/lib/revisions";

test.each([1, 12, 13])("待核报价不承诺可续购 %i 个月", (months) => {
  expect(Object.keys(restricted)).toHaveLength(9);
  for (const id of Object.keys(restricted)) {
    const p = allPlans.find((x) => x.id === id)!;
    const r = estimate(p, 40, months, 30, 1, true, true, true);
    expect(r).toMatchObject({
      paid: null,
      average: null,
      ok: false,
      unit: null,
      delta: null,
    });
    expect(r.reason).toContain(restricted[id]);
  }
});
test("重置补录不污染历史", () => {
  for (const id of resetUpdate.ids) {
    expect(plans.find((p) => p.id === id)?.reset).toBe("30d");
    expect(snapshot.plans.find((p) => p.id === id)?.reset).toBe("unknown");
  }
});
test("金额标准化不跨数字边界，容量和品牌别名可检索", () => {
  const lookup = buildSearch(
    ["¥96 / 年 60 GB", "196元", "96.01 元", "960 元", "1.96 元"].map(
      (text, i) => ({
        text,
        desc: "",
        title: "测试",
        url: "/" + i,
        aliases: i ? [] : ["kexinyun", "TRUST CLOUD"],
      }),
    ),
  );
  for (const q of [
    "96元",
    "￥９６",
    "¥ 96",
    "96 元",
    "96.00元",
    "60GB",
    "60 GB",
    "kexinyun",
    "trust cloud",
  ]) {
    expect(lookup(q).map((x) => x.url)).toEqual(["/0"]);
  }
  expect(lookup("196 元").map((x) => x.url)).toEqual(["/1"]);
});
test("缺少记录时不可推测首次发布日期", () => {
  expect(revisionFor("/").published).toBeNull();
  expect(() => revisionFor("/new-missing/")).toThrow();
});
