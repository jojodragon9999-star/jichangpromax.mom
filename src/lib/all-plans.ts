import { plans, type Plan } from "./calc";
import comparison from "../data/comparison.json";
import catalog from "../data/catalog.json";

const TOP_FIVE = ["kexinyun", "muguang", "weifeng", "feimao", "dalaoyun"];
const rawBrands = comparison.brands.filter(
  (b) =>
    b.id === "kexinyun" || comparison.plans.some((p) => p.brandId === b.id),
);
export const comparisonBrands = [
  ...TOP_FIVE.map((id) => rawBrands.find((b) => b.id === id)!).filter(Boolean),
  ...rawBrands.filter((b) => !TOP_FIVE.includes(b.id)),
];
export const brandRank = new Map(
  comparisonBrands.map((b, i) => [b.id, i]),
);
export const brandCatalogMap = new Map(catalog.map((b) => [b.id, b]));

const rawPlans: Plan[] = [
  ...plans,
  ...comparison.plans.map((p) => {
    const b = comparisonBrands.find((b) => b.id === p.brandId)!;
    return {
      ...p,
      resetSource: null,
      brand: b.name,
      devices: b.devices,
      currency: "CNY",
      gb: p.amount * (p.unit === "TB" ? 1000 : 1),
      status: "清单 V2.2",
    };
  }),
];

export const allPlans: Plan[] = rawPlans.sort(
  (a, b) => (brandRank.get(a.brandId) ?? 99) - (brandRank.get(b.brandId) ?? 99),
);

export const catalogNote =
  "清单 V2.2 · " +
  comparisonBrands.length +
  " 家可计算品牌，" +
  allPlans.length +
  " 条标价，不含优惠。1 TB 按 1000 GB 计算。未验证结账页、续费和复购条件。";
