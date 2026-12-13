// Leave input, selection, undo and IME composition to Sveltia's two native editors.
function addWritingTools(pane, toolbar, body) {
  const scroller = body.parentElement
  const count = document.createElement('span')
  count.className = 'writing-count'
  count.title = '非空白字符数，源码模式包含 Markdown 标记'
  const jump = document.createElement('button')
  jump.type = 'button'
  jump.className = 'writing-jump'
  toolbar.querySelector('.spacer').after(count, jump)

  const source = body.querySelector('textarea')
  const rich = body.querySelector('[contenteditable]')
  const activeEditor = () => source.getAttribute('aria-hidden') === 'false' ? source : rich
  let timer
  function updateCount() {
    const editor = activeEditor()
    const text = editor.value ?? editor.textContent
    let length = 0
    for (const char of text) {
      if (/\S/u.test(char))
        length++
    }
    count.textContent = `${length.toLocaleString('zh-CN')} 字`
  }
  // Also handle restores, toolbar edits, and mode changes that don't fire an input event.
  const changes = new MutationObserver(() => {
    clearTimeout(timer)
    timer = setTimeout(updateCount, 160)
  })
  changes.observe(body, { childList: true, subtree: true, characterData: true, attributeFilter: ['aria-hidden'] })
  updateCount()

  const settings = pane.querySelector('[data-key-path="abbrlink"]')
  let writingPosition = 0
  const inSettings = () => body.getBoundingClientRect().bottom <= scroller.getBoundingClientRect().top + 60
    || scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 2
  function updateJump() {
    const label = inSettings() ? '回到正文' : '发布设置'
    if (jump.textContent !== label)
      jump.textContent = label
  }
  jump.onclick = () => {
    if (inSettings()) {
      scroller.scrollTop = writingPosition
      return
    }
    writingPosition = scroller.scrollTop
    settings.scrollIntoView({ block: 'start' })
  }
  scroller.addEventListener('scroll', updateJump, { passive: true })
  updateJump()

  const title = pane.querySelector('[data-key-path="title"] input')
  title.placeholder = '文章标题'
  title.enterKeyHint = 'next'
  function nextField(event) {
    // A composition-confirming Enter (including Safari's 229) belongs to the IME.
    if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229
      || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
      return
    }
    event.preventDefault()
    activeEditor().focus()
  }
  title.addEventListener('keydown', nextField)
  source.placeholder = '开始写作…'
  const link = settings.querySelector('input')
  link.placeholder = '例如 my-first-post'
  link.autocapitalize = 'off'
  link.spellcheck = false
  const generate = document.createElement('button')
  generate.type = 'button'
  generate.className = 'writing-jump'
  generate.textContent = '自动生成'
  generate.onclick = () => {
    if (link.value)
      return
    const date = pane.querySelector('[data-key-path="published"] input')?.value
    link.value = `${date || 'post'}-${crypto.randomUUID().slice(0, 8)}`
    link.dispatchEvent(new Event('input', { bubbles: true }))
    link.dispatchEvent(new Event('change', { bubbles: true }))
  }
  const syncLink = () => {
    generate.hidden = !!link.value
  }
  settings.querySelector('header .spacer').after(generate)
  link.addEventListener('input', syncLink)
  syncLink()

  return () => {
    changes.disconnect()
    clearTimeout(timer)
    scroller.removeEventListener('scroll', updateJump)
    title.removeEventListener('keydown', nextField)
    link.removeEventListener('input', syncLink)
    count.remove()
    jump.remove()
    generate.remove()
  }
}

export function enhanceWriting() {
  // The editor and preview are mounted on demand by the CMS router.
  let current
  let dispose
  function mount() {
    if (current?.isConnected && current.closest('[data-mode="edit"]'))
      return
    dispose?.()
    dispose = undefined
    current = undefined
    const pane = document.querySelector('[data-entry-draft-root] [data-mode="edit"]')
    const toolbar = pane?.querySelector('.header .toolbar .inner')
    const body = pane?.querySelector('.field[data-key-path="body"]')
    if (!toolbar?.querySelector('.spacer') || !body?.querySelector('textarea')
      || !body.querySelector('[contenteditable]') || !pane.querySelector('[data-key-path="title"] input')
      || !pane.querySelector('[data-key-path="abbrlink"] header .spacer')
      || !pane.querySelector('[data-key-path="abbrlink"] input')) {
      return
    }
    dispose = addWritingTools(pane, toolbar, body)
    current = body
  }
  new MutationObserver(mount).observe(document.body, { childList: true, subtree: true })
  mount()
}
