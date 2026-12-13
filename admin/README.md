# 手机写作与文章管理

这是一个可单独复制的 Cloudflare Worker。Sveltia CMS 负责编辑 Markdown，Additions 负责账号、会话和 GitHub App 授权。博客仍由原来的静态站点托管服务构建。手机和电脑都可以用浏览器登录，不需要把访问令牌放进静态站点。

## 先检查文章格式

默认按这个 Astro 博客的目录组织文章，在目标仓库中准备 `src/content/posts/`。若要管理其他格式的文章，请先调整 `config.js` 的目录、字段、预览路径和图片目录，并同步调整 `editor.js` 的固定链接保护和 `writing.js` 的字段选择器。建议先用测试仓库验证。

示例文件 `src/content/posts/hello-world.md` 如下。

```markdown
---
title: 第一篇文章
published: 2026-01-01
abbrlink: hello-world
draft: true
---

这里是正文。
```

文件名应和 `abbrlink` 一致，只使用小写字母、数字和连字符。保存时会检查已有文章的链接。默认预览路径为 `/posts/hello-world/`，图片保存在 `public/blog/hello-world/`，通过 `/blog/hello-world/` 引用。只管理 Markdown 文件，不处理带组件的 MDX。

## 独立部署

使用 Node.js 22.12+、pnpm 10.33、Cloudflare Workers 和一个可以安装 GitHub App 的仓库。以下命令在 `admin/` 目录内执行，无需安装父目录的博客依赖。

```sh
pnpm install --frozen-lockfile
node -e "require('node:fs').copyFileSync('site.example.json','site.local.json',1)"
```

编辑 `site.local.json`，设置下面三个公开值。此文件已被 Git 忽略，但这三个值会进入浏览器代码。

| 字段 | 填写内容 |
| --- | --- |
| `repo` | GitHub 仓库，格式为 `owner/repository` |
| `branch` | 已存在的文章分支。若要自动上线，需与静态站点的生产分支一致 |
| `siteUrl` | 读者访问博客的 HTTPS 地址 |

修改 `wrangler.jsonc` 中的 `name`，为自己的 Worker 使用独立名称。后续更新保持这个名称、Durable Object 绑定及迁移记录不变。

```sh
pnpm build
pnpm run check
pnpm exec wrangler login
pnpm exec wrangler whoami
```

确认当前 Cloudflare 账号后，用密码管理器生成独立的 64 位随机十六进制字符，保存为管理员恢复密钥。在当前目录新建已忽略的 `.env.bootstrap`，仅写一行 `ADMIN_SECRET=实际密钥`。不要把它用作登录密码，不要写进站点配置、截图、日志或 Git。首次部署时一起上传。

```sh
pnpm run deploy --secrets-file .env.bootstrap
```

确认部署成功并备份密钥后，删除临时的 `.env.bootstrap`。以后发布同一 Worker 时使用 `pnpm run deploy`。仓库中附带的 pnpm 补丁会把 GitHub App 显示名中的下划线替换为连字符，原仓库名保持不变。

## 只开放给自己

1. 在准备长期使用的 Worker HTTPS 地址打开登录页，选择「使用管理员密钥」，创建唯一的管理员并设置独立密码。密钥可用于恢复管理员访问权，平时用用户名和密码登录。
2. 连接 GitHub，安装应用时只选择目标仓库。确认「用户」只有自己的账号，关闭其他登录方式，保持注册规则为空。仅允许自己的后台域名。域名白名单限制请求来源，无法代替账号认证。
3. 在无痕窗口打开后台。访客应只能看到登录表单，没有文章管理操作。若连登录表单也要隐藏，可另配 Cloudflare Access，同时检查其他域名是否仍能直接访问。
4. 如果复用整个博客，将 `src/config.ts` 中的 `adminUrl` 改为自己的 Worker 地址并重新构建博客。写作图标和 `/admin/` 跳转都会使用该地址。若只复制后台，在自己的博客加一个普通链接即可。
5. 登录后在测试仓库试写，核对目标分支、图片、构建和正式站。不要给应用授权不相关的仓库。请注意仓库级权限不局限于编辑器中配置的目录。

公开仓库的草稿、图片和提交历史也对外可见。`draft: true` 仅供博客构建时过滤。未提交文字的自动备份留在当前浏览器。若有隐私要求，请先确认仓库和托管平台的可见性。

## 写作和测试

- 标题按回车进入正文。正文默认使用 Markdown 源码模式，工具栏可切换富文本和预览。含 HTML、公式或自定义指令的旧文章建议保留源码模式。
- 点「发布设置」填写或自动生成固定链接，先确定链接再上传图片。「回到正文」会恢复编辑位置。保存和删除会产生 Git 提交。
- 本地测试需安装 Chrome。下方命令生成独立的本地测试密钥，已有 `.dev.vars` 时跳过第一行。保持服务运行，在另一个终端进入同一目录执行 `pnpm test`。测试使用浏览器临时存储中的虚构文章，不写入 GitHub。手动使用「使用本地仓库」时，编辑器会修改你选中的真实目录。

```sh
node -e "require('node:fs').writeFileSync('.dev.vars','ADMIN_SECRET='+require('node:crypto').randomBytes(32).toString('hex'),{flag:'wx'})"
pnpm dev
```

更多说明见 [Additions 初始化](https://sveltiacms.app/docs/additions/setup) 和 [账号与登录管理](https://sveltiacms.app/docs/additions/administration)。
