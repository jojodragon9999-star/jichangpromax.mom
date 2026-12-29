import { plans, monthly, money, estimate } from "./calc";
import { table, link, bars } from "./shared";
import { pose } from "./home";
const [a, b, c, , , o] = plans;
const rows = {
  "airport-recommendation": [
    "选购顺序",
    4,
    "先核设备，再核额度，最后按计划月数算到期前的所有付款。",
    "tools/budget",
    "用自己的数字试算",
    table(
      ["判断顺序", "写下你的条件", "资料不足时"],
      [
        ["第一步", "系统、设备、同时在线数", "问清配置格式和台数"],
        ["第二步", "最忙窗口的实际扣量", "保留最大的一次重传"],
        ["第三步", "首付与整期预算", "不预扣未经确认的优惠"],
        ["第四步", "能否退款、停止续费", "按无可确认退款估算"],
      ],
    ),
  ],
  pricing: [
    "付款日历",
    0,
    "按原价连续续订，低档需求须在较小额度以内。",
    "tools/annual-vs-monthly",
    "看累计付款曲线",
    table(
      ["使用月数", "年付累计 / 元", "年付实际月均 / 元", "月付累计 / 元"],
      [1, 3, 4, 6, 12, 13, 24].map((m) => [
        m,
        ...[
          estimate(a, 1, m, 1000).paid,
          estimate(a, 1, m, 1000).average!.toFixed(2),
          b.price * m,
        ],
      ]),
    ),
  ],
  beginners: [
    "认清一份订阅",
    7,
    "把这三件事分开，遇到问题就知道先向谁核实。",
    "tools/client-selector",
    "核对我的系统",
    table(
      ["手里的资料", "能说明什么", "还需确认"],
      [
        ["软件商店收据", "软件购买情况", "网络订阅资格"],
        ["服务订单", "付款和期限", "实际设备兼容性"],
        ["订阅配置", "应用需要读取的内容", "授权与有效期"],
      ],
    ),
  ],
  value: [
    "只看用得上的额度",
    2,
    "假设每期需要 40 GB，倍率为一，连续用满一年。",
    "tools/idle",
    "计算我的闲置成本",
    bars(
      "同样使用 40 GB 的月均支出",
      [a, b, c].map((p) => [p.name, monthly(p)!]),
      "元",
      "这里只比较原价和容量，不推断服务表现。",
    ),
  ],
  traffic: [
    "先找高峰",
    1,
    "把视频、文件与办公用量分开，不要重复计算已含倍率的账单。",
    "tools/traffic",
    "估算不同场景",
    bars(
      "60 GB 可分配的日均扣量",
      [20, 25, 30].map((n) => [n + " 个活跃日", 60 / n]),
      "GB",
      "按单期六十 GB 评估，活跃日之外假定无扣量。",
      "六十 GB 预算示例",
    ),
  ],
  budget: [
    "低预算核对",
    0,
    "先看今天要付的金额，再看整个使用期还有多少预算。",
    "tools/budget",
    "筛选付款周期",
    table(
      ["观察期", "月均上限 10 元的总预算", "年费档预算结余"],
      [1, 3, 6, 10, 12, 13].map((m) => [
        m + " 个月",
        money(10 * m),
        money(estimate(a, 1, m, 10).delta),
      ]),
    ),
  ],
  "pay-as-you-go": [
    "先画一条余额线",
    5,
    "一次性包用的是总量，跨月不会自动补回。",
    "tools/pay-as-you-go",
    "换成我的用量",
    bars(
      "每月扣量与单包期限",
      [2, 5, 10, 25].map((d) => [d + " GB/月", o.gb / d]),
      "月",
      "仅在服务持续、账户有效且没有额外扣量时成立。",
    ),
  ],
  "dedicated-lines": [
    "分段检查",
    6,
    "先辨认资料描述的区间。",
    "methodology",
    "查看证据要求",
    table(
      ["位置", "能观察的现象", "要补充的证据"],
      [
        ["本地接入", "同一地点多设备异常", "运营商与网络类型"],
        ["服务入口", "特定时段有问题", "时段和样本数量"],
        ["中间传输", "品牌声称专线", "覆盖区间和切换说明"],
        ["服务出口", "不同目标表现不同", "目标、地区和日期"],
      ],
    ),
  ],
  rankings: [
    "比较资格",
    2,
    "资料齐全程度和实测结果分开评估。",
    "plans",
    "按字段排序",
    table(
      ["维度", "已有资料", "不能据此判断"],
      [
        ["价格", "本文示例为可信云六档报价", "市场最低价"],
        ["客户端", "公开发行记录", "特定订阅可用"],
        ["网络", "品牌介绍", "稳定性排名"],
      ],
    ),
  ],
};
export function enrich(slug: string, body: string) {
  const item = rows[slug];
  if (!item) return body;
  const [heading, n, desc, target, cta, details] = item;
  const intro = `<div class="slip">${pose(n)}<div><strong>${heading}</strong><p>${desc}</p>${link("/" + target + "/", cta + " ↗")}</div></div>`;
  let i = 0;
  return (
    intro + body.replace(/<h2>/g, () => (++i === 2 ? details + "<h2>" : "<h2>"))
  );
}
