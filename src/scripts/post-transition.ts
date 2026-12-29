// Dynamically assign view-transition-name only to the post being navigated
// to/from, avoiding 50+ inline <style> blocks in the initial list HTML.

function extractPostSlug(pathname: string): string | null {
  const match = pathname.match(/\/posts\/([^/]+)\/?$/)
  if (!match) {
    return null
  }
  try {
    return decodeURIComponent(match[1])
  }
  catch {
    return match[1]
  }
}

function applyPostTransitionNames(doc: Document, slug: string) {
  const isMobile = window.innerWidth < 1024
  doc.querySelectorAll<HTMLElement>('[data-vt-slug]').forEach((el) => {
    if (el.dataset.vtSlug !== slug) {
      return
    }
    const name = el.dataset.vtName
    if (!name) {
      return
    }
    if (name.startsWith('time-') && !isMobile) {
      return
    }
    el.style.setProperty('view-transition-name', name)
  })
}

function clearPostTransitionNames(doc: Document) {
  doc.querySelectorAll<HTMLElement>('[data-vt-name]').forEach((el) => {
    el.style.removeProperty('view-transition-name')
  })
}

document.addEventListener('astro:before-preparation', (e) => {
  if (
    document.documentElement.classList.contains('reduce-motion')
    || document.documentElement.hasAttribute('data-theme-changing')
  ) {
    return
  }

  const slug = extractPostSlug(e.to.pathname)
  if (!slug) {
    return
  }

  applyPostTransitionNames(document, slug)
})

document.addEventListener('astro:before-swap', (e) => {
  const doc = e.newDocument
  if (
    doc.documentElement.classList.contains('reduce-motion')
    || doc.documentElement.hasAttribute('data-lang-arrived')
  ) {
    clearPostTransitionNames(document)
    return
  }

  const fromSlug = extractPostSlug(e.from.pathname)
  if (fromSlug) {
    applyPostTransitionNames(doc, fromSlug)
  }

  const release = () => {
    clearPostTransitionNames(document)
  }
  e.viewTransition.finished.then(release, release)
})

document.addEventListener('astro:after-swap', () => {
  clearPostTransitionNames(document)
})

export {}
