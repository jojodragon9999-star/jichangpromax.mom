import results from "../data/tests.json" with { type: "json" };
import { z } from "zod";
import snapshots from "../data/snapshots.json" with { type: "json" };
import commercial from "../data/commercial.json" with { type: "json" };
const day = z.string().date(),
  text = z.string().min(1);
const unique = (a: { id: string }[]) =>
  new Set(a.map((x) => x.id)).size === a.length;
export const planSchema = z
  .object({
    id: text,
    name: text,
    price: z.number().positive().finite(),
    cycle: z.enum(["year", "month", "one_time"]),
    amount: z.number().positive().finite(),
    unit: z.enum(["TB", "GB"]),
    reset: z.enum(["30d", "calendar", "unknown", "none"]),
  })
  .refine((p) => (p.reset === "none") === (p.cycle === "one_time"));
export const factSchema = z.object({
  id: text,
  entityId: text,
  field: text,
  value: z.union([text, z.number()]),
  unit: text.nullable(),
  sourceType: z.enum([
    "brand_supplied",
    "user_supplied",
    "official_source",
    "independent_test",
    "calculated",
    "third_party",
    "unverified",
  ]),
  sourceReference: text,
  sourceDate: day.nullable(),
  verifiedAt: day.nullable(),
  verificationStatus: z.enum([
    "verified",
    "brand_claim",
    "calculated",
    "pending",
    "conflicting",
    "expired",
  ]),
  scope: text,
  confidence: text,
  notes: text,
  updatedAt: day,
});
export const archive = z
  .array(
    z.object({
      id: text,
      brandId: text,
      recordedAt: day,
      sourceDate: day.nullable(),
      sourceReference: text,
      plans: z.array(planSchema).min(1).refine(unique),
    }),
  )
  .min(1)
  .refine(unique)
  .refine((a) => a.every((x, i) => !i || x.recordedAt >= a[i - 1].recordedAt));
export function validate() {
  const latest = archive.parse(snapshots).at(-1)!;
  // 文章和研究中的具名引用依赖这六项，请在修改目录时同步复核映射。
  const referenceOrder = [
    "annual-60",
    "basic-150",
    "standard-300",
    "pro-600",
    "ultimate-1500",
    "lifetime-50",
  ];
  if (referenceOrder.some((id, i) => latest.plans[i]?.id !== id))
    throw Error("套餐目录与编辑引用顺序不一致，请核实引用映射");

  z.array(testResult).parse(results);
  z.array(z.object({ id: text, name: text }))
    .refine(unique)
    .parse([commercial.brand]);
  z.string()
    .url()
    .regex(/^https:\/\/work\.kosingaff\.com\/#\/\?code=[A-Za-z0-9]+$/)
    .parse(commercial.affiliate.url);
  if (snapshots.some((x) => x.brandId !== commercial.brand.id))
    throw Error("缺失品牌");
}
export const testResult = z.object({
  date: day,
  region: text,
  isp: text,
  device: text,
  planId: text,
  clientVersion: text,
  node: text,
  method: text,
  samples: z.number().int().positive(),
  latencyMs: z.number().nonnegative(),
  jitterMs: z.number().nonnegative(),
  lossPercent: z.number().min(0).max(100),
  throughputMbps: z.number().nonnegative(),
  outliers: text,
  authorization: text,
});
