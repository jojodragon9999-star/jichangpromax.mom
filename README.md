# 机场promax · Pink Post Club

面向 Cloudflare Pages 的 Astro 静态站点。规范域名为 https://jichangpromax.mom/ 。仓库仅保存网站源码、页面使用的数据、资产、依赖锁和测试。原始清单、研究底稿和审计输出不随仓库发布。

## 从 GitHub 接入 Cloudflare Pages

在 Cloudflare 的 Workers 和 Pages 中选择创建 Pages 项目，导入此 GitHub 仓库。保存并部署会触发首次上线。需要控制上线时间时，先保留仓库，等准备好再接入。

| 设置 | 值 |
| --- | --- |
| 生产分支 | main |
| 框架预设 | Astro 或手动填写 |
| 根目录 | 留空，使用仓库根目录 |
| 构建命令 | `npm run build` |
| 构建输出目录 | `dist` |
| 环境变量 | `NODE_VERSION=24.22.3` |

无需填写 Workers 部署命令、GitHub 令牌或 Cloudflare API 密钥。Pages 在接入 Git 后通常会自动部署后续提交。如需逐次手动发布，可在项目的分支部署设置里关闭生产分支自动部署，并按需关闭预览分支部署。自定义域名须由站点所有者另行绑定。

默认使用本仓库的 .node-version。构建脚本依赖 Node 24 对 TypeScript 的原生支持。main 构建开放常规页面索引，站内搜索、隐私、HTML 站点地图和 404 仍为 noindex。其他 Pages 分支构建禁抓并设置 noindex。禁止索引不能代替访问控制。根目录的 404.html 供 Pages 在未匹配路径时返回，_headers 配置静态资源缓存和安全头。

## 开发与检查

~~~sh
npm ci
npm run dev
npm test
npm run check
npm run build
npm run preview
~~~

本地预览监听 127.0.0.1 的 3000 端口，响应头始终禁止索引。另开终端运行 `npm run e2e`，默认使用 /usr/bin/chromium，可通过 CHROMIUM 和 BASE_URL 指定浏览器可执行文件及测试地址。需要生成禁索引副本时用 `npm run build:preview`。本地直接运行 `npm run build` 会生成正式静态文件，命令自身不会发布。

## 更新内容

- 修改 src/content 和 src/essays 中的正文，在 src/lib/pages.ts 维护页面关系，在 src/data/revisions.json 记录确有依据的修订。
- src/data/catalog.json 包含品牌、展示报价、优惠码和注册入口。src/data/comparison.json 维护可计算套餐。主推品牌价格按时间追加至 src/data/snapshots.json，商业资料见 src/data/commercial.json。调整主推入口要同步核对目录、数据校验规则和测试。
- 新品牌需要唯一编号和来源。未能确认价格或周期的项目填写 reason，并排除出计算数据。更新时复核 src/lib/conditions.ts 中的购买限制。构建将比较展示与计算数据，检查页面、内链、标题、检索及索引设置。
- 仅发布 dist 内的内容。保留 public 下的字体许可文件。部署前核对域名、商业披露、报价、优惠券适用性及第三方入口。
