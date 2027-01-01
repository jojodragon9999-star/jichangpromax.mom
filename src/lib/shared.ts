import {
  plans,
  cycle,
  quota,
  monthly,
  perGB,
  money,
  reset,
  snapshot,
  type Plan,
} from "./calc";
import clients from "../data/clients.json";
export const date = "2026-12-29",
  site = "https://jichangpromax.mom",
  brand = "机场promax";
export const systems = ["Windows", "macOS", "Android", "iOS", "Linux"];
export const tools = [
  ["budget", "我的用量单", "按流量和预算筛选套餐，查看首笔付款与期间总支出。"],
  ["traffic", "流量估算器", "从每天的视频、网页和办公用量估算整月需求。"],
  ["cost-per-gb", "每 GB 成本", "把周期价格换成用满额度时的单价。"],
  ["idle", "闲置流量成本", "看有多少额度没用上，实际每 GB 花了多少。"],
  [
    "annual-vs-monthly",
    "年付与月付比较",
    "按月列出现金支出，找出跨年续订的付款台阶。",
  ],
  ["pay-as-you-go", "不限时包能用多久", "用余量和每月实际扣量估算可用月数。"],
  [
    "client-selector",
    "客户端选择助手",
    "按系统、维护记录和配置类型查找候选软件。",
  ],
  ["compare", "套餐对比台", "选择两到四份套餐，分享差异表。"],
];
export const toolUrl = (id: string) =>
  id === "compare" ? "/compare/" : "/tools/" + id + "/";
export const nav = [
  [
    "机场推荐",
    "airport-recommendation",
    "rankings",
    "value",
    "budget",
    "brands",
    "brands/kexinyun",
  ],
  [
    "套餐对比",
    "compare",
    "plans",
    "pricing",
    "pay-as-you-go",
    "tools",
    "tools/annual-vs-monthly",
  ],
  ["客户端", "clients", ...clients.map((c) => "clients/" + c.id)],
  [
    "新手指南",
    "beginners",
    "traffic",
    "dedicated-lines",
    "knowledge",
    "guides",
    "faq",
  ],
  [
    "研究中心",
    "research",
    "methodology",
    "research/unit",
    "research/annual",
    "research/sixty",
    "research/duration",
  ],
];
export const esc = (s: unknown) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const link = (url: string, name: string) =>
  `<a href="${url}">${name}</a>`;
export const options = (values: string[], labels = values) =>
  values.map((v, i) => `<option value="${v}">${labels[i]}</option>`).join("");
export const select = (
  title: string,
  name: string,
  values: string[],
  labels = values,
) =>
  `<label>${title}<select name="${name}">${options(values, labels)}</select></label>`;
export const number = (
  title: string,
  name: string,
  v: number,
  min = 0,
  max = 100000,
  step = 0.01,
  unit = "",
  list: number[] = [],
) =>
  `<label>${title}<span class="in"><input name="${name}" type="number" value="${v}" min="${min}" max="${max}" required step="${step}" ${list.length ? 'list="list-' + name + '"' : ""}>${unit}${list.length ? '<datalist id="list-' + name + '">' + options(list.map(String)) + "</datalist>" : ""}</span></label>`;
export const check = (text: string, name: string, on = false) =>
  `<label class="check"><input type="checkbox" name="${name}" ${on ? "checked" : ""}>${text}</label>`;
export const table = (cols: string[], rows: any[][], caption = "") =>
  `<div class="scroll" tabindex="0" role="region" aria-label="${caption || cols[0] + "数据表"}"><table>${caption ? "<caption>" + caption + "</caption>" : ""}<thead><tr>${cols.map((x) => '<th scope="col">' + x + "</th>").join("")}</tr></thead><tbody>${rows.map((row) => "<tr>" + row.map((x, i) => (i ? "<td>" + x + "</td>" : '<th scope="row">' + x + "</th>")).join("") + "</tr>").join("")}</tbody></table></div>`;
export const plink = (p: Plan) =>
  link(
    p.brandId === "kexinyun"
      ? "/plans/" + p.id + "/"
      : "/brands/" + p.brandId + "/",
    esc(p.name),
  );
export const planTable = (set = plans) =>
  set.length
    ? table(
        [
          "品牌",
          "套餐",
          "实际付款",
          "折合每月",
          "额度",
          "元 / GB",
          "重置条件",
          "设备",
        ],
        set.map((p) => [
          link("/brands/" + p.brandId + "/", esc(p.brand)),
          plink(p),
          money(p.price) + " / " + cycle(p),
          money(monthly(p)),
          quota(p),
          perGB(p).toFixed(3),
          reset(p),
          p.devices,
        ]),
        "套餐标价 · 人民币",
      )
    : "<p>没有符合条件的样本。请放宽筛选条件。</p>";
export const bars = (
  title: string,
  rows: [string, number][],
  unit: string,
  conclusion: string,
  source = "可信云套餐资料 " + snapshot.id,
) =>
  `<figure><figcaption>${title}</figcaption>${rows.map(([name, n]) => `<div class="bar"><span>${name}</span><i style="width:${(n / Math.max(0.00001, ...rows.map((r) => r[1]))) * 100}%"></i><b>${+n.toFixed(3)} ${unit}</b></div>`).join("") || "暂无样本"}<p>${conclusion}</p><small>条长表示${unit}数值 · ${source} · 整理于 ${date}</small><details><summary>查看图表数据</summary>${table(
    ["项目", unit],
    rows.map(([n, v]) => [n, +v.toFixed(4)]),
  )}</details></figure>`;
export const priceTag = (p: Plan) => money(p.price) + " / " + cycle(p);
export const note =
  "资料版 " +
  snapshot.id +
  " · 1 TB 按 1,000 GB 估算。价格来自品牌资料，未验证结账页。";
export const faq = [
  [
    "机场一个月多少钱？",
    "本期样本中，可信云基础版月付 " +
      money(plans[1].price) +
      "。年费小礼包首付 " +
      money(plans[0].price) +
      "，按十二个月折合 " +
      money(monthly(plans[0])) +
      " / 月。两份套餐的额度和付款门槛不同。",
  ],
  [
    "机场年付是否划算？",
    "看会用多久。年费除以真正打算使用的月份，才得到使用期月均支出。中途停用能否退款要另查条款。",
  ],
  [
    "60GB 一个月够用吗？",
    "以 30 天计算，平均每天能扣 2 GB。把视频、文件和后台同步的用量乘以对应倍率，再看高峰周期是否越线。",
  ],
  [
    "不限时套餐是什么意思？",
    "通常按总量扣减，用完就没有剩余额度。还要检查账户有效期、长期不登录的处理和服务停止条款。",
  ],
  [
    "什么是流量倍率？",
    "它是账单扣量与实际计量流量之间的系数。传输 3 GB，按两倍计费会消耗 6 GB 额度。",
  ],
  [
    "机场和客户端有什么区别？",
    "机场提供网络订阅和额度，客户端读取配置并管理连接。购买软件和购买网络服务可能产生两笔费用。",
  ],
  [
    "如何选择适合自己的套餐？",
    "先确认设备兼容和高峰用量，再按可承受的首付款筛选。把仍不明确的重置日、退款和复购规则写下来，付款前逐项确认。",
  ],
];
export const folds = (rows: string[][]) =>
  rows
    .map(
      ([q, a]) =>
        `<details class="faq"><summary>${q}</summary><p>${a}</p></details>`,
    )
    .join("");
