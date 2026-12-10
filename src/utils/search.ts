/**
 * 站内搜索的相关性排序。
 *
 * 索引里的正文来自 Markdown 纯文本，双链目标（如 `[[sdn-04-…]]`）也会作为
 * 普通文字留在正文中。如果只按「是否包含关键词 + 发布时间」排序，正文里的
 * 链接目标会压过标题和标签命中。这里按字段加权：标题 > 标签 > 分类 > 摘要 >
 * 正文，正文只作为兜底命中，不参与主要排序。
 */

export interface SearchDocument {
  slug: string
  title: string
  description?: string
  tags?: string[]
  categories?: string[]
  content?: string
  publishDate?: string
}

/** 各字段命中一次的权重。标题命中至少是正文命中的 15 倍。 */
const WEIGHTS = {
  titleExact: 160,
  titleStarts: 120,
  titleWord: 100,
  titleContains: 60,
  tagExact: 90,
  tagStarts: 55,
  tagContains: 35,
  category: 25,
  descriptionStarts: 30,
  descriptionContains: 18,
  content: 4
} as const

const CONTENT_HIT_CAP = 5

const normalize = (value?: string) => (value ?? '').toLocaleLowerCase()

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function includesAsWord(text: string, token: string) {
  const pattern = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(token)}`, 'u')
  return pattern.test(text)
}

function scoreTitle(title: string, token: string) {
  if (!title) return 0
  if (title === token) return WEIGHTS.titleExact
  if (title.startsWith(token)) return WEIGHTS.titleStarts
  if (includesAsWord(title, token)) return WEIGHTS.titleWord
  if (title.includes(token)) return WEIGHTS.titleContains
  return 0
}

function scoreTags(tags: string[], token: string) {
  let score = 0
  for (const tag of tags) {
    if (tag === token) score = Math.max(score, WEIGHTS.tagExact)
    else if (tag.startsWith(token)) score = Math.max(score, WEIGHTS.tagStarts)
    else if (tag.includes(token)) score = Math.max(score, WEIGHTS.tagContains)
  }
  return score
}

function scoreCategories(categories: string[], token: string) {
  return categories.some((category) => category.includes(token)) ? WEIGHTS.category : 0
}

function scoreDescription(description: string, token: string) {
  if (!description) return 0
  if (description.startsWith(token) || includesAsWord(description, token)) {
    return WEIGHTS.descriptionStarts
  }
  return description.includes(token) ? WEIGHTS.descriptionContains : 0
}

function scoreContent(content: string, token: string) {
  if (!content.includes(token)) return 0
  let hits = 0
  let index = content.indexOf(token)
  while (index !== -1 && hits < CONTENT_HIT_CAP) {
    hits += 1
    index = content.indexOf(token, index + token.length)
  }
  return hits * WEIGHTS.content
}

/** 单个关键词的得分：取该词命中的最高权重字段，避免同一词重复累加。 */
function scoreToken(doc: SearchDocument, token: string) {
  const title = normalize(doc.title)
  const description = normalize(doc.description)
  const tags = (doc.tags ?? []).map(normalize)
  const categories = (doc.categories ?? []).map(normalize)
  const content = normalize(doc.content)

  return Math.max(
    scoreTitle(title, token),
    scoreTags(tags, token),
    scoreCategories(categories, token),
    scoreDescription(description, token),
    scoreContent(content, token)
  )
}

export function tokenizeQuery(query: string) {
  return normalize(query).split(/\s+/).filter(Boolean)
}

export function matchesQuery(doc: SearchDocument, tokens: string[]) {
  const haystack = [
    doc.title,
    doc.description ?? '',
    (doc.tags ?? []).join(' '),
    (doc.categories ?? []).join(' '),
    doc.content ?? ''
  ]
    .join(' ')
    .toLocaleLowerCase()
  return tokens.every((token) => haystack.includes(token))
}

export function scoreDocument(doc: SearchDocument, tokens: string[]) {
  if (!tokens.length) return 0

  const normalizedTitle = normalize(doc.title)
  const phrase = tokens.join(' ')
  const phraseBonus = tokens.length > 1 && normalizedTitle.includes(phrase) ? 40 : 0

  return tokens.reduce((total, token) => total + scoreToken(doc, token), phraseBonus)
}

/** 过滤并排序：相关度优先，同分时新文章在前。 */
export function rankDocuments<T extends SearchDocument>(docs: T[], query: string): T[] {
  const tokens = tokenizeQuery(query)
  if (!tokens.length) return []

  return docs
    .filter((doc) => matchesQuery(doc, tokens))
    .map((doc) => ({ doc, score: scoreDocument(doc, tokens) }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      const timeA = a.doc.publishDate ? new Date(a.doc.publishDate).getTime() : 0
      const timeB = b.doc.publishDate ? new Date(b.doc.publishDate).getTime() : 0
      return timeB - timeA
    })
    .map(({ doc }) => doc)
}
