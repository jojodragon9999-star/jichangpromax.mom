import { test, expect } from "vitest";
import {
  plans,
  monthly,
  estimate,
  usage,
  filterPlans,
  perGB,
} from "../src/lib/calc";
import { archive, validate } from "../src/lib/schema";
import history from "../src/data/snapshots.json";
import info from "../src/data/commercial.json";
const [a, b, s, , u, o] = plans;
test("年费和单位", () => {
  expect(a).toMatchObject({ cycle: "year", price: 96, gb: 60, reset: "30d" });
  expect(monthly(a)).toBe(8);
  expect(perGB(a)).toBeCloseTo(96 / 720);
  expect(u.gb).toBe(1500);
});
test.each([
  [1, 96],
  [12, 96],
  [13, 192],
])("%i 月现金支出", (m, c) => {
  expect(estimate(a, 60, m, 100).paid).toBe(c);
  expect(estimate(a, 60, m, 100).average).toBe(c / m);
});
test("月付和一次性不能混同", () => {
  expect([b, s, o].map((p) => [p.cycle, p.price, p.gb])).toEqual([
    ["month", 25, 150],
    ["month", 50, 300],
    ["one_time", 50, 50],
  ]);
  expect(estimate(b, 90, 3, 30).paid).toBe(75);
  expect(monthly(o)).toBeNull();
});
test("不明叠加", () => {
  expect(estimate(o, 51, 1, 100, 1, true, true, true).paid).toBeNull();
  expect(estimate(o, 51, 1, 100, 1, true, true, true, true).paid).toBe(100);
});
test("零使用及非法输入", () => {
  expect(usage(96, 60, 0).unit).toBeNull();
  for (const d of [0, -1, Infinity, NaN, 1e55])
    expect(() => estimate(a, d, 12, 30)).toThrow();
});
test("筛选", () => {
  expect(filterPlans(plans, "month", 150, 30, "price")).toEqual([b]);
  expect(estimate(a, 31, 1, 100, 2).ok).toBe(false);
});
test("结构和重复项", () => {
  validate();
  expect(archive.safeParse([...history, ...history]).success).toBe(false);
});
test("授权链接", () =>
  expect(info.affiliate.url).toBe(
    "https://work.kosingaff.com/#/?code=rjPHiANt",
  ));
test("首付单独设限", () => {
  expect(estimate(a, 60, 12, 30, 1, true, false, false, null, 50).ok).toBe(
    false,
  );
  expect(estimate(b, 60, 12, 30, 1, true, false, false, null, 50).ok).toBe(
    true,
  );
});
test("临界扣量不重复取整", () => {
  expect(estimate(a, 40, 12, 8, 1.5).ok).toBe(true);
  expect(estimate(a, 40.01, 12, 8, 1.5).ok).toBe(false);
  expect(estimate(o, 12.5, 4, 12.5).ok).toBe(true);
});
import { nextReset } from "../src/lib/calc";
test("区分每三十天和自然月", () => {
  expect(nextReset("30d", "2026-01-31")).toBe("2026-03-02");
  expect(nextReset("calendar", "2026-01-31")).toBe("2026-02-01");
  expect(nextReset("unknown", "2026-01-31")).toBeNull();
  expect(nextReset("30d", "2028-01-31")).toBe("2028-03-01");
  expect(() => nextReset("30d", "2026-02-29")).toThrow();
});

import { allPlans, comparisonBrands } from "../src/lib/all-plans";
import brands from "../src/data/catalog.json";
test("V2.2 逐档检查可比范围和计费单位", () => {
  expect(comparisonBrands.length).toBe(33);
  expect(allPlans.length).toBe(213);
  expect(new Set(allPlans.map((p) => p.id)).size).toBe(allPlans.length);
  for (const b of brands) {
    const set = allPlans.filter((p) => p.brandId === b.id);
    expect(set.map((p) => p.id)).toEqual(
      b.rows.filter((r) => !r.reason).map((r) => r.id),
    );
    for (const p of set) {
      const row = b.rows.find((r) => r.id === p.id)!;
      expect(p.price).toBe(Number(row.price.slice(1)));
      expect(p.cycle).toBe(
        (
          { 月付: "month", 年付: "year", 一次性: "one_time" } as Record<
            string,
            string
          >
        )[row.period],
      );
      expect(Number.isFinite(perGB(p))).toBe(true);
      const result = estimate(p, 1, 13, 10000);
      if (/(?<!不)限时|限量|试用|体验|节假日/.test(row.title)) {
        expect(result).toMatchObject({
          ok: false,
          paid: null,
          average: null,
          unit: null,
          delta: null,
        });
        expect(result.pending).toBeTruthy();
        continue;
      }
      expect(result.paid).toBeCloseTo(
        p.price * (p.cycle === "month" ? 13 : p.cycle === "year" ? 2 : 1),
      );
    }
  }
});
test("V2.2 折扣不改变跨品牌排序与预算", () => {
  const result = filterPlans(allPlans, "month", 0, 0, "price");
  expect(result[0].price).toBe(Math.min(...result.map((p) => p.price)));
  expect(allPlans.some((p) => p.brandId === "dalaoyun")).toBe(false);
  expect(allPlans.find((p) => p.name === "森狸年付小套餐")?.reset).toBe("30d");
  expect(allPlans.find((p) => p.name === "Firefly Lite")?.reset).toBe(
    "unknown",
  );
  expect(allPlans.find((p) => p.name === "Firefly Lite")?.price).toBe(25);
  expect(allPlans.find((p) => p.name === "Firefly Nova")?.gb).toBe(1000);
});
