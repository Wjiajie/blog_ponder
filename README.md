# jiajie

记录个人思考、生活日志和技术栈。线上地址：<https://www.jiajiewu.top>

基于 [落纸之间（Interleaf）](https://github.com/DRAG0NM/astro-theme-interleaf) 主题构建，该主题又基于 [Retypeset](https://github.com/radishzzz/astro-theme-retypeset)。主题版权与许可见 [LICENSE](LICENSE) 和 [NOTICE.md](NOTICE.md)。

## 本地开发

```bash
pnpm install
pnpm dev
```

## 写文章

手机写作可使用独立的 [文章管理后台](admin/README.md)。首次部署请填写自己的仓库、文章分支和站点地址，配置登录后再将 `src/config.ts` 的 `adminUrl` 改为自己的 Worker 地址。

```bash
pnpm new-post my-post
```

然后编辑 `src/content/posts/my-post.md`。站点配置在 `src/config.ts`。

## 部署迁移进度（Vercel → Cloudflare Pages，未完成）

> 当前状态：**仓库侧配置已就绪，云端平台接入与 DNS 切流尚未完成**（待后续在本地电脑处理）。

### 已完成

- [x] 移除 Vercel 配置（`vercel.json`、`.vercelignore`）
- [x] 新增 Cloudflare Pages 配置：`public/_redirects`（旧 `/blog`、`/feeds`、`/projects` 301 与 `/admin` 302 跳转）、`public/_headers`（`/_astro/*`、`/fonts/*` 不可变长缓存）、`.node-version`（锁定 Node 22）
- [x] 中文字体切换为自托管思源宋体（`@fontsource-variable/noto-serif-sc`），清理旧 `EarlySummer` 字体并修复中文标点字族
- [x] 更新 `src/content/about/about-zh.md` 与 `AGENTS.md`，本地 `pnpm build` 及亮/暗色、手机端预览验证通过

### TODO（待控制台与本地处理）

- [ ] **创建 Cloudflare Pages 项目**：Cloudflare Dashboard → Workers & Pages → Pages → Connect to Git 绑定 `Wjiajie/blog_ponder`，生产分支 `fde-journey`，构建命令 `pnpm run build`（若镜像 pnpm 低于 10.33 则用 `npx -y pnpm@10.33.0 run build`），输出目录 `dist`
- [ ] **校验预览站**：访问生成的 `*.pages.dev` 预览地址，核对首页、文章页思源宋体显示以及 `/blog/:slug/` → `/posts/:slug/` 301 跳转
- [ ] **绑定自定义域名与切换 DNS**：在 Cloudflare Pages 的 Custom domains 绑定 `www.jiajiewu.top` 与 `jiajiewu.top`；建议将域名 NS 从阿里云迁至 Cloudflare（自动支持根域名 CNAME Flattening 与 HTTPS，并配一条 `jiajiewu.top/*` → `https://www.jiajiewu.top/$1` 的 301 规则），或在阿里云 DNS 中将 `www` 改指 `<project>.pages.dev` 并**删除已在中国大陆不可达的根域名 A 记录 `76.76.21.21`**
- [ ] **下线 Vercel 项目**：确认 `www.jiajiewu.top` 与 `jiajiewu.top` 已由 Cloudflare Pages 正常接管后，在 Vercel 控制台断开 Git 仓库连接或删除 `blog-ponder` 项目
- [ ] **复测国内连通性并清理备注**：DNS 生效后复测中国大陆访问情况，确认无误后删去本节迁移备注
