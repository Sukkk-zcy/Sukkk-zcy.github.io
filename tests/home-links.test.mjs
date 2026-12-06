import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const read = (name) => fs.readFileSync(new URL(name, root), 'utf8')

test('首页不渲染缺少真实目标的赞助和兴趣占位卡片', () => {
  const home = read('src/pages/index.astro')
  assert.doesNotMatch(home, /<(?:SponsorWidget|HobbiesWidget)\b/)
  assert.doesNotMatch(home, /import\s+(?:SponsorWidget|HobbiesWidget)\b/)
})

test('技术方向卡片链接到关于页真实存在的章节', () => {
  const widget = read('src/components/bento/widgets/SkillsWidget.astro')
  const about = read('src/pages/about/index.astro')
  const target = /href=['"]\/about#([^'"]+)['"]/.exec(widget)
  assert.ok(target)
  assert.match(about, new RegExp(`id=['"]${target[1]}['"]`))
})

test('项目卡片指向本人的公开代码仓库而非不存在的作品集', () => {
  const widget = read('src/components/bento/widgets/LinksWidget.astro')
  assert.match(widget, /href=['"]https:\/\/github\.com\/Sukkk-zcy\?tab=repositories['"]/)
  assert.doesNotMatch(widget, /href=['"]\/projects|View my portfolio/)
  assert.match(widget, /GitHub Projects/)
})

test('首页是一屏签章封面：只有签名与放大的进入文章入口', () => {
  const home = read('src/pages/index.astro')
  assert.doesNotMatch(home, /@\/components\/bento\//)
  assert.doesNotMatch(home, /LatestPosts|entry-card|entry-title/)
  assert.doesNotMatch(home, /TopicDirectory|topic-row/)
  assert.doesNotMatch(home, /home-colophon|home-hero|ZHANG CONGYAN/)
  assert.match(
    home,
    /import SignatureZhang from ['"]@\/components\/home\/SignatureZhang\.astro['"]/
  )
  assert.match(home, /<SignatureZhang\s*\/>/)
  assert.match(home, /href=['"]\/blog['"]/)
  assert.match(home, /进入文章/)
  assert.doesNotMatch(home, /href=['"]\/about['"]/)
  assert.ok(fs.existsSync(fileURLToPath(new URL('src/components/home/SignatureZhang.astro', root))))
  assert.equal(
    fs.existsSync(fileURLToPath(new URL('src/components/home/TopicDirectory.astro', root))),
    false
  )
  assert.equal(
    fs.existsSync(fileURLToPath(new URL('src/components/home/LatestPosts.astro', root))),
    false
  )
})

test('签名 C+ 用四段 SVG mask 一笔描摹，并遵守降动效设置', () => {
  const signature = read('src/components/home/SignatureZhang.astro')
  assert.match(signature, /viewBox=\{signatureViewBox\}/)
  assert.match(signature, /role=['"]img['"]/)
  assert.match(signature, /aria-label=['"]Zhang Congyan/)
  assert.match(signature, /fill=['"]currentColor['"]/)
  assert.match(signature, /maskUnits=['"]userSpaceOnUse['"]/)
  assert.match(signature, /signatureSegments/)
  assert.match(signature, /segments\.map/)
  assert.match(signature, /sig-ink/)
  assert.match(signature, /sig-trace--\$\{segment\.id\}/)
  assert.match(signature, /prefers-reduced-motion: no-preference/)
  assert.match(signature, /\.sig-trace\s*\{\s*stroke-dashoffset: 0;?\s*\}/)
  assert.match(signature, /astro:page-load/)
})

test('签名向量数据固化 viewBox 与四段弧长', () => {
  const data = read('src/components/home/signature-data.ts')
  assert.match(data, /signatureViewBox = '48 48 846 246'/)
  assert.equal((data.match(/^\s{4}id: \d+,$/gm) ?? []).length, 4)
  assert.match(data, /len: 878\.32/)
  assert.match(data, /len: 336\.25/)
  assert.match(data, /len: 640\.57/)
  assert.match(data, /len: 271\.6/)
})
