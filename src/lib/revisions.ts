import { z } from "zod";
import history from "../data/revisions.json" with { type: "json" };

const day = z.string().date();
const schema = z
  .object({
    prepared: day,
    published: day.nullable(),
    modified: day.nullable(),
    change: z.string().min(1).nullable(),
  })
  .refine(
    (r) =>
      Boolean(r.modified) === Boolean(r.change) &&
      (!r.modified || r.modified >= r.prepared) &&
      (!r.published || r.published >= r.prepared),
  );
export function revisionFor(url: string) {
  const r = history[url as keyof typeof history];
  if (!r) throw Error("缺少页面整理记录 " + url);
  return schema.parse(r);
}
