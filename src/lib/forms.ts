import {
  allPlans,
  comparisonBrands,
  catalogNote,
  brandCatalogMap,
  brandRank,
} from "./all-plans";
import { plans, type Plan } from "./calc";
import { planTable, number, select, check, systems, priceTag, esc } from "./shared";
export function brandGroupedTables(set: Plan[]) {
  if (!set.length) return "<p>没有符合条件的样本。请放宽筛选条件。</p>";
  const groups = new Map<string, Plan[]>();
  for (const p of set) {
    const arr = groups.get(p.brandId) || [];
    arr.push(p);
    groups.set(p.brandId, arr);
  }
  const ordered = [...groups.entries()].sort(
    (a, b) => (brandRank.get(a[0]) ?? 99) - (brandRank.get(b[0]) ?? 99),
  );
  return ordered
    .map(([brandId, items], idx) => {
      const b = brandCatalogMap.get(brandId);
      const num = String(idx + 1).padStart(2, "0");
      const line = b?.fields?.["线路类型"] || "";
      const ip = b?.fields?.["IP 类型"] || "";
      const regions = b?.regions || "";
      const coupon = b?.coupons?.[0]?.code || "";
      const url = b?.url || "";
      const brandName = b?.name || items[0].brand;
      return `<section class="brand-db-group${brandId === "kexinyun" ? " is-top" : ""}">
  <div class="brand-db-head">
    <div class="brand-db-title">
      <span class="brand-db-num">${num}</span>
      <h3><a href="/brands/${brandId}/">${esc(brandName)}</a></h3>
      <span class="brand-db-count">${items.length} 档套餐</span>
      ${line ? `<span class="brand-db-tag">${esc(line)}</span>` : ""}
      ${coupon ? `<span class="brand-db-code">优惠码 <code>${esc(coupon)}</code></span>` : ""}
    </div>
    <div class="brand-db-links">
      <a href="/brands/${brandId}/">品牌档案 →</a>
      ${url ? `<a class="pill" href="${esc(url)}" target="_blank" rel="nofollow sponsored noopener">注册 ↗</a>` : ""}
    </div>
  </div>
  ${regions || ip ? `<p class="brand-db-meta">${regions ? `<span><strong>节点地区：</strong>${esc(regions)}</span>` : ""}${ip && !ip.includes("未明确") ? `<span><strong>IP / 解锁：</strong>${esc(ip)}</span>` : ""}</p>` : ""}
  ${planTable(items)}
</section>`;
    })
    .join("");
}
const brandSelect = (all = false) =>
  select(
    "品牌",
    "brand",
    [...(all ? [""] : []), ...comparisonBrands.map((b) => b.id)],
    [...(all ? ["全部品牌"] : []), ...comparisonBrands.map((b) => b.name)],
  );
const calcIcon =
  '<svg aria-hidden="true" width="36" height="40" viewBox="0 0 36 40" stroke="currentColor" stroke-width="2.6" fill="none" transform="rotate(-9)"><rect x="5" y="2" width="26" height="36" rx="4" fill="#fff8ef"/><rect x="10" y="7" width="16" height="7" rx="1" fill="#ff6a99"/><path d="M10 20h3m3 0h3m3 0h3m-15 6h3m3 0h3m3 0h3m-15 6h3m3 0h3m3 0h3"/></svg>';
const safeStart = `<p class="js-required">此工具需要 JavaScript。若未加载，可先<a href="/brands/">查看各品牌套餐与条款</a>。</p><fieldset disabled>`;
export const budget =
  () => `<section class="receipt" id="budget"><div class="stub"><h2>${calcIcon}我的用量单</h2><span>示例输入，可修改</span><div class="code" aria-hidden="true"></div></div>
<form data-tool="budget" method="dialog">${safeStart}<div class="fields">
${number("每月预计流量", "d", 60, 10, 100000, 10, "GB")}
${number("使用时间", "m", 12, 1, 120, 1, "个月")}
${number("最高月均预算", "b", 30, 5, 100000, 5, "元")}
<button class="pink">匹配套餐 <span>↗</span></button></div>
<div class="quick-presets">
<div class="quick-gb" role="group" aria-label="常用每月流量快速选择"><span>常用流量：</span>${[30, 60, 100, 150, 300, 500, 1000, 1500].map((v) => `<button type="button" data-set-field="d" data-set-val="${v}"${v === 60 ? ' class="active"' : ""}>${v} GB</button>`).join("")}</div>
<div class="quick-gb" role="group" aria-label="常用使用时间快速选择"><span>使用时间：</span>${[1, 3, 6, 12, 24].map((v) => `<button type="button" data-set-field="m" data-set-val="${v}"${v === 12 ? ' class="active"' : ""}>${v} 个月</button>`).join("")}</div>
<div class="quick-gb" role="group" aria-label="常用月均预算快速选择"><span>月均预算：</span>${[10, 15, 20, 30, 50, 80, 100, 200].map((v) => `<button type="button" data-set-field="b" data-set-val="${v}"${v === 30 ? ' class="active"' : ""}>${v} 元</button>`).join("")}</div>
</div>
<div class="switches">${brandSelect()}${check("接受年付", "annual", true)}${check("接受一次性流量包", "once", true)}<details><summary>更多条件</summary>${check("允许重复购买", "repeat")}${number("实际流量倍率", "x", 1, 0.1, 100, 0.1)}${number("首笔上限 · 元（0 不限）", "first", 0, 0, 100000, 10)}<label>本期开始日（可选）<input name="start" type="date" min="2000-01-01" max="2099-12-31"></label></details><button class="reset" type="reset">重置</button></div>
<small>按每期用量均匀估算，每 30 天刷新按 30 天一周期计算，和自然月有差异。预算按全期平均。可在更多条件中另设首笔上限。<br>${catalogNote}</small>
</fieldset><div class="out" aria-live="polite"></div></form></section>`;
export const filters = (
  compact = false,
) => `<form data-tool="filters" data-compact="${compact}" method="dialog">${safeStart}<div class="fields">${select("计费周期", "cycle", ["", "month", "year", "one_time"], ["全部周期", "月付", "年付", "一次性"])}${number("月额度下限 · GB", "gb", 0, 0, 100000, 10)}${number("折合月费上限 · 元", "limit", 0, 0, 100000, 5)}${select("排序方式", "sort", ["brand", "price", "month", "gb", "cost"], ["按品牌归拢（34家）", "实际付款从低到高", "折合月费从低到高", "流量额度从低到高", "每 GB 成本从低到高"])}</div>
<div class="switches">${brandSelect(true)}${select("设备", "devices", ["", "multi", "exact"], ["不限条件", "标注多设备", "已核实台数"])}${select("证据", "evidence", ["", "claim", "tested"], ["全部资料", "品牌资料", "独立实测"])}${check("紧凑卡片", "compact")}<button class="reset" type="reset">重置</button></div><small>0 表示不限。默认按 34 家品牌归拢展示（前 5 家固定主推置顶），切换排序可按价格或单价全表对比。<a href="/brands/">查看全部 34 家机场目录 →</a> ${catalogNote}</small></fieldset><div class="out" aria-live="polite">${compact ? planTable(allPlans.slice(0, 6)) : brandGroupedTables(allPlans)}</div></form>`;
const planSelect = select(
  "选择套餐",
  "plan",
  allPlans.map((p) => p.id),
  allPlans.map((p) => p.brand + " · " + p.name + " · " + priceTag(p)),
);
const duration = number("使用月数", "m", 12, 1, 60, 1);
const fields = {
  traffic:
    number("每月使用天数", "days", 30, 1, 31, 1) +
    number("每天视频时长 · 小时", "hours", 1) +
    number("视频平均码率 · Mbps", "rate", 3) +
    number("每天网页 · MB", "web", 200) +
    number("每天办公 · MB", "work", 150) +
    number("每月文件传输 · GB", "files", 5) +
    number("波动范围 · %", "range", 20, 0, 100),
  "cost-per-gb": planSelect,
  idle:
    planSelect +
    check("使用自定义整期付款和额度", "custom") +
    number("自定义付款 · 元", "price", 25, 0.01) +
    number("自定义额度 · GB", "cap", 150, 0.01) +
    number("整笔付款对应期间内的使用量 · GB", "used", 40),
  "annual-vs-monthly":
    duration +
    select(
      "对照月付档",
      "other",
      plans.slice(1, 5).map((p) => p.id),
      plans.slice(1, 5).map((p) => p.name),
    ),
  "pay-as-you-go":
    number("剩余额度 · GB", "amount", plans.at(-1)!.gb, 0.01) +
    number("每月实际扣量 · GB", "d", 5, 0.01),
  "client-selector":
    select("操作系统", "os", systems) +
    select(
      "配置类型",
      "format",
      ["", "Clash YAML", "节点链接", "sing-box JSON"],
      ["暂不确定", "Clash YAML", "节点链接", "sing-box JSON"],
    ) +
    select(
      "用途",
      "kind",
      ["", "图形客户端", "核心"],
      ["全部", "偏好图形界面", "管理核心配置"],
    ) +
    check("仅看有发行或更新记录的项目", "active", true),
  compare:
    brandSelect() +
    '<p class="hint">切换品牌会保留已选项。可取消勾选，再选其他套餐。</p>' +
    allPlans
      .map(
        (p, i) =>
          `<div data-choose="${p.brandId}" ${p.brandId === "kexinyun" ? "" : "hidden"}>${check(p.brand + " · " + p.name + " · " + priceTag(p), "p" + i, i < 2)}</div>`,
      )
      .join(""),
};
export const form = (id: string) =>
  id === "budget"
    ? budget()
    : `<form class="paper" data-tool="${id}" method="dialog">${safeStart}<div class="fields">${fields[id]}</div><div class="switches"><button class="pink">${id === "compare" ? "比较套餐" : id === "client-selector" ? "查找客户端" : "开始计算"} ↗</button><button class="reset" type="reset">重置</button></div><small>预填数据仅作示例，可自行修改。 ${catalogNote}</small></fieldset><div aria-live="polite" class="out"></div></form>`;
