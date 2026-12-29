import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve("dist");
http
  .createServer((req, res) => {
    let url;
    try {
      url = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    let file = path.resolve(root, "." + url);
    if (
      (!file.startsWith(root + "/") && file !== root) ||
      url.includes("/.") ||
      url.includes("\0")
    )
      return res.writeHead(403).end();
    if (fs.statSync(file, { throwIfNoEntry: false })?.isDirectory()) {
      if (!url.endsWith("/"))
        return res.writeHead(301, { Location: url + "/" }).end();
      file += "/index.html";
    }
    if (!fs.existsSync(file)) {
      file = root + "/404.html";
      res.statusCode = 404;
    }
    const type = {
      html: "text/html",
      css: "text/css",
      js: "text/javascript",
      webp: "image/webp",
      png: "image/png",
      svg: "image/svg+xml",
      xml: "application/xml",
      json: "application/json",
      ttf: "font/ttf",
      woff2: "font/woff2",
      ico: "image/x-icon",
    };
    res.setHeader(
      "Content-Type",
      (type[path.extname(file).slice(1)] || "text/plain") + "; charset=utf-8",
    );
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    fs.createReadStream(file)
      .on("error", () => res.end())
      .pipe(res);
  })
  .listen(Number(process.env.PORT || 3000), "127.0.0.1");
