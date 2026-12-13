import { cp, readFile, rm } from 'node:fs/promises'
import { build } from 'esbuild'

// Only these public values may enter the browser bundle. Keep secrets in Wrangler.
const { repo, branch, siteUrl } = JSON.parse(await readFile('site.local.json', 'utf8'))
if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || typeof branch !== 'string' || !branch.trim())
  throw new Error('请在 site.local.json 中填写 GitHub 仓库 owner/repo 和分支。')
const site = new URL(siteUrl)
if (site.protocol !== 'https:' || site.username || site.password || site.search || site.hash)
  throw new Error('siteUrl 应为公开博客的 HTTPS 地址，不能包含凭据、参数或片段。')

await rm(new URL('./dist/', import.meta.url), { recursive: true, force: true })
await cp('static', 'dist', { recursive: true })

// Sveltia resolves fonts, codecs and Web Workers relative to its JS chunks.
await cp('node_modules/@sveltia/cms/npm/assets', 'dist/assets', {
  recursive: true,
  filter: path => !path.endsWith('.map'),
})
await build({
  tsconfig: './tsconfig.json',
  entryPoints: ['editor.js'],
  define: {
    __BLOG_REPO__: JSON.stringify(repo),
    __BLOG_BRANCH__: JSON.stringify(branch.trim()),
    __BLOG_URL__: JSON.stringify(siteUrl),
  },
  outdir: 'dist',
  chunkNames: 'chunks/[name]-[hash]',
  bundle: true,
  format: 'esm',
  splitting: true,
  minify: true,
})
