import { buildSearch, type SearchItem } from "./search";
import { allPlans, brandRank } from "./all-plans";
import { brandGroupedTables } from "./forms";
import {
  type Plan,
  plans,
  nextReset,
  quota,
  monthly,
  perGB,
  money,
  reset,
  estimate,
  usage,
  filterPlans,
  cycle,
} from "./calc";
import { table, link, priceTag, planTable, plink, bars, esc } from "./shared";
import clients from "../data/clients.json";
const $ = (s: string) => document.querySelector<HTMLElement>(s);
const emit = (type: string) =>
  window.dispatchEvent(new CustomEvent("pink-post", { detail: { type } }));
const menus = document.querySelectorAll<HTMLButtonElement>(".expand,.hamb");
function toggle(b: HTMLButtonElement, v: boolean) {
  b.setAttribute("aria-expanded", String(v));
  document
    .getElementById(b.getAttribute("aria-controls")!)!
    .classList.toggle("open", v);
}
function close() {
  menus.forEach((b) => toggle(b, false));
}
menus.forEach(
  (b) =>
    (b.onclick = () => {
      let v = b.getAttribute("aria-expanded") === "false";
      menus.forEach((m) => {
        if (!m.matches(".hamb") || b === m) toggle(m, false);
      });
      toggle(b, v);
    }),
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    let b = $(".expand[aria-expanded=true]") || $(".hamb[aria-expanded=true]");
    if (b) {
      toggle(b as HTMLButtonElement, false);
      b.focus();
    }
  }
});
document.addEventListener("click", (e) => {
  const t = e.target as Element;
  if (!t.closest("header") || t.closest("a")) close();
  if (t.closest("[rel~=sponsored]")) emit("affiliate_click");
  if (t.closest(".pink,.pill")) emit("cta_click");
});
document.addEventListener("focusin", (e) => {
  if (!(e.target as Element).closest("header")) close();
});
document.querySelectorAll(".faq").forEach((el) =>
  el.addEventListener("toggle", () => {
    if (el.hasAttribute("open")) emit("faq_open");
  }),
);
if (/^\/brands\/[^/]+/.test(location.pathname)) emit("brand_view");
if (
  location.pathname.split("/")[1] === "plans" &&
  location.pathname.split("/")[2]
)
  emit("plan_view");
window.addEventListener(
  "scroll",
  () => {
    document.body.classList.toggle("down", scrollY > 70);
    $("#progress")?.style.setProperty(
      "width",
      (100 * scrollY) / Math.max(1, document.body.scrollHeight - innerHeight) +
        "%",
    );
  },
  { passive: true },
);
function stairs(months: number, cost: number) {
  const a = plans[0].price,
    top = Math.max(a * Math.ceil(months / 12), months * cost);
  let rows = Array.from({ length: months }, (_, i) => [
    i + 1,
    a * Math.ceil((i + 1) / 12),
    cost * (i + 1),
  ]);
  const lines = [1, 2]
    .map(
      (k) =>
        `<path fill="none" stroke="${k === 1 ? "#b51d57" : "#191719"}" stroke-width="3" ${k === 2 ? 'stroke-dasharray="6 4"' : ""} d="M10 180 ${rows.map((r) => "V" + (180 - (167 * r[k]) / top) + "H" + (10 + (r[0] * 480) / months)).join(" ")}"/>`,
    )
    .join("");
  return `<figure><figcaption>累计付款 · 第 1 至 ${months} 月</figcaption><small>实线为年付，虚线为月付 · 纵轴 0 到 ${top} 元 · 可信云套餐资料，2026-12-29 整理</small><svg viewBox="0 0 500 190" aria-hidden="true"><path d="M10 5V180H490" fill="none" stroke="#555"/>${lines}</svg><details><summary>逐月现金支出表</summary>${table(["月份", "年付累计（元）", "月付累计（元）"], rows)}</details></figure>`;
}
document.querySelectorAll<HTMLFormElement>("form[data-tool]").forEach((f) => {
  const id = f.dataset.tool!,
    out = f.querySelector<HTMLElement>(".out")!;
  let limit = f.dataset.compact === "true" ? 6 : 20;
  const chosen = new URLSearchParams(location.hash.slice(1)).get("brand");
  if (
    chosen &&
    f.elements["brand"] &&
    allPlans.some((p) => p.brandId === chosen)
  )
    f.elements["brand"].value = chosen;
  const run = () => {
    const data = new FormData(f),
      s = (k: string) => String(data.get(k) || ""),
      n = (k: string) => Number(s(k)),
      has = (k: string) => data.has(k);
    const p = allPlans.find((p) => p.id === s("plan")) || plans[0],
      m = n("m"),
      d = n("d");
    const result = (html: string) => {
      out.innerHTML = html;
    };
    const none =
      "<p>暂无匹配结果，请放宽条件。资料缺失时请联系服务商确认。</p>";
    if (id === "budget") {
      const list = allPlans
        .filter((p) => p.brandId === s("brand"))
        .map((p) =>
          estimate(
            p,
            d,
            m,
            n("b"),
            n("x"),
            has("annual"),
            has("once"),
            has("repeat"),
            undefined,
            n("first"),
          ),
        )
        .sort(
          (a, b) =>
            Number(b.ok) - Number(a.ok) ||
            (a.paid ?? Infinity) - (b.paid ?? Infinity),
        );
      const boundary = s("start")
        ? "<p>假如每 30 天刷新，下次为 " +
          nextReset("30d", s("start")) +
          "。若按自然月则为 " +
          nextReset("calendar", s("start")) +
          "。实际规则请看对应套餐。日期仅作对照，不改变预算窗口数。</p>"
        : "";
      const ok = list.filter((r) => r.ok);
      const pending = list.filter((r) => r.pending);
      const review = pending.length
        ? `<section class="conditional"><h3>需核实 · ${pending.length} 份</h3><p>以下报价的购买条件尚未确认，不计入匹配数量。</p>${pending
            .map(
              ({ p, reason }) =>
                `<div class="result"><b>${plink(p)}</b>　${priceTag(p)} · ${quota(p)}<p>${reason}</p></div>`,
            )
            .join("")}</section>`
        : "";
      result(
        `<h3>${ok.length ? "符合条件的套餐 · " + ok.length + " 份" : "没有符合条件的套餐"}</h3><p>预计扣量 ${list[0].need} GB，期间预算 ${money(m * n("b"))}。按期间付款从低到高排列。</p>` +
          boundary +
          list
            .filter((r) => !r.pending)
            .map(
              (r) =>
                `<div class="result"><b>${r.ok ? "符合" : "不适合"} · ${plink(r.p)}</b>　${priceTag(r.p)} · ${quota(r.p)}<p>${r.reason}</p>${r.paid === null ? "单包 " + money(r.first) + "，期间成本未知" : `首笔 ${money(r.first)} · 整期应付 ${money(r.paid)} · 使用期月均 ${money(r.average)} · 预算余额 ${money(r.delta)}<br>期间可用 ${r.available} GB · 预计闲置 ${+r.idle!.toFixed(3)} GB · 实用单价 ${r.unit === null ? "—" : r.unit.toFixed(3) + " 元/GB"}${r.extra ? " · 另预付 " + r.extra + " 个未用月" : ""}`}</div>`,
            )
            .join("") +
          review +
          link("/compare/", "继续比较 →"),
      );
    } else if (id === "filters") {
      const sortMode = s("sort") || "brand";
      let set = filterPlans(
        allPlans,
        s("cycle"),
        n("gb"),
        n("limit"),
        sortMode === "brand" ? "price" : sortMode,
      ).filter(
        (p) =>
          (!s("brand") || p.brandId === s("brand")) &&
          s("devices") !== "exact" &&
          (s("devices") !== "multi" || /不限|多设备/.test(p.devices)) &&
          s("evidence") !== "tested",
      );
      if (sortMode === "brand") {
        set.sort(
          (a, b) =>
            (brandRank.get(a.brandId) ?? 99) -
              (brandRank.get(b.brandId) ?? 99) || a.price - b.price,
        );
        const brandCount = new Set(set.map((p) => p.brandId)).size;
        result(
          `<p>共 ${brandCount} 家品牌 · ${set.length} 条套餐（按 34 家品牌顺序完整归拢）</p>` +
            (has("compact") && set.length
              ? set
                  .map(
                    (p) =>
                      `<div class="result"><strong>${p.brand}</strong> · ${plink(p)} · ${priceTag(p)} · ${quota(p)}<br>月均 ${money(monthly(p))} · ${perGB(p).toFixed(3)} 元/GB · ${reset(p)} · ${p.devices}</div>`,
                  )
                  .join("")
              : brandGroupedTables(set)),
        );
      } else {
        set.sort(
          (a, b) =>
            Number(b.brandId === "kexinyun") - Number(a.brandId === "kexinyun"),
        );
        const visible = set.slice(0, limit);
        result(
          `<p>共 ${set.length} 条 · 已显示 ${visible.length} 条</p>` +
            (has("compact") && set.length
              ? visible
                  .map(
                    (p) =>
                      `<div class="result"><strong>${p.brand}</strong> · ${plink(p)} · ${priceTag(p)} · ${quota(p)}<br>月均 ${money(monthly(p))} · ${perGB(p).toFixed(3)} 元/GB · ${reset(p)} · ${p.devices}</div>`,
                  )
                  .join("")
              : planTable(visible)) +
            (set.length > limit
              ? '<button class="pill" type="button" data-more>显示更多套餐 ↓</button>'
              : ""),
        );
        const more = out.querySelector<HTMLButtonElement>("[data-more]");
        if (more)
          more.onclick = () => {
            const i = limit;
            limit += 20;
            run();
            out.querySelectorAll("a")[i]?.focus();
          };
      }
    } else if (id === "compare") {
      f.querySelectorAll<HTMLElement>("[data-choose]").forEach(
        (el) =>
          (el.hidden =
            el.dataset.choose !== s("brand") &&
            !el.querySelector("input")!.checked),
      );
      let set = allPlans.filter((_, i) => has("p" + i));
      if (set.length < 2 || set.length > 4) {
        history.replaceState(null, "", location.pathname);
        result('<p role="alert">请选择 2 至 4 个套餐。</p>');
        return;
      }
      const hash = "#plans=" + set.map((p) => p.id).join(",");
      history.replaceState(null, "", hash);
      result(
        table(
          ["对照项", ...set.map(plink)],
          [
            ["品牌", (p: Plan) => p.brand],
            ["实际付款", priceTag],
            ["月均", (p: Plan) => money(monthly(p))],
            ["额度", quota],
            ["刷新", reset],
            ["元 / GB", (p: Plan) => perGB(p).toFixed(3)],
            ["设备", (p: Plan) => p.devices],
            ["来源", (p: Plan) => p.status],
          ].map(([title, fn]) => [title, ...set.map(fn as any)]),
        ) +
          `<label>分享链接，点击选中<input readonly value="${esc(location.href)}"></label><p>以各品牌资料标价计算，优惠码未抵扣。一次性包的额度为总量。设备台数尚未核实。</p>`,
      );
      out.querySelector("input")!.onclick = (e) =>
        (e.target as HTMLInputElement).select();
      emit("compare_complete");
    } else if (id === "traffic") {
      let gb =
          n("days") *
            (n("hours") * n("rate") * 0.45 + (n("web") + n("work")) / 1000) +
          n("files"),
        r = n("range") / 100;
      result(
        `<h3>每月约 ${gb.toFixed(2)} GB</h3>波动区间 ${(gb * (1 - r)).toFixed(2)} 至 ${(gb * (1 + r)).toFixed(2)} GB。视频用量按 Mbps × 小时 × 0.45 换算，未计协议开销与倍率。区间为自设波动假设。`,
      );
    } else if (id === "cost-per-gb") {
      result(
        `<h3>${perGB(p).toFixed(4)} 元 / GB</h3>${money(p.price)} ÷ ${p.gb * (cycle(p) === "年" ? 12 : 1)} GB，假设每期用满，未计倍率。`,
      );
    } else if (id === "idle") {
      let cap = has("custom") ? n("cap") : p.gb * (cycle(p) === "年" ? 12 : 1),
        u = usage(has("custom") ? n("price") : p.price, cap, n("used"));
      result(
        bars(
          "整期额度利用率",
          [[has("custom") ? "自定义" : p.name, u.ratio * 100]],
          "%",
          "总额度 " +
            cap +
            " GB，闲置 " +
            u.idle +
            " GB，按比例分摊 " +
            money(u.waste) +
            "。实际单价 " +
            (u.unit === null
              ? "无用量，无法计算"
              : u.unit.toFixed(4) + " 元/GB") +
            "。年付按各期均未超额计算。",
          "品牌额度与输入假设",
        ),
      );
    } else if (id === "annual-vs-monthly") {
      let q = plans.find((p) => p.id === s("other"))!,
        a = estimate(p, 1, m, 1000),
        b = estimate(q, 1, m, 1000);
      result(
        table(
          ["套餐", "额度", "首付", "总额", "实际月均"],
          [a, b].map((r) => [
            r.p.name,
            quota(r.p),
            money(r.first),
            money(r.paid),
            money(r.average),
          ]),
        ) +
          `<p>年付会多预付 ${a.extra} 个月。两档额度不同，先确认需求能否由较小档覆盖。</p>` +
          stairs(m, q.price),
      );
    } else if (id === "pay-as-you-go") {
      result(
        `<h3>约 ${+(n("amount") / d).toFixed(3)} 个月</h3>总量除以月扣量。用量翻倍时约 ${+(n("amount") / d / 2).toFixed(3)} 个月。未计到期、账户限制和服务中止风险。`,
      );
    } else if (id === "client-selector") {
      let set = clients.filter(
        (c) =>
          c.systems.includes(s("os")) &&
          (!s("format") || c.format === s("format")) &&
          (!s("kind") || c.type.includes(s("kind"))) &&
          (!has("active") || c.version),
      );
      result(
        set
          .map(
            (c) =>
              `<p>${link("/clients/" + c.id + "/", c.name)} · ${c.status}<br>${c.scenario}</p>`,
          )
          .join("") || none,
      );
      if (set.length)
        out.insertAdjacentHTML(
          "beforeend",
          "<small>按常见配置类型初筛，具体订阅兼容性需另核。</small>",
        );
    }
  };
  function refresh() {
    if (!f.checkValidity()) {
      out.innerHTML = '<p role="alert">请按字段要求输入有效数值。</p>';
      return;
    }
    try {
      run();
    } catch (e) {
      out.textContent = (e as Error).message;
    }
  }
  f.addEventListener("focusin", () => emit("calculator_start"), { once: true });
  f.onsubmit = (e) => {
    e.preventDefault();
    refresh();
    emit("calculator_complete");
    out.scrollIntoView({ block: "nearest" });
  };
  f.oninput = (event) => {
    if (
      (event.target as HTMLInputElement).name === "brand" &&
      location.hash.startsWith("#brand=")
    )
      history.replaceState(null, "", location.pathname);
    limit = f.dataset.compact === "true" ? 6 : 20;
    out.innerHTML = "";
    if (id === "filters" || id === "compare") {
      refresh();
      if (id === "compare") emit("compare_add");
    }
  };
  f.onreset = () => {
    limit = f.dataset.compact === "true" ? 6 : 20;
    if (location.hash.startsWith("#brand="))
      history.replaceState(null, "", location.pathname);
    out.innerHTML = "";
    if (id === "compare") history.replaceState(null, "", location.pathname);
    if (["filters", "compare"].includes(id)) setTimeout(refresh);
  };
  f.querySelectorAll<HTMLButtonElement>("[data-set-field]").forEach((btn) => {
    btn.onclick = () => {
      const name = btn.dataset.setField!,
        val = btn.dataset.setVal!;
      const input = f.elements.namedItem(name) as HTMLInputElement | null;
      if (!input) return;
      input.value = val;
      f.querySelectorAll<HTMLButtonElement>(
        `[data-set-field="${name}"]`,
      ).forEach((b) => b.classList.toggle("active", b === btn));
      refresh();
    };
  });
  // The default HTML state must be safe before hydration and if the bundle fails.
  f.querySelector<HTMLFieldSetElement>("fieldset")!.disabled = false;
  f.querySelector<HTMLElement>(".js-required")!.hidden = true;
  if (id === "compare") {
    if (location.hash.startsWith("#plans="))
      allPlans.forEach(
        (p, i) =>
          (f.elements["p" + i].checked = location.hash
            .slice(7)
            .split(",")
            .includes(p.id)),
      );
    refresh();
  }
  if (id === "filters") {
    if (innerWidth < 680) f.elements["compact"].checked = true;
    refresh();
  }
});
if (innerWidth <= 990) document.querySelector(".toc")?.removeAttribute("open");
const search = $("#query") as HTMLInputElement;
if (search) {
  fetch("/search.json")
    .then((r) => r.json())
    .then((items: SearchItem[]) => {
      const lookup = buildSearch(items);
      const filter = () => {
        const list = lookup(search.value);
        $("#matches")!.innerHTML =
          list
            .map(
              (item) =>
                "<p>" +
                link(item.url, esc(item.title)) +
                "<br>" +
                esc(item.desc) +
                "</p>",
            )
            .join("") || "没有找到相关内容，请缩短关键词。";
        emit("site_search");
      };
      search.oninput = filter;
      filter();
    })
    .catch(
      () => ($("#matches")!.textContent = "暂时无法读取索引，请查看网站地图。"),
    );
}
const brandQuery = $("#brand-query") as HTMLInputElement;
if (brandQuery) {
  const listEl = $(".postcards.brand-list");
  if (listEl) {
    const rest = Array.from(
      listEl.querySelectorAll<HTMLElement>(".postcard:not(.top-brand)"),
    );
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    rest.forEach((card, i) => {
      const badge = card.querySelector(".brand-num");
      if (badge) badge.textContent = String(i + 6).padStart(2, "0");
      listEl.appendChild(card);
    });
  }
  const kind = $("#kind") as HTMLSelectElement,
    route = $("#routes") as HTMLSelectElement;
  const cards = document.querySelectorAll<HTMLElement>(".postcard");
  const norm = (x: string) =>
    x.normalize("NFKC").replace(/\s/g, "").toLowerCase();
  function applyFilters(fromButton = false) {
    let count = 0;
    cards.forEach((card) => {
      card.hidden =
        !norm(card.dataset.key!).includes(norm(brandQuery.value)) ||
        (kind.value !== "" && kind.value !== card.dataset.deal) ||
        !card.dataset.route!.includes(route.value);
      if (!card.hidden) count++;
    });
    const tags = [
      brandQuery.value.trim() && `关键词「${brandQuery.value.trim()}」`,
      kind.value && kind.options[kind.selectedIndex].text,
      route.value && `线路 ${route.value}`,
    ].filter(Boolean);
    const status = $("#brand-count")!;
    status.textContent = count
      ? `${tags.length ? `已筛选出 ${count} 家（${tags.join(" · ")}）` : `共 ${count} 家 · 排列顺序不代表评分`}`
      : "没找到匹配品牌，请更换名称或清空筛选。";
    if (fromButton) {
      status.classList.remove("flash");
      void status.offsetWidth;
      status.classList.add("flash");
      status.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  }
  kind.onchange = route.onchange = brandQuery.oninput = () => applyFilters(false);
  $("#apply-brands")!.onclick = () => applyFilters(true);
  brandQuery.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      applyFilters(true);
    }
  };
  $("#clear-brands")!.onclick = () => {
    kind.value = route.value = brandQuery.value = "";
    applyFilters(false);
    brandQuery.focus();
  };
  applyFilters(false);
}
document.querySelectorAll<HTMLButtonElement>(".copy-code").forEach((button) => {
  button.onclick = async () => {
    const box = button.closest(".voucher")!,
      code = box.querySelector("code")!,
      status = box.querySelector("[role=status]")!;
    try {
      await navigator.clipboard.writeText(code.textContent!.trim());
      status.textContent = "已复制 " + code.textContent;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      status.textContent = "请手动复制选中的优惠码";
    }
  };
});
const sections = document.querySelectorAll(".body h2[id]");
if (sections.length) {
  const marker = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          $(".toc .current")?.classList.remove("current");
          $('.toc a[href="#' + entry.target.id + '"]')?.classList.add(
            "current",
          );
        }
    },
    { rootMargin: "-10% 0px -65%" },
  );
  sections.forEach((h) => marker.observe(h));
}
