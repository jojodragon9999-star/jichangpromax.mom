import { allPlans } from "./all-plans";
import { plans, perGB, usage, cycle, snapshot } from "./calc";
import { bars, table, planTable, date } from "./shared";
import clients from "../data/clients.json";
import history from "../data/snapshots.json";
const [a, b, c, , , o] = plans;
export const studies: any[] = [];
function study(
  id: string,
  title: string,
  question: string,
  desc: string,
  sample: string,
  method: string,
  raw: string,
  limit: string,
  related: string[],
  source = snapshot.sourceReference,
) {
  studies.push({
    slug: "research/" + id,
    title,
    desc,
    related,
    body: `<h2>研究问题</h2><p>${question}</p><h2>样本与来源</h2><p>${source}。纳入${sample}。不计未经核实的折扣、退款和平台性能。</p><h2>复算方法</h2><p class="formula">${method}</p><h2>原始数据与计算</h2>${raw}<h2>结果与边界</h2><p>${limit}</p><h2>更新记录</h2><p>${date} · 首次整理和计算。品牌资料未提供生效日，研究日期仅指本次整理。</p>`,
  });
}
const historyGraphs = plans
  .map((p) => {
    const rows = history
      .filter((h) => h.brandId === p.brandId)
      .flatMap((h) =>
        h.plans
          .filter(
            (x) =>
              x.id === p.id &&
              x.cycle === p.cycle &&
              x.amount === p.amount &&
              x.unit === p.unit &&
              x.reset === p.reset,
          )
          .map((x) => [h.recordedAt, x.price] as [string, number]),
      );
    return rows.length < 2
      ? ""
      : bars(
          p.name + " · 同规格历史付款",
          rows,
          "元",
          "按录入时间展示，缺少记录的日期不插值。",
          "历史快照",
        );
  })
  .join("");
study(
  "unit",
  "可信云套餐真实成本研究",
  "单看一次支付金额，能选出流量单价最低的档位吗？",
  "用满时年费小礼包和旗舰版的单位成本相同。二者首笔付款和闲置风险差别很大。",
  "全部六档，按原始周期保留一次性包",
  "年付以价格除以十二倍月额度，其他直接除以对应额度。1 TB 按 1,000 GB。先保留四位小数，再比较。",
  planTable() +
    bars(
      "首笔付款对照",
      plans.map((p) => [p.name, p.price]),
      "元",
      "首付金额与付款周期一起看。",
    ) +
    bars(
      "用满额度的单价",
      plans.map((p) => [p.name, perGB(p)]),
      "元/GB",
      "一次性包按总量计算，不含续包。",
    ),
  "在相同用量下，买到更多闲置流量会提高实际单价。没有线路或售后质量的比较数据。",
  ["tools/cost-per-gb", "plans", "value"],
);
const terms = [1, 3, 4, 6, 12, 13, 24];
study(
  "annual",
  "年付与月付的现金支出比较",
  "停用或跨过第十二个月，年付优势还剩多少？",
  "只用三个月，基础版累计付款较低。使用四个月时，年费小礼包的累计付款开始较低。",
  "年费小礼包与基础版，需求每期不超过 " + a.gb + " GB",
  "年费乘以使用月数除以十二后向上取整的结果。月费直接乘月数。分别代入下表各期限。",
  planTable([a, b]) +
    table(
      ["月数", "年付累计 / 元", "月付累计 / 元", "年付实际月均 / 元"],
      terms.map((m) => [
        m,
        a.price * Math.ceil(m / 12),
        b.price * m,
        ((a.price * Math.ceil(m / 12)) / m).toFixed(2),
      ]),
    ),
  "第十三个月发生第二次年费付款。基础版的月额度更大，需求超出年付额度时交点失去选购意义。",
  ["tools/annual-vs-monthly", "pricing"],
);
const use = [0, 5, 15, 30, 45, 60];
study(
  "sixty",
  "60GB 流量需求情景分析",
  "月均两 GB 每天，能否容纳一次大型文件更新？",
  "按三十天均分是每天两 GB。若提前留出十五 GB 下载预算，日常额度降至每天一点五 GB。",
  "三十天单期、倍率为一的均匀使用假设，不计跨期结转",
  "总额先扣单次文件，再除以三十。利用率按已用除以总额。",
  table(
    ["单次文件 / GB", "每日可用 / GB"],
    use.map((d) => [d, (60 - d) / 30]),
  ) +
    bars(
      "每期利用率",
      use.map((d) => [d + " GB", (d / 60) * 100]),
      "%",
      "满额后没有额外余量。",
      "60 GB 假设场景",
    ),
  "只按总量估算，不预测视频编码或个人习惯。文件重试或倍率变化需要重算。",
  ["tools/traffic", "traffic", "tools/idle"],
);
study(
  "duration",
  "不限时包使用期限研究",
  "总量包能否覆盖一个低用量学期？",
  "按每月扣五 GB 计算，轻量包预计能用十个月。用量翻倍会使可用时间减半。",
  "轻量不限时包和四档假设扣量，排除叠加",
  "总额度除以每月扣量。零用量不计算耗尽日期。",
  planTable([o]) +
    bars(
      "一次性额度可用期限",
      [2, 5, 10, 25].map((d) => [d + " GB/月", o.gb / d]),
      "月",
      "扣量越高，期限越短。",
    ),
  "资料写明永久有效，但账户保留和服务持续性未独立核验。超过总量后不给出续买成本。",
  ["tools/pay-as-you-go", "pay-as-you-go"],
);
study(
  "idle",
  "低用量与闲置成本",
  "基础版月流量只用一成，实际消费单价如何变化？",
  "使用一成额度时，实际每 GB 成本是满额单价的十倍。",
  "基础版单月，按五档利用率计算",
  "以月费除以使用量，闲置成本按未用比例分摊。",
  planTable([b]) +
    table(
      ["使用 / GB", "实付元 / GB", "闲置分摊 / 元"],
      [0, 0.1, 0.25, 0.5, 1].map((r) => {
        let v = usage(b.price, b.gb, b.gb * r);
        return [b.gb * r, v.unit?.toFixed(4) ?? "无定义", v.waste.toFixed(2)];
      }),
    ),
  "闲置分摊用于预算分析，不能当作退款金额。",
  ["tools/idle", "value"],
);
const sameCost = allPlans
  .filter((p) => p.price === c.price && p.cycle === "month")
  .sort((x, y) => x.gb - y.gb);
study(
  "same-price",
  "相同首付能买多少流量",
  "标准版和轻量包，付款相同时能否互换？",
  `可信云标准版按月给 ${c.amount} ${c.unit}，轻量包一次给 ${o.amount} ${o.unit} 总量。对间歇用户来说，额度的可用时间可能比总数更重要。`,
  "同样首付的标准版和轻量包，再取清单里相同月付金额的明确报价。排除定制、起价与识别不清的记录",
  "分别读取一个月可用额度与一次购买总额度。以购买后首个周期内均可用为前提。",
  planTable([c, o]) +
    bars(
      "首期可用额度",
      [
        [c.name, c.gb],
        [o.name, o.gb],
      ],
      "GB",
      "月付只取第一个完整周期。",
    ) +
    `<h2>不同品牌同样月付 ${c.price} 元，能拿到多少额度</h2><p>可计算样本中有 ${new Set(sameCost.map((p) => p.brandId)).size} 家、${sameCost.length} 份月付报价符合条件。按月额度从小到大排列，每月从 ${sameCost[0].gb} GB 到 ${sameCost.at(-1)!.gb} GB。比较前先看各家扣量倍率及可用设备。年付折算后恰好等价的商品不进入这张表。</p>` +
    planTable(sameCost),
  "不能把一次性额度乘以月数。横向样本同属一份清单，无法据此判断续费条件、线路质量或市场平均价格。",
  ["compare", "tools/pay-as-you-go", "brands"],
  snapshot.sourceReference + "、品牌清单 V2.2",
);
study(
  "history",
  "套餐历史价格档案",
  "是否有足够记录说明价格上调或下降？",
  historyGraphs
    ? "对比同规格套餐的历史记录。不同规格不合并。"
    : "目前只有一个资料批次，只能报告快照，无法判断调价方向。",
  "带录入日的原始价格批次，排除推测的生效时间",
  "按套餐编号连接相邻批次，周期和额度变化时停止直接比较。",
  table(
    ["录入日", "套餐", "金额 / 元", "周期"],
    history.flatMap((h) =>
      h.plans.map((p) => [h.recordedAt, p.name, p.price, cycle(p as any)]),
    ),
  ) + historyGraphs,
  "至少两次同口径观察才能画出价格变化线。不补造缺失的历史点。",
  ["pricing", "plans"],
);
study(
  "maintenance",
  "客户端维护记录观察",
  "有版本号能否说明仍在持续维护？",
  "一次查询只能证明当时看到了发行记录。原 Clash 仓库未返回可核对的版本。",
  "五个仓库发行页、美区商店以及一个未取得记录的旧项目",
  "以官方 latest 接口或商店版本与发布日期做配对。缺失值保留待核。",
  table(
    ["项目", "版本", "发布日期", "状态"],
    clients.map((c) => [
      c.name,
      c.version || "待核",
      c.date || "待核",
      c.status,
    ]),
  ),
  "没有连续快照，不能推断维护频率。仓库未归档也不能证明软件适配所有订阅。",
  ["clients", "tools/client-selector"],
  "各客户端档案所列 GitHub 项目与 Apple 美区商店",
);
