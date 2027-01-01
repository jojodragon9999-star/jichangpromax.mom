import { purchaseCondition } from "./conditions";
import { aliases } from "./aliases";
import catalog from "../data/catalog.json";
import { esc, table, link } from "./shared";
import { options } from "./shared";
import info from "../data/commercial.json";
export const brands = catalog;
type Brand = (typeof brands)[number];
const tips: Record<string, string> = {
  firefly:
    "如果已在路由器上使用第三方客户端，先问清能否取得订阅。资料写明需用专属客户端，年付版还排除了优惠码。",
  weifeng:
    "清风按年付款，信风和长风按总量扣减。短期集中传输文件时，先比较当月可用量，再确认专属客户端能否在目标设备运行。",
  wuyou:
    "MINI 的每月额度较小且不参加活动。随心、忘忧两档截图价格不清，付款前请对照结算页上的套餐全名。",
  shanyue:
    "需要多台设备同时在线时，要先确认专属客户端的并发限制。月付档也需逐个核对用券资格。",
  lingmao:
    "Big 有月付、季付和年付选项。比较时先把首笔付款单列，再核对每月额度，季付的整笔报价不能当月费。",
  kuajie:
    "FF Infinity 仍有明确流量上限。需要特定地区时，请先索取可用节点清单，避免只按套餐名下单。",
  feimao:
    "把基础档和年付档放在同一个高峰月里比较。若需要固定出口，还要单独询问定制套餐能否更换地址。",
  weitu:
    "两档年付都有用券限制，三档永久包又有相同名称。核对订单时同时看额度和金额，避免只认标题。",
  u1s1: "套餐名看不出流量差距。先按最忙月份的消耗选档，高流量档的截图名称和年付用券范围都要再确认。",
  guangsu:
    "专线和隧道中转同时出现在资料中。先问常用地区对应哪种线路，再核对退款限制，优惠码未注明折扣。",
  sogo: "周期档和不限时档名称相似。核对付款页有没有按月刷新字样，高阶档的流量识别结果暂不用于计算。",
  xingdaomeng:
    "旗舰档和永久包都有大流量选项，一个看每月额度，一个看整包余额。原始注册链接会跳转，请先核对目标品牌。",
  ermao:
    "先看 ARES 和 AGTH 的单月额度能否覆盖高峰，再考虑年付小包。一次性额度用完前应确认账户保留规则。",
  yifan:
    "极致版流量来自不清晰的截图。另有永久包的文字描述，但缺少对应价格卡，暂时无法计算这两项的单位成本。",
  muguang:
    "年付轻量版的额度有待复核，且年包不能用清单中的码。若计划只用一季，可先对照月付和不限时档的整笔支出。",
  quanqiu:
    "在专属客户端上确认常用设备能否同时登录。清单里的数字优惠码来自截图识别，付款前检查抵扣金额。",
  yinxingren:
    "设备数可能随套餐变化。对比白银纪元与黄金序列时，请把允许同时在线的台数和流量一起写在订单旁。",
  dalaoyun:
    "现有材料只给出了近似起步价，且写明不提供订阅链接。先确认自带客户端能否使用，再索取完整价目表。",
  kuaili:
    "月狸和森狸的付款周期不同。偶尔集中使用时，另算狸王总量包覆盖几次任务，别把整包当作每月额度。",
  liulian:
    "金桔小包要一次预付全年费用。若单月需求接近大流量档的估计上限，请先取得清晰的额度截图。",
  shandianshu:
    "多设备同时在线仍可能共用一个流量池。把手机和电脑在同一周期的消耗相加，再对照各档额度。",
  huanqiuti:
    "若只在出差时使用，先核对永久包总量。最小包截图不清，不能据估读值承诺能完成几次传输。",
  shenxing:
    "部分档位还有季付或其他周期价。先核对周期原价和首单价，再单独测试优惠码，以免把两种优惠重复扣减。",
  yunjiexian:
    "两档月付截图存在裁切。一次性包又有多个同名规格，请用总量区分订单，首单折扣以结算明细为准。",
  yuzhou:
    "旗舰版额度仍待复核。家宽定制只列了一次性报价，签约前应问明后续费用、可用期限和限额。",
  flyv: "企业档给出较高月额度，但没有据此承诺固定地址。若业务依赖独享出口，请核实单独专线的交付条件。",
  tizi: "年度保活方案适合先核对低用量月份。若有整月停用的情况，可以与买断包比较，并确认长期不登录的处理。",
  lingdong:
    "月付、年付和永久包的额度不能直接相加。若想把小流量包作为备用，先问是否会覆盖原有套餐。",
  sujie:
    "单月试用与限时年付是两笔不同的购买选择。先确认试用能否续订，连续使用时应以可续订的价格做预算。",
  guangnian:
    "不限时档和年付档都可能跨月使用，只有后者按周期给额度。另购私人节点前问清是否还要持有基础订阅。",
  langwang:
    "商业档与定制线路包分开列价。若只需要较高流量，先核对商业档额度，再决定是否需要独立线路。",
  bianyuan:
    "标准档与专享等档位使用不同优惠码。长期套餐只列出起价和部分折扣，不能据此推定最终扣款。",
  jilian:
    "资料标注不接受退款。两档不限时包的手动重置要另付费，购买前请确认重置会不会清空剩余流量。",
};
export function register(b: Brand, card = false) {
  if (b.id === info.brand.id && !info.affiliate.active) return "";
  return `<div class="register"><a class="pill" href="${esc(b.url)}" aria-label="前往${b.name}注册，新窗口" target="_blank" rel="nofollow sponsored noopener">前往品牌注册 ↗</a>${card ? "" : "<small>含推广链接，通过链接注册可能为本站带来佣金。</small>"}</div>`;
}
export function ticket(b: Brand, card = false) {
  return `<div class="offer">${b.coupons.map((c: { code: string; rule: string }) => `<div class="voucher"><div><span>优惠码</span> <code>${esc(c.code)}</code><button type="button" class="copy-code" aria-label="复制${b.name}优惠码 ${esc(c.code)}">复制</button></div><small>${esc(c.rule)}</small><span role="status"></span></div>`).join("") || '<div class="no-code">资料未提供优惠码</div>'}${b.coupons.length ? "<small>" + (b.id === "kexinyun" ? info.coupon.note : "资料所列，当前有效性待核实") + "。</small>" : ""}${register(b, card)}</div>`;
}
// Use an actual quote for each payment type before filling empty slots.
function planPreview(b: Brand) {
  const quotes = b.rows
    .filter((r) => !r.reason)
    .sort((a, b) => Number(a.price.slice(1)) - Number(b.price.slice(1)));
  const choice = new Set<(typeof b.rows)[number]>();
  for (const period of ["月付", "年付", "一次性"]) {
    const first = quotes.find((r) => r.period === period);
    if (first) choice.add(first);
  }
  for (const row of quotes) {
    if (choice.size === 3) break;
    choice.add(row);
  }
  // The sole supplied price for 大佬云 is an estimate. Keep its qualifier.
  if (!choice.size && b.rows.length === 1) choice.add(b.rows[0]);
  return `<ul class="sample-plans" aria-label="${esc(b.name)}套餐选例">${[
    ...choice,
  ]
    .map((row) => {
      const once = row.period === "一次性";
      const label = row.title
        .replace(/^Firefly /, "")
        .replace(/（截图英文识别不清）$/, "");
      return `<li data-quote="${esc(row.id)}"><span class="sample-period">${esc(row.period)}</span><span class="sample-title">${esc(label)}${row.reason ? " · " + esc(row.reason) : ""}</span><span class="sample-quota">${once ? "总量 " : ""}${esc(row.quota)}</span><strong>${esc(row.price)}</strong></li>`;
    })
    .join("")}</ul>`;
}
const TOP_FIVE = ["kexinyun", "muguang", "weifeng", "feimao", "dalaoyun"];
export const directory = (compact = false, showHeading = true) => {
  const topList = TOP_FIVE.map((id) => brands.find((b) => b.id === id)!).filter(
    Boolean,
  );
  const list = compact
    ? topList
    : [...topList, ...brands.filter((b) => !TOP_FIVE.includes(b.id))];
  return `${compact ? "" : `<div class="switches brand-pick"><label>搜索品牌或优惠码<input id="brand-query" type="search" autocomplete="off" placeholder="输入品牌名或优惠码"></label><label>优惠信息<select id="kind">${options(["", "yes", "no"], ["全部品牌", "有优惠码", "未提供优惠码"])}</select></label><label>线路标注<select id="routes">${options(["", "IEPL", "IPLC", "BGP", "中转"], ["全部线路", "IEPL", "IPLC", "BGP", "中转"])}</select></label><button class="pill" type="button" id="apply-brands">确认筛选</button><button class="reset" type="button" id="clear-brands">清空筛选</button></div><p id="brand-count" role="status">共 ${list.length} 家 · 排列顺序不代表评分</p>`}
 ${compact || !showHeading ? "" : "<h2>品牌套餐与注册入口</h2>"}
 <p class="list-disclosure">本组含推广入口，注册可能为本站带来佣金。 <a href="/disclosure/">了解商业关系 →</a></p>
 <div class="postcards${compact ? "" : " brand-list"}">${list
   .map((b, idx) => {
     const num = String(idx + 1).padStart(2, "0");
     const isTop = idx < 5;
     return `<article class="postcard${!compact && isTop ? " top-brand" : ""}" data-key="${esc([b.name, b.id, aliases[b.id] || "", ...b.coupons.map((c: { code: string; rule: string }) => c.code)].join(" "))}" data-route="${esc(b.fields.线路类型)}" data-deal="${b.coupons.length ? "yes" : "no"}">
 <div class="row-main">
  <div class="cardtop">${compact ? "" : `<span class="brand-num">${num}</span>`}<h3>${link("/brands/" + b.id + "/", b.name + " ↗")}</h3>${!compact && isTop ? `<span class="top-tag">${idx === 0 ? "首选主推" : "精选推荐"}</span>` : ""}</div>
  <p>${esc(b.fields.线路类型)} · ${b.rows.length} 条报价</p>${planPreview(b)}
 </div>
 <div class="row-side">${ticket(b, true)}<a class="profile-link" href="/brands/${b.id}/">查看${b.name}套餐与条款 →</a></div></article>`;
   })
   .join("")}
 ${compact ? `<a class="all-brands" href="/brands/">全部 ${brands.length} 家品牌 ↗<small>找套餐、注册入口和优惠码</small></a>` : ""}</div>`;
};
export function profileSummary(b: Brand) {
  const named = b.rows.filter((r) => !r.reason && !purchaseCondition(r.id));
  const first = named[0];
  const second = named.find((r) => r.period !== first.period) || named[1];
  if (!first)
    return (
      b.name +
      "的资料仅列起步估价，实际付款待核。资料写明不提供订阅链接，请先确认自带客户端能否使用。"
    );
  const describe = (row: typeof first) => {
    const unit = (
      { 月付: "/月", 年付: "/年", 一次性: "/次" } as Record<string, string>
    )[row.period];
    return (
      row.title +
      "（" +
      row.price +
      unit +
      "，" +
      (row.period === "一次性" ? "总量 " : "") +
      row.quota +
      "）"
    );
  };
  return (
    b.name +
    "的报价包括" +
    describe(first) +
    (second ? "和" + describe(second) : "") +
    "。" +
    tips[b.id].split("。")[0] +
    "。"
  );
}
export function profile(b: Brand) {
  const eligible = b.rows.filter((r) => !r.reason);
  return `<div class="deal-sheet">${ticket(b)}</div>
 <h2>套餐与付款周期</h2><p>${esc(tips[b.id].split("。").slice(1).join("。") || "先看下表各档的计费周期，再按月用量试算。")}</p>
 ${table(
   ["套餐", "原价", "流量", "付费方式", "计算口径"],
   b.rows.map((r) =>
     [r.title, r.price, r.quota, r.period, r.reason || "按标价"].map(esc),
   ),
   b.name + " · 清单报价（人民币）",
 )}
 <p>${eligible.length ? `有 ${eligible.length} 条可按标价试算。${link("/plans/#brand=" + b.id, "筛选本品牌套餐")} · ${link("/tools/budget/#brand=" + b.id, "按用量算预算")}` : "缺少明确的整期价格，暂不参与预算计算。"} 优惠未计入。一次性包列出总量，年付档需要一次付清。</p>
 <details class="faq"><summary>查看套餐细则与报价备注</summary>${b.details.map((s) => "<p>" + esc(s) + "</p>").join("")}</details>
 <h2>线路、设备与使用条件</h2><dl class="brand-data">${Object.entries({
   ...b.fields,
   节点地区: b.regions,
 })
   .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
   .join("")}</dl>
 <h2>付款前核实</h2><p>${esc(b.fields["退款政策"] && !b.fields["退款政策"].includes("未明确") ? "资料中的退款说明为“" + b.fields["退款政策"] + "”。" : "当前资料未明确退款条件。")}请向服务商确认续订价格、同时在线限制、流量重置时间和剩余额度处理方式。特定平台的可用性随节点、时段与平台规则变化。</p>
 <p class="source">资料来源 · 品牌清单 V2.2 中的${b.name}条目。原始截图日期未注明。以上是资料转述，未独立测速、注册或验证结账。${link("/disclosure/", "了解推广关系")}</p>`;
}
