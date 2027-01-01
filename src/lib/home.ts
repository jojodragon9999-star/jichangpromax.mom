import { plans, money, monthly, quota, reset } from "./calc";
import { link, faq, folds, systems } from "./shared";
import { budget, filters } from "./forms";

import clients from "../data/clients.json";
import { register, directory, brands } from "./catalog";
const affiliate = () => register(brands[0]);
export const pose = (n: number) =>
  `<img class="pose" src="/images/pose-${n}.webp" loading="lazy" width="150" height="150" alt="">`;
const hero = `<section class="hero"><div class="copy">
<div class="kicker"><i>✦</i> PINK POST CLUB <em>·</em> 粉色流量邮局</div>
<h1 aria-label="机场怎么选？先算一笔账。"><span class="cut">${[..."机场怎么选？"].map((c) => "<span>" + c + "</span>").join("")}</span><span class="line">先算一笔账。<svg viewBox="0 0 440 22" preserveAspectRatio="none" aria-hidden="true"><path d="M4 17Q176 -2 431 8L417 11Q160 6 8 22L18 16Z M62 17Q256 9 434 17Q209 15 90 22" fill="#fa3e80"/></svg></span></h1>
<p>按用量和预算，挑合适的套餐。</p>
<div class="actions"><a class="pink" href="#budget">算算我的套餐 <span>↗</span></a><a class="guide" href="/airport-recommendation/">查看机场选购指南 <span>→</span></a></div>
</div>
<div class="art">
<svg class="doodles" viewBox="0 0 660 520" aria-hidden="true">
<defs><g id="star" stroke="#191719" fill="#ffe255" stroke-width="3.5" stroke-linejoin="round"><path d="M0 -26Q4 -3 22 0Q3 4 0 27Q-3 5 -21 0Q-3 -5 0 -26Z"/></g>
<g id="env" stroke="#191719" stroke-width="3" stroke-linejoin="round"><path fill="#fffaf1" d="M-31 -21H32V22H-31Z"/><path fill="none" d="M-31 22L0 -5 32 22M-31 -21L0 5 32 -21"/><path fill="#ff4587" d="M0 11Q-17 1 -7 -5Q-3 -6 0 -2Q8 -11 11 -2Q11 4 0 11Z"/></g></defs>
<path d="M-18 196Q72 196 100 110C116 47 42 73 73 112Q113 159 213 60M485 418C538 462 650 442 603 387C566 339 525 465 674 432" fill="none" stroke="#18161a" stroke-dasharray="7 7" stroke-width="2.5" stroke-linecap="round"/>
<use href="#env" transform="translate(49 175) rotate(-20) scale(.94)"/>
<use href="#env" transform="translate(612 368) rotate(17) scale(.91)"/>
<use href="#star" transform="translate(114 49) rotate(10) scale(.73)"/>
<use href="#star" transform="translate(25 300) rotate(-6) scale(.58)"/>
<use href="#star" transform="translate(607 179) rotate(9) scale(.99)"/>
<use href="#star" transform="translate(635 205) scale(.42)"/>
<use href="#star" transform="translate(451 471) scale(.66)"/>
<g transform="translate(545 65) rotate(17)" fill="none" stroke="#252023" stroke-width="2.2"><circle r="54"/><circle r="48"/><circle r="29"/><path d="M-79 -9Q-64 -13 -48 -10M-82 2Q-64 -3 -48 1M-87 13Q-64 8 -47 12"/><path d="M-21 -1L22 -15 3 19 -4 4ZM-4 4L22 -15" fill="#fff8ef"/></g>
</svg>
<div class="postmark" aria-hidden="true">PINK POST<br><b>✦ CLUB ✦</b></div>
<img class="ride" src="/images/ride-1250.webp" srcset="/images/ride-650.webp 650w, /images/ride-1250.webp 1250w" sizes="(max-width:760px) 80vw, 43vw" alt="小邮 Max 骑着黄色摩托车送出一封爱心信" width="1250" height="938" fetchpriority="high">
</div></section>`;
export const planCards = () =>
  `<div class="grid plans">${plans
    .slice(0, 3)
    .map(
      (p) =>
        `<article><h3>${p.name}</h3><div class="price"><b>${money(p.price)}</b> / ${p.cycle === "year" ? "年" : "月"}</div><p>${quota(p)} · ${reset(p)}</p><p>${p.cycle === "year" ? "折合 " + money(monthly(p)) + " / 月，须整年付清" : "按月付款，续费前确认余额处理"}</p>${link("/plans/" + p.id + "/", "套餐详情 ↗")}</article>`,
    )
    .join("")}</div>`;
const heading = (n: string, title: string, url = "", label = "查看全部") =>
  `<div class="heading"><h2><i>${n}</i>${title}</h2>${url ? link(url, label + " ↗") : ""}</div>`;
export const gallery = (rows: any[][]) =>
  `<div class="gallery">${rows.map(([id, t, n]) => `<a href="/${id}/">${pose(n)}<b>${t}</b><span>↗</span></a>`).join("")}</div>`;
export const guides = [
  ["guides/annual", "年付怎么算", 0],
  ["guides/estimate", "流量怎么估", 1],
  ["guides/choose-client", "客户端怎么选", 3],
  ["guides/line", "专线是什么", 4],
  ["guides/multiplier", "机场倍率怎么算", 6],
  ["guides/checklist", "购买前应该检查什么", 8],
];
export const needs = [
  ["beginners", "新手第一次购买", 4],
  ["budget", "每月预算 10 元以内", 1],
  ["value", "日常使用", 8],
  ["traffic", "大流量", 0],
  ["knowledge/devices", "多设备", 3],
  ["pricing", "年付与月付", 2],
  ["pay-as-you-go", "不限时流量", 5],
  ["dedicated-lines", "专线需求", 6],
];
export const clientList = () =>
  systems
    .map(
      (s) =>
        `<div class="os"><b>${s}</b>${clients
          .filter((c) => c.systems.includes(s))
          .map((c) => link("/clients/" + c.id + "/", c.name))
          .join(" ")}</div>`,
    )
    .join("");
export const home = (studies: any[]) =>
  hero +
  `
<section>${heading("01", "本期主推 · 可信云", "/plans/", "全部套餐")}<p><span class="tag">合作推广</span> 以下为品牌提供的套餐资料，实际价格与条款请在付款前复核。</p>${planCards()}<div class="actions">${link("/brands/kexinyun/", "了解可信云 →")}${affiliate()}${link("/brands/", "查 34 家品牌与优惠码 →")}</div></section>
<section id="all-brands">${heading("02", "34 家机场与优惠码", "/brands/", "独立页面查看")}${directory(false, false)}</section>` +
  budget() +
  `
<section>${heading("03", "按需求选择")}${gallery(needs)}</section>
<section class="feature">${pose(4)}<div>${heading("04", "机场推荐与选购指南")}<p>先看首付和每次重置前的额度，用实际传输量乘以倍率。再核对线路说明、设备台数和客户端要求。品牌宣传需要单独的测试记录才能佐证，年付还要考虑停用后拿不回的余额。</p>${link("/airport-recommendation/", "阅读完整选购指南 →")}</div></section>
<section>${heading("05", "真实套餐对比", "/compare/", "打开对比台")}${filters(true)}</section>
<section>${heading("06", "原创研究中心", "/research/")}${studies
    .slice(0, 4)
    .map(
      (r, i) =>
        `<a class="archive" href="/${r.slug}/"><b>FILE 0${i + 1}</b><span>${r.title}</span>↗</a>`,
    )
    .join("")}</section>
<section>${heading("07", "选购手记", "/guides/")}${gallery(guides)}</section>
<section>${heading("08", "客户端知识中心", "/clients/", "兼容矩阵")}${clientList()}</section>
<section>${heading("09", "常见问题", "/faq/")}${folds(faq)}</section>
<section class="feature">${pose(6)}<div>${heading("10", "编辑透明度")}<p>我们按资料来源记录套餐，按实际计费周期算账。合作位置有独立标识，不改变计算顺序。网络实测需记录环境和样本，目前没有可发布的测速结果。</p><div class="actions">${link("/methodology/", "研究方法")}${link("/disclosure/", "商业披露")}${link("/contact/", "提交更正 ↗")}</div></div></section>`;
