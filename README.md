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
