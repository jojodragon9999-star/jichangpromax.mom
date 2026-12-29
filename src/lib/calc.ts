import { currentPlan, purchaseCondition } from "./conditions";
import history from "../data/snapshots.json";
import info from "../data/commercial.json";
export const snapshot = history.at(-1)!;
export const plans = snapshot.plans.map((p) => ({
  ...currentPlan(snapshot.id, p),
  brandId: snapshot.brandId,
  currency: "CNY",
  gb: p.amount * (p.unit === "TB" ? 1000 : 1),
  brand: info.brand.name,
  devices: info.brand.devices,
  status: "品牌资料",
}));
export type Plan = (typeof plans)[number];
export const cycle = (p: Plan) =>
  p.cycle === "year" ? "年" : p.cycle === "month" ? "月" : "次";
export const reset = (p: Plan) =>
  ({
    none:
      p.brandId === "kexinyun"
        ? "资料称永久有效，不刷新"
        : "总量包，有效期待核",
    unknown: "月额度，重置日待核",
    calendar: "自然月刷新",
    "30d": "每 30 天刷新",
  })[p.reset];
export const quota = (p: Plan) =>
  p.amount + " " + p.unit + (cycle(p) === "次" ? " 总量" : " / 月");
export const money = (v: number | null) =>
  v === null ? "—" : "¥" + Number(v.toFixed(2));
export const monthly = (p: Plan) =>
  cycle(p) === "次" ? null : p.price / (cycle(p) === "年" ? 12 : 1);
export const perGB = (p: Plan) => (monthly(p) ?? p.price) / p.gb;
export function usage(price: number, cap: number, used: number) {
  if (
    ![price, cap, used].every(
      (n) => Number.isFinite(n) && n >= 0 && n <= 1e12,
    ) ||
    !cap ||
    used > cap
  )
    throw Error("用量须在 0 和额度之间");
  return {
    ratio: used / cap,
    idle: cap - used,
    unit: used ? price / used : null,
    waste: price * (1 - used / cap),
  };
}
export function estimate(
  p: Plan,
  d: number,
  m: number,
  b: number,
  x = 1,
  annual = true,
  once = true,
  repeat = false,
  canStack: boolean | null = info.brand.stacking,
  firstLimit = 0,
) {
  if (
    ![d, m, b, x].every((n) => Number.isFinite(n) && n > 0 && n <= 100000) ||
    m > 120 ||
    !Number.isInteger(m) ||
    x > 100
  )
    throw Error("请检查流量、预算、倍率与使用月数（1 至 120 个月）");
  const one = cycle(p) === "次",
    year = cycle(p) === "年",
    need = +(d * m * x).toFixed(6);
  const count = one
    ? repeat && canStack === true
      ? Math.ceil(need / p.gb)
      : 1
    : year
      ? Math.ceil(m / 12)
      : m;
  const reasons: string[] = [];
  if (!Number.isFinite(firstLimit) || firstLimit < 0)
    throw Error("首付限制无效");
  if (firstLimit && p.price > firstLimit)
    reasons.push("首笔超过上限 " + money(p.price - firstLimit));
  if (year && !annual) reasons.push("不接受年付");
  if (one && !once) reasons.push("不接受一次性包");
  const slots = one ? count : m,
    available = slots * p.gb,
    short = +(need - available).toFixed(6);
  const incomplete = one && short > 0 && repeat && canStack === null;
  if (incomplete) reasons.push("复购与叠加未核实，无法完整估算");
  else if (short > 0)
    reasons.push("额度不足，差 " + Number(short.toFixed(5)) + " GB");
  const paid = p.price * count,
    delta = b * m - paid;
  if (!incomplete && !purchaseCondition(p.id) && delta < -0.000001)
    reasons.push("超出期间预算 " + money(-delta));
  const pending = purchaseCondition(p.id);
  const unknownTotal = incomplete || pending !== null;
  const ok = !reasons.length && !pending;
  if (pending) reasons.push("下单前请确认" + pending + "。暂不估算整期支出。");
  return {
    p,
    ok,
    pending,
    first: p.price,
    paid: unknownTotal ? null : paid,
    average: unknownTotal ? null : paid / m,
    need,
    available,
    idle: unknownTotal ? null : Math.max(0, -short),
    delta: unknownTotal ? null : delta,
    extra: year ? 12 * count - m : 0,
    unit: ok ? paid / (m * d) : null,
    reason:
      reasons.join("，") ||
      (one
        ? "单包总量可覆盖，须确认有效期"
        : year
          ? "月额度覆盖需求，需整年预付。" + reset(p)
          : "月额度覆盖需求。" + reset(p)),
  };
}
export function filterPlans(
  set: Plan[],
  period: string,
  gb: number,
  limit: number,
  sort: string,
) {
  const value = (p: Plan) =>
    ({
      price: p.price,
      cost: perGB(p),
      gb: p.gb,
      month: monthly(p) ?? Infinity,
    })[sort] ?? p.price;
  return set
    .filter(
      (p) =>
        (!period || p.cycle === period) &&
        (!gb || (p.cycle !== "one_time" && p.gb >= gb)) &&
        (!limit || (monthly(p) ?? Infinity) <= limit),
    )
    .sort((a, b) => value(a) - value(b));
}
// Only model known refresh rules. Dates are labels in the service's own time zone.
export function nextReset(rule: string, day: string) {
  if (!day || !["30d", "calendar"].includes(rule)) return null;
  const utc = new Date(day + "T00:00:00Z");
  if (!Number.isFinite(utc.getTime()) || utc.toISOString().slice(0, 10) !== day)
    throw Error("请使用有效的日期");
  if (rule === "calendar") utc.setUTCMonth(utc.getUTCMonth() + 1, 1);
  else utc.setUTCDate(utc.getUTCDate() + 30);
  return utc.toISOString().slice(0, 10);
}
