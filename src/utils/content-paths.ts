import type { CollectionEntry } from 'astro:content'

type BlogPost = CollectionEntry<'blog'>

export interface CategorySegment {
  name: string
  path: string
}

function normalizePath(value: string): string {
  return value
    .replaceAll('\\', '/')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\/+/g, '/')
}

export function getPostSlug(post: BlogPost): string {
  if (post.data.slug) return normalizePath(post.data.slug)

  // `.toLowerCase()` keeps URLs identical across platforms: on Windows the
  // glob loader already returns lowercase ids, but on Linux (e.g. CI builds)
  // it preserves the on-disk case (SDN/sdn-01...). All link generators
  // (backlinks.ts, ArticleBottom.astro, hand-written /blog/... links) use
  // lowercase, so the canonical slug must be lowercase too.
  return normalizePath(post.id)
    .replace(/\.(md|mdx)$/, '')
    .replace(/\/index$/, '')
    .toLowerCase()
}

export function getPostPath(post: BlogPost): string {
  return `/blog/${getPostSlug(post)}`
}

export function getPostSourceId(post: BlogPost): string {
  if (!post.filePath) return normalizePath(post.id)

  return normalizePath(post.filePath)
    .replace(/^src\/content\/blog\//, '')
    .replace(/\.(md|mdx)$/, '')
}

export function getPostCategory(post: BlogPost): string | undefined {
  const sourceId = getPostSourceId(post)
  const separator = sourceId.lastIndexOf('/')
  return separator === -1 ? undefined : sourceId.slice(0, separator)
}

export function getCategorySegments(category?: string): CategorySegment[] {
  if (!category) return []

  return normalizePath(category)
    .split('/')
    .filter(Boolean)
    .map((name, index, parts) => ({
      name,
      path: parts.slice(0, index + 1).join('/')
    }))
}

export function getPostCategorySegments(post: BlogPost): CategorySegment[] {
  return getCategorySegments(getPostCategory(post))
}

// Map of known acronyms to preserve correct casing
const KNOWN_ACRONYMS: Record<string, string> = {
  sdn: 'SDN',
  p4: 'P4',
  ddos: 'DDoS',
  esp32: 'ESP32',
  vm: 'VM',
  ai: 'AI'
}

// 目录名保持英文（URL 稳定、跨平台安全），展示层统一映射为中文。
// 这样分类与标签在界面上是同一套中文命名，避免 “Embedded / Devtools”
// 与中文标签混排。
const CATEGORY_LABELS: Record<string, string> = {
  sdn: 'SDN',
  p4: 'P4',
  embedded: '嵌入式',
  devtools: '开发工具'
}

export function getCategoryLabel(category: string): string {
  // Check if the entire category is a known acronym
  const lower = category.toLowerCase()
  if (KNOWN_ACRONYMS[lower]) return KNOWN_ACRONYMS[lower]
  if (CATEGORY_LABELS[lower]) return CATEGORY_LABELS[lower]

  return category
    .split(/[-_]/g)
    .filter(Boolean)
    .map((part) => {
      const partLower = part.toLowerCase()
      if (KNOWN_ACRONYMS[partLower]) return KNOWN_ACRONYMS[partLower]
      return part.charAt(0).toUpperCase() + part.slice(1)
    })
    .join(' ')
}

export function getAllCategories(posts: BlogPost[]): Map<string, BlogPost[]> {
  const categories = new Map<string, BlogPost[]>()

  for (const post of posts) {
    const category = getPostCategory(post)
    if (!category) continue

    const segments = getCategorySegments(category)
    for (const segment of segments) {
      const categoryPosts = categories.get(segment.path) ?? []
      categoryPosts.push(post)
      categories.set(segment.path, categoryPosts)
    }
  }

  // Sort posts within each category by filename for reading order
  for (const [, posts] of categories) {
    posts.sort((a, b) => getPostSourceId(a).localeCompare(getPostSourceId(b)))
  }

  return categories
}
