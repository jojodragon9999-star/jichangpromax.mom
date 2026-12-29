import { plans, type Plan } from "./calc";
import comparison from "../data/comparison.json";
export const comparisonBrands = comparison.brands.filter(
  (b) =>
    b.id === "kexinyun" || comparison.plans.some((p) => p.brandId === b.id),
);
export const allPlans: Plan[] = [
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
export const catalogNote =
  "清单 V2.2 · " +
  comparisonBrands.length +
  " 家可计算品牌，" +
  allPlans.length +
  " 条标价，不含优惠。1 TB 按 1000 GB 计算。未验证结账页、续费和复购条件。";
