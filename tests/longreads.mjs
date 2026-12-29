import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";
import archive from "../src/data/chapter-archive.json" with { type: "json" };
const out = "private/audit-reports/";
const shots = out + "chapters/";
fs.mkdirSync(shots, { recursive: true });
const root = process.env.BASE_URL || "http://127.0.0.1:3000";
const matrix = JSON.parse(fs.readFileSync(out + "page-matrix.json"));
const results = [],
  issues = [],
  rows = [],
  seen = new Set(),
  similar = [];
const docs = new Map();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const width of [390, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => issues.push(String(e)));
    p.on("console", (e) => {
      if (e.type() === "error") issues.push(e.text());
    });
    for (const [slug, prev] of Object.entries(archive)) {
      const url = "/" + slug + "/";
      const response = await p.goto(root + url);
      assert.equal(response.status(), 200);
      await p.evaluate(() => document.fonts.ready);
      const snapshot = await p.evaluate(() => {
        const titles = Array.from(document.querySelectorAll(".body h2[id]"));
        const paragraphs = Array.from(
          document.querySelectorAll(".body > p"),
        ).filter(
          (p) =>
            p.checkVisibility({
              visibilityProperty: true,
              opacityProperty: true,
            }) && p.offsetHeight > 0,
        );
        return {
          headings: Object.fromEntries(
            titles.map((t) => [t.id, t.innerText.trim()]),
          ),
          paragraphs: paragraphs
            .map((p) => p.innerText.trim())
            .filter((t) => t && !t.includes("含推广链接")),
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      });
      assert.equal(snapshot.overflow, false);
      const old = Object.entries(prev.headings);
      for (const [id, title] of old) assert.equal(snapshot.headings[id], title);
      const added = Object.keys(snapshot.headings).filter((id) =>
        id.startsWith("study-"),
      );
      assert.ok(added.length >= 3);
      const body = [...new Set(snapshot.paragraphs)];
      const han = body.join("").match(/\p{Script=Han}/gu).length;
      assert.equal(han, matrix.find((r) => r.url === url).han);
      assert.ok(han > 10000);
      if (width === 390) {
        rows.push({
          url,
          before: prev.before,
          han,
          increase: han - prev.before,
          previousLinks: old.length,
          added: added.map((id) => snapshot.headings[id]),
          paragraphs: body.length,
        });
        docs.set(url, body);
      } else assert.deepEqual(body, docs.get(url));
      await p.locator(".revision a").focus();
      await p.keyboard.press("Enter");
      await p.waitForURL("**#study-1");
      assert.ok(p.url().endsWith("#study-1"));
      for (const id of added) {
        if (id !== added[0]) {
          const summary = p.locator(".toc summary");
          if (!(await p.locator(".toc").evaluate((el) => el.open)))
            await summary.click();
          await p.locator('.toc a[href="#' + id + '"]').click();
        }
        await p.waitForURL("**#" + id);
        assert.ok(p.url().endsWith("#" + id));
        const box = await p.locator("#" + id).boundingBox();
        assert.ok(box.y >= 50 && box.y < 550, slug + " " + id + " " + box.y);
        if (id === added[0])
          await p.screenshot({
            path: shots + slug.replace("/", "-") + "-" + width + ".jpg",
            quality: 85,
          });
      }
      results.push({ url, width, han, checked: added.length, pass: true });
    }
    await p.close();
  }
} finally {
  await browser.close();
}
assert.equal(issues.length, 0);
assert.equal(rows.length, 8);
for (const [url, body] of docs) {
  for (const para of body) {
    assert.ok(!seen.has(para));
    seen.add(para);
    const normal = para.match(/\p{Script=Han}/gu)?.join("") || "";
    if (normal.length < 40) continue;
    const grams = new Set(
      Array.from({ length: normal.length - 7 }, (_, i) =>
        normal.slice(i, i + 8),
      ),
    );
    for (const [other, data] of earlier()) {
      const overlap =
        grams.intersection(data.grams).size /
        Math.min(grams.size, data.grams.size);
      if (overlap >= 0.35) similar.push({ url, para, other, overlap });
    }
    earlier.cache.set(para, { grams });
  }
}
function earlier() {
  return (earlier.cache ??= new Map());
}
const report = {
  results,
  issues,
  rows,
  uniqueParagraphs: seen.size,
  reviewed: earlier.cache.size,
  similar,
};
fs.writeFileSync(out + "longreads.json", JSON.stringify(report, null, 2));
console.log(
  results.length,
  "passed",
  rows.map((r) => r.han),
  seen.size,
  "paragraphs",
  similar.length,
  "flagged",
);
assert.equal(similar.length, 0);
