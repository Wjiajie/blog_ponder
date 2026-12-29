import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { visit } from 'unist-util-visit'

const publicDir = path.resolve(process.cwd(), 'public')

function readImageDimensions(buf) {
  if (buf.length < 24) {
    return null
  }

  // PNG (IHDR chunk)
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47
    && buf[4] === 0x0D && buf[5] === 0x0A && buf[6] === 0x1A && buf[7] === 0x0A
  ) {
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    }
  }

  // WebP (RIFF....WEBP)
  if (
    buf.toString('ascii', 0, 4) === 'RIFF'
    && buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    const chunk = buf.toString('ascii', 12, 16)
    if (chunk === 'VP8X' && buf.length >= 30) {
      return {
        width: buf.readUIntLE(24, 3) + 1,
        height: buf.readUIntLE(27, 3) + 1,
      }
    }
    if (chunk === 'VP8L' && buf.length >= 25 && buf[20] === 0x2F) {
      const bits = buf.readUInt32LE(21)
      return {
        width: (bits & 0x3FFF) + 1,
        height: ((bits >> 14) & 0x3FFF) + 1,
      }
    }
    if (chunk === 'VP8 ' && buf.length >= 30) {
      return {
        width: buf.readUInt16LE(26) & 0x3FFF,
        height: buf.readUInt16LE(28) & 0x3FFF,
      }
    }
  }

  // JPEG (SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15)
  if (buf[0] === 0xFF && buf[1] === 0xD8) {
    let offset = 2
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xFF) {
        offset++
        continue
      }
      while (offset < buf.length && buf[offset] === 0xFF) {
        offset++
      }
      const marker = buf[offset++]
      if (marker === 0xD8 || marker === 0xD9 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) {
        continue
      }
      if (offset + 2 > buf.length) {
        break
      }
      const length = buf.readUInt16BE(offset)
      if (length < 2 || offset + length > buf.length) {
        break
      }
      const isSOF = (marker >= 0xC0 && marker <= 0xC3)
        || (marker >= 0xC5 && marker <= 0xC7)
        || (marker >= 0xC9 && marker <= 0xCB)
        || (marker >= 0xCD && marker <= 0xCF)
      if (isSOF && offset + 7 <= buf.length) {
        return {
          height: buf.readUInt16BE(offset + 3),
          width: buf.readUInt16BE(offset + 5),
        }
      }
      offset += length
    }
  }

  return null
}

function getLocalImageDimensions(src) {
  if (typeof src !== 'string' || !src.startsWith('/blog/')) {
    return null
  }
  const cleanSrc = src.split(/[?#]/)[0]
  let decoded
  try {
    decoded = decodeURIComponent(cleanSrc)
  }
  catch {
    return null
  }
  const filePath = path.resolve(publicDir, `.${decoded}`)
  if (!filePath.startsWith(`${publicDir}${path.sep}`)) {
    return null
  }
  try {
    const fd = fs.openSync(filePath, 'r')
    try {
      const stats = fs.fstatSync(fd)
      // Read full header bytes for JPEG SOF traversal (capped at 256KB)
      const readLen = Math.min(stats.size, 256 * 1024)
      const buf = Buffer.allocUnsafe(readLen)
      fs.readSync(fd, buf, 0, readLen, 0)
      return readImageDimensions(buf)
    }
    finally {
      fs.closeSync(fd)
    }
  }
  catch {
    return null
  }
}

function hasImg(node) {
  if (!node || typeof node !== 'object') {
    return false
  }
  if (node.type === 'element' && node.tagName === 'img') {
    return true
  }
  if (!Array.isArray(node.children)) {
    return false
  }
  return node.children.some(hasImg)
}

function hasClass(node, className) {
  const classNames = node?.properties?.className
  if (Array.isArray(classNames)) {
    return classNames.includes(className)
  }
  if (typeof classNames === 'string') {
    return classNames.split(/\s+/).includes(className)
  }
  return false
}

function createFigure(imgNode, isInGallery = false) {
  const altText = imgNode.properties?.alt
  const shouldSkipCaption = !altText || altText.startsWith('_')
  if (shouldSkipCaption && !isInGallery) {
    return imgNode
  }

  const children = [imgNode]

  if (!shouldSkipCaption) {
    children.push({
      type: 'element',
      tagName: 'figcaption',
      properties: {},
      children: [{ type: 'text', value: altText }],
    })
  }

  return {
    type: 'element',
    tagName: 'figure',
    properties: isInGallery ? { className: ['gallery-item'] } : {},
    children,
  }
}

export function rehypeImageProcessor() {
  return (tree) => {
    // Identify top-level first 3 non-whitespace blocks for LCP candidate detection
    const topBlocks = (tree.children ?? []).filter(
      child => child.type === 'element' || (child.type === 'text' && child.value.trim() !== ''),
    )
    const firstImgInTopThree = topBlocks.slice(0, 3).some(hasImg)

    // Set loading/decoding/fetchpriority and local image dimensions on every <img>
    let imgIndex = 0
    visit(tree, 'element', (node) => {
      if (node.tagName !== 'img') {
        return
      }
      node.properties = node.properties ?? {}

      const dims = getLocalImageDimensions(node.properties.src)
      if (dims && dims.width > 0 && dims.height > 0) {
        if (!node.properties.width) {
          node.properties.width = dims.width
        }
        if (!node.properties.height) {
          node.properties.height = dims.height
        }
      }

      if (imgIndex === 0 && firstImgInTopThree) {
        node.properties.decoding = 'async'
        node.properties.fetchpriority = 'high'
      }
      else {
        node.properties.loading = 'lazy'
        node.properties.decoding = 'async'
      }
      imgIndex++
    })

    visit(tree, 'element', (node, index, parent) => {
      // Skip non-paragraph elements, empty paragraphs, and orphaned nodes
      if (node.tagName !== 'p' || !node.children || node.children.length === 0 || !parent) {
        return
      }

      // Collect images from paragraph
      const imgNodes = []
      for (const child of node.children) {
        if (child.tagName === 'img') {
          imgNodes.push(child)
        }
        else if (child.type !== 'text' || child.value.trim() !== '') {
          return // Skip paragraphs with non-image content
        }
      }

      if (imgNodes.length === 0) {
        return
      }

      const isInGallery = hasClass(parent, 'gallery-container')

      // Gallery container: convert images to figures
      if (isInGallery) {
        const figures = imgNodes.map(imgNode => createFigure(imgNode, true))
        parent.children.splice(index, 1, ...figures)
        return
      }

      // Single image: convert to figure in non-gallery containers
      if (imgNodes.length === 1) {
        const figure = createFigure(imgNodes[0], false)
        if (figure !== imgNodes[0]) {
          // Only replace if conversion happened
          node.tagName = 'figure'
          node.properties = figure.properties
          node.children = figure.children
        }
        return
      }

      // Multiple images: unwrap in non-gallery containers
      parent.children.splice(index, 1, ...imgNodes)
    })
  }
}
