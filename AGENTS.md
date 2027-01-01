# AGENTS.md — blog_ponder

> **Project type**: Astro 6 + UnoCSS 静态博客，主题为 [落纸之间 Interleaf](https://github.com/DRAG0NM/astro-theme-interleaf)（基于 Retypeset）
> **Production branch**: `fde-journey`（Cloudflare Pages 项目 `blog-ponder`，域名 `www.jiajiewu.top`）
> **Last updated**: 2026-12-22

---

## Build / dev commands

```bash
pnpm install
pnpm dev       # http://localhost:4321
pnpm build     # astro check + astro build + LQIP，输出 dist/
pnpm preview
pnpm new-post <文件名>   # 在 src/content/posts/ 新建文章
```

包管理器：**pnpm 10.33+**（`package.json` 的 `engines` 会拒绝更低版本；本机版本不够时用 `npx -y pnpm@10.33.0 <命令>`）。
Node：22.12+（根目录 `.node-version` 锁定 Node 22）。Cloudflare Pages 构建命令 `pnpm run build`，输出目录 `dist`，重定向与缓存头分别写在 `public/_redirects` 和 `public/_headers`。

---

## 站点定位

只记录三类内容：**个人思考、生活日志、技术栈**。不要再加热点日报、项目集、路线图之类的栏目。

设计方向沿用主题本身：和纸底色、分层墨色、克制的朱红、大量留白，中文字体使用自托管的思源宋体（`@fontsource/noto-serif-sc`，静态字重 `400` / `600`）。改样式前先确认是否真的需要——主题的默认值就是想要的效果。

---

## 文件结构

```
src/config.ts              # ★ 站点信息、配色、社交链接、语言（唯一配置入口）
src/content/posts/         # 文章（md/mdx）
src/content/about/about-zh.md  # 关于页
src/i18n/ui.ts             # 导航等界面文案（只用 zh 一段）
public/blog/<slug>/        # 文章图片，Markdown 里用 /blog/<slug>/xxx.png 引用
public/icons/og-logo.png   # OG 图片里的 logo
public/_redirects          # Cloudflare Pages 301/302 重定向规则
public/_headers            # Cloudflare Pages 静态资源缓存头
```

### 文章 frontmatter

```yaml
---
title: 标题            # 必填
published: 2026-11-12  # 必填，不加引号
description: 摘要       # 可选，不写会自动截取正文
tags: [思考]            # 可选
draft: true            # 可选
abbrlink: my-post      # 可选，决定 URL /posts/<abbrlink>/，只能用小写字母、数字、连字符
---
```

迁移来的旧文章都设置了 `abbrlink` = 原文件名，以保持 URL 稳定；`public/_redirects` 把旧的 `/blog/<slug>/` 301 到 `/posts/<slug>/`。

---

## Workflow notes

- 功能分支从 `fde-journey` 拉，合并回 `fde-journey` 即上线。
- commit message 用中文：`<type>(<scope>): <description>`（feat/fix/chore/docs/style/refactor）。
- **禁止 `git add .` / `git add -A`**，按路径精确添加。
- 提交前至少跑一次 `pnpm build`；改样式时用浏览器看一下亮/暗两种模式和手机宽度。

## Avoid

- 不要开启 `moreLocales` 多语言（只写中文）。
- 不要恢复 `simple-git-hooks`：它会装一个依赖 corepack 的 pre-commit 钩子，本机没有 corepack，提交会失败。
- 不要加回主题的 `update-theme` 脚本：它合并的是上游 Retypeset，不是落纸之间。
