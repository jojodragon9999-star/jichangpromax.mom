import assert from "node:assert/strict";
import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const before = process.argv.includes("--before");
const dest = "private/audit-reports/navigation";
fs.mkdirSync(dest, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const cases = [];
try {
  for (const width of before ? [1280] : [1280, 1024, 1440, 768, 390, 360]) {
    const page = await browser.newPage({
      viewport: { width, height: 820 },
      reducedMotion: "reduce",
    });
    await page.goto(base + "/pricing/");
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo(
        0,
        Math.round(
          (document.documentElement.scrollHeight - innerHeight) * 0.92,
        ),
      );
    });
    await page.waitForFunction(
      () =>
        document.body.classList.contains("down") &&
        document.querySelector("#progress").getBoundingClientRect().width >
          innerWidth * 0.86,
    );
    if (width <= 990) await page.locator(".hamb").click();
    for (const idx of before ? [2] : [2, 0, 1, 3, 4]) {
      const button = page.locator(".expand").nth(idx);
      await button.focus();
      await page.keyboard.press("Enter");
      const menu = page.locator(".drop.open");
      await menu.waitFor();
      const layer = width > 990 ? menu : page.locator("#nav");
      const box = await layer.boundingBox(),
        bar = await page.locator("#progress").boundingBox();
      const left = Math.ceil(box.x + 16),
        right = Math.floor(Math.min(bar.width - 4, box.x + box.width - 16));
      assert.ok(right > left);
      const shot = await page.screenshot();
      if (idx === 2)
        await sharp(shot)
          .extract({
            left: 0,
            top: 0,
            width,
            height: Math.min(810, Math.ceil(box.y + box.height + 18)),
          })
          .png()
          .toFile(
            dest + "/" + (before ? "before-" : "after-") + width + ".png",
          );
      const { data, info } = await sharp(shot)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      let pink = 0;
      for (let y = Math.ceil(bar.y); y < Math.floor(bar.y + bar.height); y++)
        for (let x = left; x < right; x++) {
          const i = (y * info.width + x) * 3;
          if (
            data[i] > 216 &&
            data[i + 1] < 105 &&
            data[i + 2] > 85 &&
            data[i + 2] < 175
          )
            pink++;
        }
      const hit = await page.evaluate(
        ({ x, y }) => !!document.elementFromPoint(x, y)?.closest("#nav"),
        { x: left + 2, y: bar.y + 1 },
      );
      cases.push({ width, idx, pink, hit });
      if (!before) {
        assert.equal(pink, 0);
        assert.ok(hit);
        assert.ok(box.x >= 0 && box.x + box.width <= width);
      }
      await page.keyboard.press("Escape");
      assert.equal(await button.getAttribute("aria-expanded"), "false");
    }
    await page.close();
  }
} finally {
  await browser.close();
  fs.writeFileSync(
    dest + "/" + (before ? "before" : "after") + ".json",
    JSON.stringify(cases, null, 2),
  );
  console.log(
    cases.length,
    cases.filter((r) => r.pink || !r.hit),
  );
}
