import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const root = process.env.BASE_URL || "http://127.0.0.1:3000";
const path = "private/audit-reports/";
fs.mkdirSync(path + "screens", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const results = [],
  issues = [],
  axe = [];
const run = async (name, task) => {
  try {
    await task();
    results.push({ name, pass: true });
  } catch (e) {
    results.push({ name, pass: false, error: String(e).slice(0, 600) });
    console.log(results.at(-1));
  }
};
for (const width of [360, 390, 768, 1280, 1440, 1024, 1920]) {
  const ctx = await browser.newContext({
    viewport: { width, height: width < 700 ? 844 : 960 },
    reducedMotion: "reduce",
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(3500);
  p.on("pageerror", (e) => issues.push([p.url(), String(e)]));
  p.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("404 (Not Found)"))
      issues.push([p.url(), m.text()]);
  });
  for (const slug of [1024, 1920].includes(width)
    ? [""]
    : [
        "",
        "airport-recommendation",
        "brands/kexinyun",
        "plans",
        "tools/budget",
        "search",
        "compare",
        "guides/annual",
        "faq",
        "missing",
      ]) {
    await run(width + " " + (slug || "home"), async () => {
      let response = await p.goto(root + "/" + (slug ? slug + "/" : ""), {
        waitUntil: "load",
      });
      assert.equal(response.status(), slug === "missing" ? 404 : 200);
      await p.evaluate(() => document.fonts.ready);
      let body = await p.locator("body").innerText();
      assert.ok(body.length > 120);
      assert.equal(await p.locator("h1").count(), 1);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow",
      );
      if (!slug) {
        await p.screenshot({ path: path + "screens/home-" + width + ".png" });
        if (width < 991) await p.locator(".hamb").click();
        const drop = p.locator(".expand").first();
        await drop.focus();
        await p.keyboard.press("Enter");
        assert.equal(await drop.getAttribute("aria-expanded"), "true");
        await p.keyboard.press("Escape");
        assert.equal(await drop.getAttribute("aria-expanded"), "false");
        if (width < 991) await p.keyboard.press("Escape");
        await p.locator(".copy .pink").click();
        assert.ok(p.url().endsWith("#budget"));
        await p.locator("#budget button.pink").click();
        assert.match(await p.locator("#budget .out").innerText(), /首笔 ¥96/);
      } else if (slug === "search") {
        await p.fill("#query", "可信云 年付");
        await p.locator("#matches a").first().waitFor();
        await p.fill("#query", "zz-no-match-889");
        await p.getByText("没有找到相关内容", { exact: false }).waitFor();
        await p.fill("#query", "60gb");
        await p.locator("#matches a").first().waitFor();
      } else if (slug === "compare") {
        await p.check("[name=p2]");
        assert.ok(p.url().endsWith("standard-300"));
        await p.uncheck("[name=p0]");
        await p.reload();
        assert.equal(await p.locator(".out thead th").count(), 3);
      } else if (slug === "plans") {
        await p.selectOption("[name=brand]", "kexinyun");
        await p.selectOption("[name=cycle]", "one_time");
        assert.equal(await p.locator(".out a").count(), 1);
        assert.match(await p.locator(".out").innerText(), /50 GB 总量/);
      } else if (slug === "tools/budget") {
        await p.fill("[name=m]", "13");
        await p.click("button.pink");
        assert.match(await p.locator(".out").innerText(), /整期应付 ¥192/);
        await p.locator("#budget summary").click();
        await p.fill("[name=first]", "50");
        await p.fill("[name=start]", "2026-01-31");
        await p.click("button.pink");
        assert.match(await p.locator(".out").innerText(), /首笔超过上限/);
        assert.match(await p.locator(".out").innerText(), /2026-03-02/);
      } else if (slug === "faq") {
        await p.locator(".faq summary").first().press("Enter");
        assert.ok(await p.locator(".faq p").first().isVisible());
      } else if (slug.startsWith("brands"))
        assert.equal(
          await p.locator(".story a[rel~=sponsored]").first().getAttribute("href"),
          "https://work.kosingaff.com/#/?code=rjPHiANt",
        );
      else if (slug === "missing") assert.match(body, /迷路/);
      else assert.ok((await p.locator(".body p").count()) > 2);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "interactive overflow",
      );
      if (slug)
        await p.screenshot({
          path:
            path +
            "screens/" +
            slug.replaceAll("/", "-") +
            "-" +
            width +
            ".jpg",
          quality: 78,
        });
      if (
        width === 1280 &&
        [
          "",
          "plans",
          "tools/budget",
          "airport-recommendation",
          "compare",
        ].includes(slug)
      ) {
        const audit = await new AxeBuilder({ page: p })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        axe.push({
          slug,
          violations: audit.violations.map((v) => [
            v.id,
            v.nodes.map((n) => n.target),
          ]),
        });
      }
    });
  }
  await ctx.close();
}
const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
for (let [id, rx] of Object.entries({
  traffic: /波动区间/,
  idle: /利用率/,
  "cost-per-gb": /0.1333/,
  "annual-vs-monthly": /累计付款/,
  "pay-as-you-go": /约 10 个月/,
  "client-selector": /Verge/,
}))
  await run(id, async () => {
    await p.goto(root + "/tools/" + id + "/");
    await p.click("button.pink");
    assert.match(await p.locator(".out").innerText(), rx);
    await p.click("button.reset");
    assert.equal(await p.locator(".out").innerText(), "");
  });
const matrix = JSON.parse(fs.readFileSync(path + "page-matrix.json"));
p.on("pageerror", (e) => issues.push([p.url(), String(e)]));
for (const item of matrix)
  await run("390 smoke " + item.url, async () => {
    const r = await p.goto(root + item.url, { waitUntil: "load" });
    assert.equal(r.status(), 200);
    assert.equal(await p.title(), item.title);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow",
    );
    assert.equal(
      await p.locator("link[rel=canonical]").getAttribute("href"),
      item.canonical,
    );
    assert.equal(await p.locator("h1").count(), 1);
    assert.ok(
      await p.evaluate(() =>
        Array.from(document.images).every(
          (i) => !i.complete || i.naturalWidth > 0,
        ),
      ),
    );
    if (item.grade === "S++" || item.grade === "S+") {
      assert.ok(item.han >= (item.grade === "S++" ? 12000 : 10001));
      await p.locator(".toc summary").click();
      const a = p.locator(".toc a").last();
      const hash = await a.getAttribute("href");
      await a.click();
      await p.waitForURL("**" + hash);
      assert.ok(p.url().endsWith(hash));
    }
  });
await browser.close();
fs.writeFileSync(
  path + "browser.json",
  JSON.stringify({ results, issues, axe }, null, 2),
);
console.log(
  results.length,
  results.filter((r) => r.pass).length,
  "passed",
  issues.length,
  "errors",
  axe.map((x) => x.violations.map((y) => y[0])),
);
if (issues.length || results.some((t) => !t.pass)) process.exitCode = 1;
