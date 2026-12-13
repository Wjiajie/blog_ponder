import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { chromium } from 'playwright'

// Use only synthetic Markdown in browser-private storage, never a live repository.
test('手机写作、预览、设置跳转与文章增删改', async (t) => {
  const { repo } = JSON.parse(await readFile('site.local.json', 'utf8'))
  const posts = [['sample.md', '---\ntitle: 示例文章\npublished: 2025-01-01\nabbrlink: sample\n---\n\n正文。\n']]
  const names = posts.map(([name]) => name)
  const origin = 'http://127.0.0.1:8797'
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: 'zh-CN',
  })
  page.setDefaultTimeout(10000)
  await page.route('**/*', route => new URL(route.request().url()).origin === origin
    ? route.continue()
    : route.abort())
  await page.addInitScript(({ copies, repoName }) => {
    window.showDirectoryPicker = async () => {
      const mkdir = (parent, name) => parent.getDirectoryHandle(name, { create: true })
      const root = await mkdir(await navigator.storage.getDirectory(), repoName)
      await mkdir(root, '.git')
      await mkdir(await mkdir(root, 'public'), 'blog')
      const dir = await mkdir(await mkdir(await mkdir(root, 'src'), 'content'), 'posts')
      for (const [name, text] of copies) {
        const file = await dir.getFileHandle(name, { create: true })
        const stream = await file.createWritable()
        await stream.write(text)
        await stream.close()
      }
      window.testPosts = dir
      return root
    }
  }, { copies: posts, repoName: repo.split('/')[1] })

  await page.goto(origin, { waitUntil: 'domcontentloaded' })
  const button = name => page.getByRole('button', { name, exact: true })
  const text = name => page.getByText(name, { exact: true }).first()
  const title = '手机写作回归测试'
  const file = 'mobile-cms-test.md'
  assert(!names.includes(file))
  const read = () => page.evaluate(async (name) => {
    const handle = await window.testPosts.getFileHandle(name)
    return (await handle.getFile()).text()
  }, file)
  const headline = page.locator('[data-key-path="title"] input')
  const body = page.locator('[data-key-path="body"] textarea')
  const slug = page.locator('[data-key-path="abbrlink"] input')
  const scroller = page.locator('[data-mode="edit"] .content').first()
  await page.locator('input[type=password]').waitFor()
  assert.equal(await text('文章').count(), 0)
  await button('使用本地仓库').click()
  await text(String(posts.length)).waitFor()
  await text('文章').click()
  await button('创建新条目').click()
  await headline.fill(title)
  await headline.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  assert(await headline.evaluate(el => el === document.activeElement))
  await headline.press('Enter')
  assert(await body.evaluate(el => el === document.activeElement))
  const content = '正文\n\n:::note\n内容\n:::'
  await body.fill(content.repeat(100))
  await text('1,400 字').waitFor()
  await scroller.evaluate((el) => {
    el.scrollTop = 960
  })
  await button('发布设置').click()
  await button('自动生成').click()
  assert.match(await slug.inputValue(), /^\d{4}-\d\d-\d\d-[a-f0-9]{8}$/)
  await slug.fill('mobile-cms-test')
  await button('回到正文').click()
  assert.equal(await scroller.evaluate(el => el.scrollTop), 960)
  await body.fill(content)
  await button('预览').click()
  await page.locator('.entry-preview [data-key-path="title"]').waitFor()
  assert.equal(await page.locator('.entry-preview [data-key-path="abbrlink"]:visible').count(), 0)
  await button('预览').click()
  assert.equal(await body.inputValue(), content)
  await text('14 字').waitFor()
  await button('保存').click()
  await button('创建新条目').waitFor()
  const created = await read()
  assert.match(created, /^published: \d{4}-\d\d-\d\d$/m)
  assert.match(created, /^abbrlink: mobile-cms-test$/m)
  assert.doesNotMatch(created, /^pin: null$/m)
  await text(title).click()
  await headline.fill('修改标题测试')
  assert.equal(await button('自动生成').count(), 0)
  await button('保存').click()
  await button('创建新条目').waitFor()
  assert.equal(await read(), created.replace(title, '修改标题测试'))
  await text('修改标题测试').click()
  await button('显示编辑器选项').click()
  await text('删除').click()
  await button('删除').last().click()
  await button('创建新条目').waitFor()
  const remaining = await page.evaluate(() => Array.fromAsync(window.testPosts.keys()))
  assert.deepEqual(remaining.sort(), names.sort())
  t.diagnostic(`保留全部 ${names.length} 篇原文。`)
})
