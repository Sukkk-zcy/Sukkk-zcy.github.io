import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { parseFrontmatter } from '@astrojs/markdown-remark'
import { parse } from 'node-html-parser'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkMdx from 'remark-mdx'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'

import remarkWikilinks from '../src/plugins/remark-wikilinks.ts'
import { buildWikilinkIndex } from '../src/utils/wikilink-map.ts'

const root = path.resolve('dist')
const index = buildWikilinkIndex()
const parser = unified()
  .use(remarkParse)
  .use(remarkMdx)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkWikilinks, { index })
const text = (node: any): string => node.value ?? (node.children ?? []).map(text).join('')
const normalize = (value: string) => value.replace(/\s+/g, ' ').trim()
const typography = (value: string) => normalize(value).replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
const rows: Record<string, unknown>[] = []
const sourceFiles = fs
  .readdirSync('src/content/blog', { recursive: true })
  .filter((file) => /\.mdx?$/.test(String(file)))
  .map(String)
  .sort()

assert.ok(fs.existsSync(path.join(root, 'index.html')), '请先运行 npm run build')

for (const file of sourceFiles) {
  const fullPath = path.resolve('src/content/blog', file)
  const { frontmatter, content } = parseFrontmatter(fs.readFileSync(fullPath, 'utf8'))
  if (frontmatter.draft) continue
  const slug =
    frontmatter.slug ??
    file
      .split(path.sep)
      .join('/')
      .replace(/\.mdx?$/, '')
      .toLowerCase()
  test(`文章渲染结构与源码一致：${file}`, async () => {
    const tree = await parser.run(parser.parse(content), { path: fullPath })
    const source: Record<string, any[]> = {
      table: [],
      mermaid: [],
      code: [],
      math: [],
      heading: [],
      image: [],
      wikilink: [],
      delete: [],
      task: []
    }
    visit(tree, (node: any) => {
      if (node.type === 'table') source.table.push(node)
      if (node.type === 'code') source[node.lang === 'mermaid' ? 'mermaid' : 'code'].push(node)
      if (node.type === 'math' || node.type === 'inlineMath') source.math.push(node)
      if (node.type === 'heading') source.heading.push(node)
      if (node.type === 'image') source.image.push(node)
      if (node.type === 'delete') source.delete.push(node)
      if (node.type === 'listItem' && typeof node.checked === 'boolean') source.task.push(node)
      if (node.type === 'link' && node.data?.hProperties?.['data-wikilink'])
        source.wikilink.push(node)
    })
    const page = parse(fs.readFileSync(path.join(root, 'blog', slug, 'index.html'), 'utf8'), {
      blockTextElements: { script: true, style: true }
    })
    const article = page.querySelector('#content')
    assert.ok(article, '缺少文章正文容器')
    const selectors = {
      table: 'table',
      mermaid: 'pre.mermaid',
      code: '.astro-code',
      math: '.katex',
      heading: 'h1, h2, h3, h4, h5, h6',
      image: 'img',
      wikilink: 'a[data-wikilink]',
      delete: 'del',
      task: 'input[type="checkbox"]'
    }
    const result: Record<string, unknown> = { file, slug }
    for (const [kind, selector] of Object.entries(selectors)) {
      const actual = article.querySelectorAll(selector)
      result[kind] = { expected: source[kind].length, actual: actual.length }
      // Components may add headings and images of their own; source content
      // must not disappear, but extra component markup is not a rendering error.
      if (kind === 'image' || kind === 'heading') {
        assert.ok(actual.length >= source[kind].length, `${kind} 丢失`)
      } else {
        assert.equal(actual.length, source[kind].length, `${kind} 数量与源码不符`)
      }
    }
    const tables = article.querySelectorAll('table')
    source.table.forEach((table, i) => {
      const expected = table.children.flatMap((row: any) => row.children.map(text)).map(typography)
      const actual = tables[i]
        .querySelectorAll('th, td')
        .map((cell) => typography(cell.textContent))
      assert.deepEqual(actual, expected, `表格 ${i + 1} 的单元格丢失或内容改变`)
      assert.ok(tables[i].parentNode?.classList.contains('overflow-x-auto'), '表格缺少横向滚动容器')
    })
    source.mermaid.forEach((node, i) => {
      assert.equal(
        article.querySelectorAll('pre.mermaid')[i].textContent.trim(),
        node.value.trim(),
        `Mermaid ${i + 1} 源码损坏`
      )
    })
    source.code.forEach((node, i) => {
      const block = article.querySelectorAll('.astro-code')[i]
      assert.equal(
        normalize(block.querySelector('code')?.textContent ?? ''),
        normalize(node.value),
        `代码块 ${i + 1} 内容丢失`
      )
      assert.ok(block.querySelector('code .line'), '代码块缺少 Shiki 行结构')
    })
    source.wikilink.forEach((node, i) => {
      const link = article.querySelectorAll('a[data-wikilink]')[i]
      assert.equal(link.getAttribute('href'), node.url, '双链目标不符')
    })
    assert.equal(article.querySelectorAll('.wikilink-broken').length, 0, '存在未解析双链')
    assert.equal(
      article.querySelectorAll('[data-language="mermaid"]').length,
      0,
      'Mermaid 被高亮成代码'
    )
    assert.equal(article.querySelectorAll('.katex-error').length, 0, '存在公式错误')
    for (const paragraph of article.querySelectorAll('p, td')) {
      // Ignore intentionally literal examples inside inline code.
      const visible = parse(paragraph.innerHTML.replace(/<code[\s\S]*?<\/code>/g, '')).textContent
      assert.ok(
        !/\*\*[^*\n]+\*\*|\[\[[^\]]+\]\]/.test(visible),
        `正文出现未渲染标记：${visible.slice(0, 160)}`
      )
    }
    rows.push(result)
  })
}

test('加热台复刻文章用图片网格收拢成组图片，且全部图片可点击放大', () => {
  const file = path.join(root, 'blog', 'embedded', 'heating-table-replica', 'index.html')
  assert.ok(fs.existsSync(file), '缺少加热台复刻文章的构建产物')
  const page = parse(fs.readFileSync(file, 'utf8'), {
    blockTextElements: { script: true, style: true }
  })
  const article = page.querySelector('#content')
  assert.ok(article, '缺少文章正文容器')

  const grids = article.querySelectorAll('.image-grid')
  assert.equal(grids.length, 6, '图片网格数量应为 6')
  assert.deepEqual(
    grids.map((grid) => grid.getAttribute('data-cols')),
    ['2', '3', '3', '3', '3', '2'],
    '图片网格列数配置与文章分组不符'
  )

  const gridImages = article.querySelectorAll('.image-grid img')
  assert.equal(gridImages.length, 18, '网格内图片数量应为 18')
  for (const image of gridImages) {
    assert.equal(image.getAttribute('loading'), 'lazy', '网格图片应延迟加载')
    assert.equal(image.getAttribute('decoding'), 'async', '网格图片应异步解码')
  }
  for (const image of grids[0].querySelectorAll('img')) {
    assert.equal(image.getAttribute('data-fit'), 'cover', '照片默认裁切填充统一比例')
  }
  for (const image of grids[5].querySelectorAll('img')) {
    assert.equal(image.getAttribute('data-fit'), 'contain', '说明书应完整显示页面内容')
  }

  const images = article.querySelectorAll('img')
  assert.equal(images.length, 22, '文章图片总数应保持 22 张')
  for (const image of images) {
    assert.ok(
      image.classList.contains('zoomable'),
      `图片缺少 zoomable 类：${image.getAttribute('src')}`
    )
  }
})

test('首页是一屏签章封面：只有签名与进入文章入口', () => {
  const page = parse(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), {
    blockTextElements: { script: true, style: true }
  })
  const main = page.querySelector("main[data-page='home']")
  assert.ok(main, '首页缺少主容器')

  const signature = main.querySelector("svg[role='img']")
  assert.ok(signature, '首页缺少签名主视觉')
  assert.match(signature.getAttribute('aria-label') ?? '', /Zhang Congyan/)
  assert.equal(main.querySelectorAll("svg[role='img']").length, 1, '首页只应有一个签名主视觉')

  assert.equal(main.querySelectorAll('.entry-card').length, 0, '首页不应再重复文章列表')
  assert.equal(main.querySelectorAll('.topic-row').length, 0, '首页不应再有分类目录表')
  assert.equal(main.querySelector('.home-colophon'), null, '首页不应再有尾注条')
  assert.equal(main.querySelector('.home-hero'), null, '旧的 hero 区块应已移除')
  assert.doesNotMatch(normalize(main.textContent), /ZHANG CONGYAN/)

  const links = main.querySelectorAll('a[href]')
  const blogLink = links.find((link) => link.getAttribute('href') === '/blog')
  assert.ok(blogLink, '首页缺少 /blog 入口')
  assert.match(normalize(blogLink.textContent), /进入文章/)
  assert.equal(links.length, 1, '首页只保留一个文章入口链接')
})

test('页面标题只输出干净的页面名，不再拼接 • Sukkk 后缀', () => {
  const titleOf = (file: string) => {
    const page = parse(fs.readFileSync(path.join(root, file), 'utf8'), {
      blockTextElements: { script: true, style: true }
    })
    const node = page.querySelector('title')
    assert.ok(node, `${file} 缺少 <title>`)
    const meta = page.querySelector("meta[name='title']")
    assert.ok(meta, `${file} 缺少 meta[name=title]`)
    assert.equal(meta.getAttribute('content'), node.textContent.trim())
    return node.textContent.trim()
  }

  assert.equal(titleOf('index.html'), 'Home')
  assert.equal(titleOf(path.join('blog', 'index.html')), '博客')

  const articleDir = fs
    .readdirSync(path.join(root, 'blog'), { withFileTypes: true })
    .find(
      (entry) =>
        entry.isDirectory() && fs.existsSync(path.join(root, 'blog', entry.name, 'index.html'))
    )
  assert.ok(articleDir, '构建产物缺少文章页')
  const articleTitle = titleOf(path.join('blog', articleDir.name, 'index.html'))
  assert.ok(articleTitle.length > 0, '文章页标题为空')

  for (const file of ['index.html', path.join('blog', 'index.html')]) {
    assert.doesNotMatch(titleOf(file), /•\s*Sukkk|Sukkk\s*•/)
  }
  assert.doesNotMatch(articleTitle, /•\s*Sukkk|Sukkk\s*•/)
})

test('构建产物沿用签章图标与 1200×630 社交卡片', () => {
  const favicon = fs.readFileSync(path.join(root, 'favicon', 'favicon.svg'), 'utf8')
  assert.doesNotMatch(favicon, /#246FE5/i)
  const og = fs.readFileSync(path.join(root, 'og-cover.png'))
  assert.equal(og.readUInt32BE(16), 1200)
  assert.equal(og.readUInt32BE(20), 630)
})

test('构建后全部 HTML 的站内链接、锚点与本地资源有效', () => {
  const files = fs
    .readdirSync(root, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith('.html'))
  const cache = new Map<string, ReturnType<typeof parse>>()
  const documentAt = (file: string) => {
    if (!cache.has(file)) cache.set(file, parse(fs.readFileSync(file, 'utf8')))
    return cache.get(file)!
  }
  const errors = new Set<string>()
  let checked = 0
  for (const file of files) {
    const full = path.join(root, file)
    const page = documentAt(full)
    const base = new URL(
      '/' +
        file
          .split(path.sep)
          .join('/')
          .replace(/index\.html$/, ''),
      'https://sukkk-zcy.github.io'
    )
    for (const element of page.querySelectorAll('[href], [src]')) {
      const raw = element.getAttribute('href') ?? element.getAttribute('src')
      if (!raw || /^(?:data:|mailto:|tel:|javascript:)/i.test(raw)) continue
      const url = new URL(raw, base)
      if (url.origin !== base.origin) continue
      const target = path.join(root, decodeURIComponent(url.pathname))
      let resolved = target
      if (fs.existsSync(target) && fs.statSync(target).isDirectory())
        resolved = path.join(target, 'index.html')
      else if (!fs.existsSync(target) && !path.extname(target)) {
        resolved = fs.existsSync(`${target}.html`)
          ? `${target}.html`
          : path.join(target, 'index.html')
      }
      checked++
      if (!fs.existsSync(resolved)) {
        errors.add(`${file}: ${raw}（目标不存在）`)
        continue
      }
      if (url.hash && resolved.endsWith('.html')) {
        const id = decodeURIComponent(url.hash.slice(1))
        const targetPage = documentAt(resolved)
        if (id && !targetPage.querySelectorAll('[id]').some((node) => node.id === id)) {
          errors.add(`${file}: ${raw}（锚点不存在）`)
        }
      }
    }
  }
  console.log(`已检查 ${files.length} 个 HTML、${checked} 处站内链接/资源引用`)
  assert.deepEqual([...errors], [], '发现无效站内链接或资源')
})

test.after(() => {
  if (process.env.RENDER_AUDIT_REPORT) {
    fs.writeFileSync(
      process.env.RENDER_AUDIT_REPORT,
      JSON.stringify({ checkedAt: new Date().toISOString(), rows }, null, 2)
    )
  }
})
