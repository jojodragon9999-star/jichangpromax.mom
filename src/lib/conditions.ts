// Indexed by stable offer IDs. Availability cannot be inferred from a price.
export const restricted: Record<string, string> = {
  "weitu-2": "年付名额和续订资格",
  "weitu-3": "节假日开放日期和后续月份能否原价续订",
  "sujie-1": "试用资格、可购买次数及次月价格",
  "sujie-2": "限时年付的开放日期和续订价",
  "guangnian-2": "年付活动的截止日期和续订价",
  "bianyuan-1": "体验包的购买窗口和重复购买条件",
  "bianyuan-7": "限时年包的开放日期和续订价",
  "jilian-1": "年付体验资格及后续续订条件",
  "jilian-6": "剩余名额、限购次数及叠加条件",
};
export function purchaseCondition(id: string) {
  return Object.hasOwn(restricted, id) ? restricted[id] : null;
}
export const resetUpdate = {
  batch: "KX-01",
  source: "品牌清单 V2.2 · 可信云 · 三、套餐详细介绍",
  recordedAt: "2026-12-29",
  ids: ["basic-150", "standard-300", "pro-600", "ultimate-1500"],
  value: "30d" as const,
};
export function currentPlan<T extends { id: string; reset: string }>(
  batch: string,
  plan: T,
) {
  return batch === resetUpdate.batch &&
    resetUpdate.ids.includes(plan.id) &&
    plan.reset === "unknown"
    ? { ...plan, reset: resetUpdate.value, resetSource: resetUpdate.source }
    : { ...plan, resetSource: null };
}
