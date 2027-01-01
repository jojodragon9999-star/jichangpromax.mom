import { directory, ticket, brands, profile, profileSummary } from "./catalog";
import { enrich } from "./editorial";
import { plans, monthly, money, quota, reset, perGB, cycle } from "./calc";
import {
  link,
  table,
  planTable,
  priceTag,
  note,
  tools,
  toolUrl,
  folds,
  faq,
  systems,
} from "./shared";
import { home, clientList, gallery, pose, guides } from "./home";
import { filters, form } from "./forms";
import { validate } from "./schema";
import info from "../data/commercial.json";
import history from "../data/snapshots.json";
import clients from "../data/clients.json";
import { studies } from "./research";
validate();
export const pages: any[] = [];
function add(
  slug: string,
  title: string,
  desc: string,
  body: string,
  related: string[] = [],
  type = "WebPage",
  parent = "",
) {
  pages.push({
    slug,
    title,
    desc,
    body,
    related,
    type,
    parent: parent || slug.split("/").slice(0, -1).join("/"),
    url: slug === "404" ? "/404.html" : slug ? "/" + slug + "/" : "/",
  });
}
const links = (rows: string[][]) =>
  rows
    .map(
      ([id, name, desc]) =>
        `<p>${link("/" + id + "/", name + " ↗")}${desc ? "<br>" + desc : ""}</p>`,
    )
    .join("");
const [a, b, s, pro, ultimate, o] = plans;
function resolveValues(raw: string) {
  const values = {
    "a.price": a.price,
    "a.avg": monthly(a),
    "a.gb": a.gb,
    "a.short": a.price / 3,
    "a.twice": a.price * 2,
    "b.price": b.price,
    "b.gb": b.gb,
    "b.3": b.price * 3,
    "b.4": b.price * 4,
    "b.year": b.price * 12,
    "b.nine": b.price * 9,
    "c.price": s.price,
    "c.gb": s.gb,
    "p.price": pro.price,
    "u.price": ultimate.price,
    "o.price": o.price,
    "o.gb": o.gb,
  };
  raw = raw.replace(/{{([a-z0-9.]+)}}/g, (_, k) => {
    if (!(k in values)) throw Error(k);
    return String(values[k]);
  });

  return raw;
}
const essays = import.meta.glob("../essays/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;
function essay(name: string) {
  return resolveValues(essays["../essays/" + name + ".md"] || "")
    .split("\n")
    .filter(Boolean)
    .map((l) =>
      l.startsWith("## ")
        ? "<h2>" + l.slice(3) + "</h2>"
        : l.startsWith("### ")
          ? "<h3>" + l.slice(4) + "</h3>"
          : "<p>" + l + "</p>",
    )
    .join("");
}
add(
  "",
  "机场promax · 粉色流量邮局",
  "机场怎么选？先算一笔账。按用量和预算，挑合适的套餐。",
  home(studies),
);
add(
  "tools",
  "消费计算工具",
  "从估算流量开始，再比较每一笔实际要付的钱。计算在当前浏览器完成。",
  links(tools.map(([id, t, d]) => [toolUrl(id).slice(1, -1), t, d])),
  ["plans", "research"],
);
tools.forEach(([id, t, d]) =>
  add(
    toolUrl(id).slice(1, -1),
    t,
    d,
    form(id),
    id === "client-selector"
      ? ["clients", "guides/choose-client"]
      : ["plans", "pricing", "research/unit", "brands/kexinyun"],
    "WebPage",
    "tools",
  ),
);
add(
  "plans",
  "机场套餐数据库",
  "按实际付款、月额度与单位成本筛选。对照不同品牌的标价。起价、定制、季付与识别存疑的记录请到品牌页查看。",
  filters(),
  ["compare", "tools/budget", "brands/kexinyun"],
);
const planFit: Record<string, { daily: string; who: string; tip: string }> = {
  "annual-60": {
    daily: "按 30 天算平均每天约 2 GB",
    who: "适合轻度日常用户、学生党、AI 工具（ChatGPT/Claude）高频使用者、收发邮件与社媒浏览，或作为主力之外的低成本全年备用。",
    tip: "整年一次付清 ¥96（折合仅 ¥8/月），比连续买 4 个月基础版（¥100）还便宜；如果确定会用满半年以上，这一档性价比最高。",
  },
  "basic-150": {
    daily: "按 30 天算平均每天约 5 GB",
    who: "适合绝大多数个人主力用户：每天刷网页、远程办公、使用 AI 工具，再加每天 1–2 小时高清流媒体（YouTube / Netflix）都很从容。",
    tip: "月付 ¥25 试错门槛低，不确定自己长期用量或想先测本地晚高峰表现时，建议优先从基础版起步。",
  },
  "standard-300": {
    daily: "按 30 天算平均每天约 10 GB",
    who: "适合每天高频追剧（1080p/4K）、手机电脑平板多设备同时在线，或经常同步云盘与代码仓库的主力用户。",
    tip: "月额度翻倍到 300 GB，全节点 ×1 倍率不虚标，月底不易因突发下载或高码率视频超额。",
  },
  "pro-600": {
    daily: "按 30 天算平均每天约 20 GB",
    who: "适合重度流媒体、跨境电商/外贸办公、大文件上传下载以及多终端全天候在线的高频用户。",
    tip: "600 GB/月 空间充裕，购买前可结合优惠码 kexin888 核对结算页实际抵扣金额。",
  },
  "ultimate-1500": {
    daily: "按 30 天算平均每天约 50 GB",
    who: "适合小型团队、工作室、重度大流量素材传输或家庭多设备重度流媒体场景。",
    tip: "折合满用单价低至 ¥0.1333/GB，属于大流量主力档，建议先确认单月实际消耗确实超过 600 GB 再升级。",
  },
  "lifetime-50": {
    daily: "不按月清零，按实际消耗逐次扣减",
    who: "适合平时几乎不用、只在出差/查资料时偶尔用几 GB 的低频用户，或作为主力机场临时故障时的应急备用包。",
    tip: "一次性 ¥50 买断 50 GB（标注永久有效），注意轻量不限时包不参与优惠码活动。",
  },
};
plans.forEach((p) => {
  const fit = planFit[p.id];
  const totalGb = p.gb * (cycle(p) === "年" ? 12 : 1);
  add(
    "plans/" + p.id,
    "可信云 · " + p.name,
    priceTag(p) + "，" + quota(p) + "。" + reset(p) + "。",
    `<div class="deal-sheet">${ticket(brands[0])}</div>
<h2>套餐配置与核心亮点</h2>
${table(
  ["项目", "当前档位说明"],
  [
    ["套餐名称", "可信云 · " + p.name],
    ["标价与周期", priceTag(p) + (p === a ? "（折合 " + money(monthly(p)) + " / 月）" : "")],
    ["流量额度", quota(p) + (fit ? "（" + fit.daily + "）" : "")],
    ["重置规则", reset(p)],
    ["线路与倍率", "全 IEPL 专线 · 全节点 ×1 倍率"],
    ["节点与速度", "60+ 节点（香港×20、台湾×5、日本×10、新加坡×10、美国×10、马来西亚×2）· 单节点峰值最高 2.5Gbps"],
    ["IP 与解锁", "原生 IP · 资料标注支持 Netflix、Disney+、ChatGPT、TikTok"],
    ["设备与客户端", "不限设备，多设备同时在线 · 自研客户端"],
    ["支付与优惠码", p === o ? "支持支付宝、微信、USDT · 本档不参与优惠码活动" : "支持支付宝、微信、USDT · 优惠码 kexin888（以结算页为准）"],
  ],
  "可信云 · " + p.name + " 核心参数",
)}
<h2>这笔钱买到多少额度，适合哪些人？</h2>
<p>按完整使用计算，${money(p.price)} 除以 ${totalGb} GB，每 GB 约 <strong>${perGB(p).toFixed(4)} 元</strong>。${p === a ? "年付一次付清，折合每月 " + money(monthly(p)) + "，首月停用也须承担整年付款。" : p === o ? "总量逐次扣减，不参加活动。尚未确认多包叠加与账户保留条件。" : "如果只用一半额度，实际每 GB 约 " + (perGB(p) * 2).toFixed(4) + " 元。先核对月底剩余额度能否结转。"}</p>
${fit ? `<p><strong>适合人群：</strong>${fit.who}</p><p><strong>选档建议：</strong>${fit.tip}</p>` : ""}
<h2>和可信云其他档位怎么选？</h2>
<p>如果你还在犹豫买哪一档，可以直接对照下表 6 个套餐的付款门槛与单价，或使用 ${link("/tools/budget/#brand=kexinyun", "预算计算器按实际用量试算")}：</p>
${planTable()}
<h2>怎么注册与上手使用</h2>
<ol>
  <li><strong>进入可信云注册入口：</strong>点击页面顶部「前往品牌注册 ↗」按钮，使用常用邮箱注册账号。</li>
  <li><strong>选择「${p.name}」并核对价格：</strong>${p === o ? "在套餐页选择轻量不限时包（¥50 / 50GB），支持支付宝、微信或 USDT 付款。" : "在套餐页选择对应周期档位，结账前可输入优惠码 <code>kexin888</code> 核对实际抵扣金额后再付款。"}</li>
  <li><strong>下载客户端登录即用：</strong>付款后在后台下载对应设备（Windows / macOS / Android / iOS）的客户端，登录即可连接测速。</li>
</ol>
<h2>付款前核对</h2>
<p>${note} 多设备上限与协议待核实，先向客服确认同时在线数、退款门槛和重置时点。</p>
<h2>价格记录</h2>${table(
      ["记录日", "样本", "原始付款"],
      history.flatMap((h) =>
        h.plans
          .filter((x) => x.id === p.id)
          .map((x) => [h.recordedAt, h.id, priceTag(x as any)]),
      ),
    )}`,
    ["brands/kexinyun", "tools/budget", "compare", "research/history"],
  );
});
add(
  "brands",
  "品牌与优惠码",
  "查找 34 家品牌的套餐和注册入口。21 家列有优惠码，实际抵扣请在付款前核对。资料来自品牌清单 V2.2，本站未独立验证优惠。",
  directory(),
  ["plans", "editorial-policy", "rankings"],
);
for (const b of brands.slice(1))
  add(
    "brands/" + b.id,
    b.name + "套餐与注册入口",
    profileSummary(b),
    profile(b),
    ["brands", "compare", "guides/checklist", "disclosure"],
  );
add(
  "brands/kexinyun",
  "可信云套餐与品牌档案",
  "TRUST CLOUD 提供月付、年付和一次性流量包。以下区分品牌陈述、计算结果和待核事项，本站为独立第三方。",
  `<span class="tag">合作推广</span>　<a href="#h4">查看优惠码与注册入口 ↓</a><h2>在售资料与价格口径</h2>${planTable()}<p>${note} 年费按 12 期折算，不限时包不参与活动。</p><h2>品牌自述与证据状态</h2>${table(
    ["项目", "资料原文要点", "证据状态"],
    Object.entries({ ...info.claims, 设备: info.brand.devices }).map(
      ([k, v]) => [
        k,
        v,
        ["节点", "协议"].includes(k) ? "资料冲突" : "品牌自述，未实测",
      ],
    ),
  )}<p>平台可用性受时间、节点和平台条件影响。峰值描述不能代表个人实际吞吐。</p><h2>节点数为什么对不上</h2>${table(["地区", "数量"], Object.entries(info.regions))}<p>分项相加为 ${Object.values(info.regions).reduce((a, b) => a + b)}，另有 ${info.claims.节点} 的宣传口径。统计日期与计数方式均未知。协议一处未说明，另一处出现 VLESS 标签，请先确认订阅与设备兼容性。</p><h2>优惠码与合作说明</h2><div class="deal-sheet">${ticket(brands[0])}</div><p>本站计算未扣除优惠。V2.2 清单将四款月付档与年费档都标注为每 30 天刷新。请核对结算金额、退款和服务期限。</p>${essay("brand")}`,
  [
    "compare",
    "tools/annual-vs-monthly",
    "research/sixty",
    "tools/client-selector",
    "disclosure",
  ],
);
add(
  "clients",
  "机场客户端选择与兼容矩阵",
  "先选系统，再核对配置格式和软件版本。标记表示项目有对应平台资料，具体订阅仍需单独确认。",
  clientList() +
    "<h2>项目与系统对照</h2>" +
    table(
      ["项目", ...systems, "常见格式", "证据"],
      clients.map((c) => [
        link("/clients/" + c.id + "/", c.name),
        ...systems.map((os) => (c.systems.includes(os) ? "有资料" : "待核")),
        c.format,
        c.status,
      ]),
    ) +
    "<p>依据项目发行包与美区商店记录整理。核心和图形界面分开看，应用在其他地区的上架状态可能不同。</p>" +
    essay("clients"),
  ["tools/client-selector", "clients/clash", "research/maintenance"],
);
clients.forEach((c) =>
  add(
    "clients/" + c.id,
    c.name + " 使用条件与来源",
    c.scenario,
    `<h2>项目身份</h2>${table(
      ["核对项", "记录"],
      [
        ["类型", c.type],
        ["系统", c.systems.join("、") || "待核实"],
        ["常见格式", c.format],
        ["许可", c.license],
        ["维护", c.status],
        ["版本记录", c.version ? c.version + " · " + c.date : "待核实"],
        ["查询日", c.checked],
      ],
    )}${["mihomo", "sing-box"].includes(c.id) ? "<p>" + c.license + " · " + link(c.source + "/blob/" + c.version + "/LICENSE", "查看所列版本的许可文件") + "</p>" : ""}<h2>如何核对安装来源</h2><p>${c.version ? link(c.source, "查看项目或商店") + (c.release ? " · " + link(c.release, "本次核对的发行记录") : "") : "原项目 Dreamacro/clash 的 GitHub API 未能返回项目资料。"} 版本号是查询时记录，安装前请再核对系统要求、发布者和签名。</p><h2>常见问题与风险</h2><p>${c.faq}</p><p>没有经验证的可信云导入测试。不要把完整订阅、二维码或配置文件发送给在线转换服务或公开论坛。</p>${c.id === "clash" ? essay("clash") : ""}`,
    ["tools/client-selector", "research/maintenance", "guides/choose-client"],
    c.version ? "SoftwareApplication" : "Article",
  ),
);
add(
  "research",
  "原创研究中心",
  "我们只对可复算的价格和公开发行资料给出结论。当前没有授权的线路性能测试。",
  links(studies.map((r) => [r.slug, r.title, r.desc])),
  ["methodology", "plans", "about", "disclaimer"],
);
studies.forEach((r) =>
  add(r.slug, r.title, r.desc, r.body, r.related, "Dataset"),
);
add(
  "guides",
  "选购手记",
  "把付款、估量、软件和售后拆成六个可以独立核对的小任务。",
  gallery(guides),
  ["beginners", "tools"],
);
add(
  "knowledge",
  "网络知识索引",
  "按账单、设备和线路找到需要的术语，再回到自己的使用场景核对。",
  links([
    ["knowledge/devices", "多设备怎样计数"],
    ["traffic", "流量与计量"],
    ["guides/multiplier", "倍率换算"],
    ["dedicated-lines", "专线术语"],
    ["clients/clash", "项目与内核"],
  ]),
  ["guides", "faq"],
);
add(
  "faq",
  "机场选购常见问题",
  "关于月费、额度、客户端和计费条件的七个简短回答。",
  folds(faq),
  ["tools/budget", "beginners"],
  "FAQPage",
);
add(
  "search",
  "站内搜索",
  "搜索套餐、研究、客户端和选购指南。多个词请用空格隔开。",
  '<label>搜索关键词<input type="search" id="query" placeholder="例如 可信云 年付" autocomplete="off"></label><div id="matches" aria-live="polite"></div>',
  ["sitemap"],
);
add(
  "404",
  "这封信迷路了",
  "没有找到请求的页面。检查地址，或从站内搜索重新查找。",
  pose(7) + link("/", "回到首页 →"),
  ["search", "sitemap"],
);
const files = import.meta.glob("../content/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;
for (let raw of Object.values(files)) {
  raw = resolveValues(raw);
  const [head, ...lines] = raw.trim().split(/\r?\n/);
  const [slug, title, desc, rel] = head.split("|");
  let body = lines
    .filter(Boolean)
    .map((l) =>
      l.startsWith("## ")
        ? "<h2>" + l.slice(3) + "</h2>"
        : l.startsWith("### ")
          ? "<h3>" + l.slice(4) + "</h3>"
          : l.startsWith("<")
            ? l
            : "<p>" + l + "</p>",
    )
    .join("");
  add(slug, title, desc, enrich(slug, body), rel.split(","), "Article");
}
add(
  "sitemap",
  "网站地图",
  "所有公开栏目及文章的固定入口。",
  links(
    pages
      .filter((p) => p.slug && p.slug !== "404")
      .map((p) => [p.slug, p.title]),
  ),
);
export const page = (id: string) => pages.find((p) => p.slug === id);
