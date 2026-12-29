import {
  currentPlan,
  resetUpdate,
  purchaseCondition,
  restricted,
} from "../src/lib/conditions.ts";
import { aliases } from "../src/lib/aliases.ts";
import { revisionFor } from "../src/lib/revisions.ts";
import fs from "node:fs";
import { load } from "cheerio";
import { validate, factSchema, planSchema } from "../src/lib/schema.ts";
import catalog from "../src/data/catalog.json" with { type: "json" };
import comparison from "../src/data/comparison.json" with { type: "json" };
import info from "../src/data/commercial.json" with { type: "json" };
import clients from "../src/data/clients.json" with { type: "json" };
import snapshots from "../src/data/snapshots.json" with { type: "json" };
const write = fs.writeFileSync,
  save = (k, data) => write(k, JSON.stringify(data, null, 2));
const root = "https://jichangpromax.mom",
  dest = "private/audit-reports/",
  prod = process.env.POST_MODE === "production";
validate();
if (fs.existsSync("dist/404/index.html")) {
  fs.copyFileSync("dist/404/index.html", "dist/404.html");
  fs.unlinkSync("dist/404/index.html");
  fs.rmdirSync("dist/404");
}
fs.mkdirSync(dest, { recursive: true });
fs.mkdirSync("private/evidence", { recursive: true });
write(
  "dist/robots.txt",
  "User-agent: *\n" +
    (prod ? "Allow: /\nSitemap: " + root + "/sitemap.xml" : "Disallow: /") +
    "\n",
);
const graph = [],
  search = [],
  errors = [],
  anchors = [],
  titles = new Set(),
  descs = new Set();
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter((x) => x.endsWith(".html"));
const byUrl = new Set(files.map((f) => "/" + f.replace(/index.html$/, "")));
const facts = [];
const flagshipParagraphs = new Map();
const repeats = [];
const batch = snapshots.at(-1);
const updatedPlans = batch.plans.map((p) => currentPlan(batch.id, p));
const priced = [
  ...updatedPlans.map((p) => ({ ...p, brandId: batch.brandId })),
  ...comparison.plans,
];
for (const id of Object.keys(restricted)) {
  if (!priced.some((p) => p.id === id)) throw Error("请复核限购套餐编号 " + id);
}
for (const b of catalog)
  for (const row of b.rows) {
    if (
      !row.reason &&
      /(?<!不)限时|限量|试用|体验|节假日/.test(row.title) &&
      !purchaseCondition(row.id)
    )
      throw Error("请复核购买条件 " + row.id);
  }
function fact(
  entityId,
  field,
  value,
  unit = null,
  status = "brand_claim",
  sourceReference = batch.sourceReference,
  sourceDate = batch.sourceDate,
  verifiedAt = null,
) {
  const official = clients.some((c) => c.id === entityId);
  facts.push(
    factSchema.parse({
      id: entityId + "." + field,
      entityId,
      field,
      value,
      unit,
      sourceType: official
        ? "official_source"
        : status === "calculated"
          ? "calculated"
          : "brand_supplied",
      sourceReference,
      sourceDate,
      verifiedAt,
      verificationStatus: status,
      scope: official ? "发行记录" : "可信云 " + batch.id,
      confidence:
        status === "verified" || status === "calculated"
          ? "high"
          : status === "brand_claim"
            ? "medium"
            : "low",
      notes: official
        ? "只核发行与仓库元数据，不代表兼容测试"
        : "未经独立交易验证",
      updatedAt: official ? verifiedAt || "2026-12-29" : batch.recordedAt,
    }),
  );
}
for (let p of updatedPlans) {
  fact(p.id, "price", p.price, "CNY/" + p.cycle);
  fact(p.id, "cycle", p.cycle);
  fact(
    p.id,
    "amount",
    p.amount,
    p.unit + (p.cycle === "one_time" ? "/total" : "/month"),
  );
  fact(
    p.id,
    "reset",
    p.reset,
    null,
    p.reset === "unknown" ? "pending" : "brand_claim",
    p.resetSource || batch.sourceReference,
    p.resetSource ? null : batch.sourceDate,
  );
  fact(
    p.id,
    "cost",
    p.price /
      (p.cycle === "year" ? 12 : 1) /
      (p.amount * (p.unit === "TB" ? 1000 : 1)),
    "CNY/GB",
    "calculated",
  );
}
for (const [k, v] of Object.entries(info.claims))
  fact(
    "kexinyun",
    k,
    v,
    null,
    ["节点", "协议"].includes(k) ? "conflicting" : "brand_claim",
  );
for (const [k, v] of Object.entries(info.regions)) fact("kexinyun", k, v, "个");
fact("kexinyun", "重复购买与叠加", "未确认", null, "pending");
fact("kexinyun", "设备上限", info.brand.devices, null, "pending");
fact("kexinyun", "优惠码", info.coupon.code, null, "pending");
for (let c of clients)
  for (let [f, v] of Object.entries({
    version: c.version || "未知",
    status: c.status,
    license: c.license,
    systems: c.systems.join(",") || "待核",
    format: c.format,
  }))
    fact(
      c.id,
      f,
      v,
      null,
      c.id === "mihomo" && f === "license"
        ? "conflicting"
        : !c.version || f === "format"
          ? "pending"
          : "verified",
      f === "license" && c.release
        ? c.source + "/blob/" + c.version + "/LICENSE"
        : c.release || c.source,
      c.date,
      c.version && f !== "format" ? c.checked : null,
    );
// Compare the public display rows with the calculator inputs without any private source files.
const priceMap = new Map(priced.map((p) => [p.id, p]));
const rowIds = new Set();
for (const key of ["name", "id", "url"]) {
  if (new Set(catalog.map((b) => b[key])).size !== catalog.length)
    throw Error("重复品牌 " + key);
}
if (priceMap.size !== priced.length) throw Error("套餐编号重复");
for (const b of catalog) {
  const url = new URL(b.url);
  if (url.protocol !== "https:" || url.username || url.password)
    throw Error("请检查入口 " + b.id);
  if (b.id === info.brand.id && b.url !== info.affiliate.url)
    throw Error("主推入口不一致");
  for (const row of b.rows) {
    if (rowIds.has(row.id)) throw Error("报价编号重复 " + row.id);
    rowIds.add(row.id);
    if (row.reason) continue;
    const plan = priceMap.get(row.id);
    planSchema.parse(plan);
    const period = { year: "年付", month: "月付", one_time: "一次性" }[
      plan.cycle
    ];
    const unit = plan.unit + (plan.cycle === "one_time" ? "" : "/月");
    if (
      plan.brandId !== b.id ||
      plan.name !== row.title ||
      period !== row.period ||
      !row.price.startsWith("¥") ||
      Number(row.price.slice(1)) !== plan.price ||
      !row.quota.endsWith(unit) ||
      Number(row.quota.slice(0, -unit.length)) !== plan.amount
    )
      throw Error("报价不一致 " + row.id);
    priceMap.delete(row.id);
  }
}
if (priceMap.size)
  throw Error("报价缺失 " + Array.from(priceMap.keys()).join(","));
save("private/evidence/facts.json", facts);
save(
  dest + "conflicts.json",
  facts.filter((f) => f.verificationStatus === "conflicting"),
);
const keywords = {
  "/": "机场promax",
  "/pricing/": "机场价格",
  "/rankings/": "机场排行",
  "/airport-recommendation/": "机场推荐",
  "/beginners/": "机场新手指南",
  "/value/": "性价比机场",
  "/budget/": "便宜机场",
  "/traffic/": "机场流量",
  "/pay-as-you-go/": "不限时机场",
  "/dedicated-lines/": "专线机场",
  "/plans/": "机场套餐",
  "/compare/": "机场套餐对比",
  "/clients/": "客户端选择",
  "/brands/kexinyun/": "可信云",
};
const grade = (n) =>
  n >= 12000
    ? "S++"
    : n >= 6000
      ? "S+"
      : n >= 4000
        ? "S"
        : n >= 2500
          ? "A"
          : n >= 1200
            ? "B"
            : n >= 500
              ? "C"
              : "短篇";
for (let file of files) {
  const url = "/" + file.replace(/index.html$/, ""),
    $ = load(fs.readFileSync("dist/" + file, "utf8")),
    title = $("title").text(),
    desc = $("meta[name=description]").attr("content"),
    canonical = $("link[rel=canonical]").attr("href"),
    h1 = $("h1").first().text(),
    structured = JSON.parse($('script[type="application/ld+json"]').text())[
      "@graph"
    ];
  const links = (sel) => [
    ...new Set(
      $(sel)
        .toArray()
        .map((a) => $(a).attr("href"))
        .filter((x) => x?.startsWith("/")),
    ),
  ];
  let outgoing = [
    ...new Set(links("main a").map((href) => href.split("#")[0])),
  ];
  if (
    !desc ||
    !title ||
    titles.has(title) ||
    descs.has(desc) ||
    canonical !== root + url ||
    $("h1").length !== 1 ||
    !structured.length ||
    !$("html[lang=zh-CN]").length ||
    (!prod && !$("meta[name=robots]").attr("content")?.includes("noindex"))
  )
    errors.push([url, "页面元数据或标题异常"]);
  titles.add(title);
  descs.add(desc);
  for (let a of $("a").toArray()) {
    const to = $(a).attr("href");
    if (
      !to ||
      to === "#" ||
      (to.startsWith("/") && !byUrl.has(to.split("#")[0])) ||
      (to.startsWith("#") && !$(to).length)
    )
      errors.push([url, to]);
    if (
      (to?.includes("#/?code=") || $(a).is("[rel~=sponsored]")) &&
      (!catalog.some((b) => b.url === to) ||
        $(a).attr("target") !== "_blank" ||
        $(a).attr("rel") !== "nofollow sponsored noopener" ||
        ($(a).closest(".postcard").length
          ? !$('footer a[href="/disclosure/"]').length
          : !$(a).parent().text().includes("佣金")))
    )
      errors.push([url, "推广错误"]);
  }
  for (let img of $(
    "img,script[src],link[rel=stylesheet],link[rel=icon]",
  ).toArray()) {
    let src = $(img).attr("src") || $(img).attr("href");
    if (
      !src ||
      !fs.existsSync("dist" + src) ||
      (img.name === "img" && !("alt" in img.attribs))
    )
      errors.push([url, src]);
  }
  const textOf = (s) =>
    $(s)
      .toArray()
      .map((x) => $(x).text().trim());
  const paragraphs = [
    ...new Set(
      textOf(".body > p").filter((x) => x && !x.includes("含推广链接")),
    ),
  ];
  const count = paragraphs.join("").match(/\p{Script=Han}/gu)?.length || 0;
  if (count >= 6000) {
    for (const para of paragraphs) {
      if (flagshipParagraphs.has(para))
        repeats.push({ url, first: flagshipParagraphs.get(para), text: para });
      else flagshipParagraphs.set(para, url);
    }
  }
  let main = $("main").clone();
  main.find("aside,.toc,.crumb,.source").remove();
  const text = main.text().replace(/\s+/g, " ").trim();
  if (
    !text ||
    text.includes("{{") ||
    /undefined|NaN|(?<!FF )Infinity/.test(text)
  )
    errors.push([url, "正文缺失或变量错误"]);
  const ix = !["/404.html", "/search/", "/privacy/", "/sitemap/"].includes(url);
  const revision = revisionFor(url);
  const brand = catalog.find((b) => url === "/brands/" + b.id + "/");
  const terms = brand
    ? [brand.id, brand.name, aliases[brand.id]].filter(Boolean)
    : [];
  if (ix)
    search.push({
      url,
      title: h1,
      desc,
      text: text.toLowerCase(),
      aliases: terms,
    });
  const web = structured.find((n) => n["@type"] === "WebPage");
  if (
    (web.datePublished ?? null) !== revision.published ||
    (web.dateModified ?? null) !== revision.modified
  )
    errors.push([url, "修订记录不一致"]);
  const type = structured.filter((x) => x["@type"] !== "BreadcrumbList").at(-1)[
      "@type"
    ],
    task = url.startsWith("/tools/") || url === "/compare/",
    cross =
      [
        "/",
        "/plans/",
        "/brands/",
        "/compare/",
        "/research/same-price/",
      ].includes(url) ||
      ["/tools/budget/", "/tools/cost-per-gb/", "/tools/idle/"].includes(url),
    sourcePlans =
      url === "/research/same-price/"
        ? priced.filter(
            (p) =>
              p.id === "lifetime-50" ||
              (p.cycle === "month" &&
                p.price ===
                  batch.plans.find((q) => q.id === "standard-300").price),
          )
        : url === "/tools/annual-vs-monthly/"
          ? priced.filter(
              (p) => p.brandId === batch.brandId && p.cycle !== "one_time",
            )
          : url === "/tools/pay-as-you-go/"
            ? priced.filter((p) => p.id === "lifetime-50")
            : brand
              ? priced.filter((p) => p.brandId === brand.id)
              : url.startsWith("/plans/") && url !== "/plans/"
                ? priced.filter((p) => url === "/plans/" + p.id + "/")
                : cross
                  ? priced
                  : [],
    evidence =
      [
        ...(cross || brand || sourcePlans.length
          ? ["品牌清单 V2.2，未验证结账页"]
          : []),
        ...(sourcePlans.some((p) => p.brandId === batch.brandId) ||
        text.includes("可信云")
          ? ["项目 §09 · " + batch.id + " 及文中假设"]
          : []),
        ...(url.startsWith("/clients/") ||
        url === "/research/maintenance/" ||
        url === "/tools/client-selector/"
          ? ["官方版本记录"]
          : []),
      ].join("、") || "文中方法与条件";
  const heads = textOf("main h2,main h3"),
    anchorTexts = textOf("main a");
  anchors.push({
    url,
    duplicates: [
      ...new Set(anchorTexts.filter((t, i) => anchorTexts.indexOf(t) !== i)),
    ],
  });
  const primaryKeyword = keywords[url] || h1;
  graph.push({
    id: file.replace("/index.html", ""),
    canonical,
    url,
    type,
    pageRole:
      url === "/"
        ? "品牌首页"
        : url === "/404.html"
          ? "错误页"
          : url === "/search/"
            ? "站内搜索"
            : url === "/sitemap/"
              ? "网站地图"
              : url === "/tools/"
                ? "工具目录"
                : task
                  ? "交互工具"
                  : url.startsWith("/plans/") && url !== "/plans/"
                    ? "套餐档案"
                    : url.startsWith("/brands/") && url !== "/brands/"
                      ? "品牌档案"
                      : url.startsWith("/clients/") && url !== "/clients/"
                        ? "软件资料"
                        : type === "Dataset"
                          ? "研究"
                          : type === "FAQPage"
                            ? "问答"
                            : count >= 6000
                              ? "深度专题"
                              : type === "ItemList"
                                ? "主题目录"
                                : "文章",
    primaryKeyword,
    secondaryKeywords: heads.slice(0, 5),
    synonyms: primaryKeyword.includes("机场")
      ? [primaryKeyword.replace("机场", "网络订阅")]
      : [],
    questions: textOf("main summary").filter((t) => t.includes("？")),
    entities: [
      ...catalog.map((b) => b.name),
      ...clients.map((c) => c.name),
      ...batch.plans.map((p) => p.name),
    ].filter((x) => text.includes(x)),
    audience: task
      ? "有具体输入的消费者"
      : url.includes("client")
        ? "核对设备与软件的用户"
        : "网络订阅读者",
    intent: h1,
    prerequisite: task ? "准备账单或估算值" : "无",
    task: desc,
    funnelStage: task ? "决策" : "了解",
    title,
    description: desc,
    h1,
    headings: heads,
    increment: paragraphs[0] || desc,
    shortAnswer: desc,
    evidence,
    planIds: sourcePlans.map((p) => p.id),
    brandIds: [
      ...new Set(
        sourcePlans.map((p) => p.brandId).concat(brand ? [brand.id] : []),
      ),
    ],
    conditions: paragraphs.find((t) => /如果|需要|假设/.test(t)) || desc,
    counterexample:
      paragraphs.find((t) => /不一定|假如|即使|反过来/.test(t)) || null,
    misconception: paragraphs.find((t) => /不能|不要|并不/.test(t)) || null,
    faq: textOf("main .faq"),
    outgoing,
    incoming: [],
    relatedTools: outgoing.filter((u) => u.startsWith("/tools/")),
    relatedResearch: outgoing.filter((u) => u.startsWith("/research/")),
    commercial: !!$("a[rel~=sponsored]").length,
    structuredData: structured.map((x) => x["@type"]),
    indexPolicy: ix ? "production-only" : "noindex",
    grade:
      count >= 6000
        ? grade(count)
        : task ||
            ["ItemList", "Dataset", "SoftwareApplication"].includes(type) ||
            url.startsWith("/plans/") ||
            url === "/" ||
            ["/404.html", "/faq/", "/search/", "/sitemap/"].includes(url)
          ? "T"
          : grade(count),
    han: count,
    review: "机器检查，待独立复核",
    updatedAt: revision.modified || revision.prepared,
    revision,
  });
}
graph.forEach((p) => {
  p.incoming = graph
    .filter(
      (q) =>
        q.outgoing.includes(p.url) && q.url !== p.url && q.url !== "/sitemap/",
    )
    .map((q) => q.url);
});
save(dest + "page-matrix.json", graph);
save(dest + "paragraph-review.json", {
  unique: flagshipParagraphs.size,
  repeats,
});
save(dest + "link-review.json", {
  anchors,
  weak: graph.filter((x) => !x.incoming.length).map((x) => x.url),
});
write(
  dest + "broken-links.csv",
  "from,to\n" + errors.map((r) => r.join(",")).join("\n"),
);
save("dist/search.json", search);
const indexed = graph.filter((p) => p.indexPolicy === "production-only");
write(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    indexed
      .map(
        (p) =>
          "<url><loc>" +
          p.canonical +
          "</loc>" +
          (p.revision.modified || p.revision.published
            ? "<lastmod>" +
              (p.revision.modified || p.revision.published) +
              "</lastmod>"
            : "") +
          "</url>",
      )
      .join("") +
    "</urlset>",
);
write(
  "dist/rss.xml",
  '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>机场promax 研究</title><link>' +
    root +
    "/research/</link><description>价格与客户端档案</description>" +
    indexed
      .filter((x) => x.type === "Dataset")
      .map(
        (p) =>
          "<item><title>" +
          p.h1 +
          "</title><link>" +
          p.canonical +
          "</link><guid>" +
          p.canonical +
          "</guid>" +
          (p.revision.published
            ? "<pubDate>" +
              new Date(p.revision.published).toUTCString() +
              "</pubDate>"
            : "") +
          "</item>",
      )
      .join("") +
    "</channel></rss>",
);
write(
  "dist/llms.txt",
  "# 机场promax\n\n" +
    indexed
      .filter((x) => keywords[x.url] || x.type === "Dataset")
      .map((p) => "- [" + p.h1 + "](" + p.canonical + ")")
      .join("\n"),
);
console.log({
  pages: files.length,
  search: search.length,
  facts: facts.length,
  errors: errors.length,
});
if (errors.length) throw Error(JSON.stringify(errors.slice(0, 10)));
const data = (pages) =>
  pages.map(
    ({ url, h1, updatedAt, entities, relatedTools, relatedResearch }) => ({
      id: url,
      name: h1,
      updatedAt,
      entities,
      relatedTools,
      relatedResearch,
    }),
  );
const topicSet = graph.filter(
  (p) => p.url.split("/").length === 3 && p.indexPolicy !== "noindex",
);
const topics = data(topicSet);
const relations = {
  Brand: [
    info.brand,
    ...catalog
      .slice(1)
      .map(({ id, name, fields, regions }) => ({ id, name, fields, regions })),
  ],
  Plan: priced.map((p) => ({
    ...p,
    currency: "CNY",
    purchaseCondition: purchaseCondition(p.id),
  })),
  ResetRevision: resetUpdate,
  PurchaseReview: Object.entries(restricted).map(([planId, condition]) => ({
    planId,
    condition,
    source: "品牌清单 V2.2",
    verifiedAt: null,
    verificationStatus: "pending",
  })),
  CatalogRows: catalog.flatMap((b) =>
    b.rows.map((r) => ({ ...r, brandId: b.id })),
  ),
  PriceSnapshot: snapshots,
  AffiliateLink: catalog.map((b) => ({ brandId: b.id, url: b.url })),
  Coupon: catalog.flatMap((b) =>
    b.coupons.map((c) => ({ ...c, brandId: b.id, status: "pending" })),
  ),
  Client: clients,
  Platform: [...new Set(clients.flatMap((c) => c.systems))],
  Protocol: [{ name: "VLESS", status: "conflicting", brandId: "kexinyun" }],
  Region: info.regions,
  Evidence: facts,
  Claim: facts.filter((f) => f.verificationStatus === "brand_claim"),
  Research: data(graph.filter((p) => p.type === "Dataset")),
  TestResult: JSON.parse(fs.readFileSync("src/data/tests.json")),
  Article: data(graph.filter((p) => p.type === "Article")),
  Topic: topics,
  Keyword: "../keyword-research/keyword-candidates.json",
  SearchIntent: graph.map((p) => [p.url, p.primaryKeyword, p.intent]),
  Tool: data(
    graph.filter(
      (p) =>
        p.url === "/compare/" ||
        (p.url.startsWith("/tools/") && p.url !== "/tools/"),
    ),
  ),
  Comparison: priced.map((p) => ({
    planId: p.id,
    fields: ["price", "amount", "unit", "reset", "cycle"],
  })),
  Author: [{ id: "editorial", name: "机场promax 编辑部" }],
  Revision: graph.map((p) => ({
    id: p.url,
    ...p.revision,
    updatedAt: p.updatedAt,
    author: "editorial",
  })),
};
save("private/evidence/entities.json", relations);
const published = graph.filter((p) => p.indexPolicy !== "noindex");
if (
  !fs.existsSync("dist/images/og-default.webp") ||
  published.some((p) => p.url !== "/" && !p.incoming.length)
)
  throw Error("缺少封面或正文内链");
if (new Set(published.map((p) => p.primaryKeyword)).size !== published.length)
  throw Error("主关键词冲突");
