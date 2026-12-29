import { execFileSync } from "node:child_process";
import fs from "node:fs";
import assert from "node:assert/strict";
import { load } from "cheerio";

const { CF_PAGES, CF_PAGES_BRANCH } = process.env;
const preview =
  process.argv.includes("--preview") ||
  ((CF_PAGES === "1" || !!CF_PAGES_BRANCH) && CF_PAGES_BRANCH !== "main");
process.env.POST_MODE = preview ? "preview" : "production";
process.env.ASTRO_TELEMETRY_DISABLED = "1";
console.log("Cloudflare Pages:", process.env.POST_MODE);
for (const command of [
  ["node_modules/astro/astro.js", "build"],
  ["scripts/audit.mjs"],
]) {
  execFileSync(process.execPath, command, { stdio: "inherit" });
}
const headers = [
  "/*",
  "  X-Content-Type-Options: nosniff",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "  X-Frame-Options: SAMEORIGIN",
  ...(preview ? ["  X-Robots-Tag: noindex, nofollow"] : []),
  "/_astro/*",
  "  Cache-Control: public, max-age=31536000, immutable",
  "",
];
fs.writeFileSync("dist/_headers", headers.join("\n"));
const files = fs.readdirSync("dist", { recursive: true });
assert(
  !files.some((f) =>
    /(^|\/)(\.|private\/|reports\/|src\/|node_modules\/)|\.map$/.test(f),
  ),
);
for (const f of [
  "404.html",
  "index.html",
  "brands/index.html",
  "search.json",
  "sitemap.xml",
  "rss.xml",
  "robots.txt",
]) {
  assert(files.includes(f), f);
}
const html = files.filter((f) => f.endsWith(".html"));
let indexable = 0;
for (const f of html) {
  const $ = load(fs.readFileSync("dist/" + f, "utf8"));
  const noindex = /noindex/.test($("meta[name=robots]").attr("content"));
  assert.equal(
    noindex,
    preview ||
      [
        "404.html",
        "search/index.html",
        "privacy/index.html",
        "sitemap/index.html",
      ].includes(f),
    f,
  );
  if (!noindex) indexable++;
}
assert.equal(
  fs.readFileSync("dist/robots.txt", "utf8").includes("Disallow: /"),
  preview,
);
console.log({ html: html.length, indexable });
