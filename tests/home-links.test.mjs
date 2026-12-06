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

test('首页是签章扉页：签名、领域目录与尾注，不再重复文章列表', () => {
  const home = read('src/pages/index.astro')
  assert.doesNotMatch(home, /@\/components\/bento\//)
  assert.doesNotMatch(home, /LatestPosts|entry-card|entry-title/)
  assert.match(
    home,
    /import SignatureZhang from ['"]@\/components\/home\/SignatureZhang\.astro['"]/
  )
  assert.match(
    home,
    /import TopicDirectory from ['"]@\/components\/home\/TopicDirectory\.astro['"]/
  )
  assert.match(home, /home-colophon/)
  assert.match(home, /href=['"]\/blog['"]/)
  assert.match(home, /href=['"]\/about['"]/)
  assert.ok(fs.existsSync(fileURLToPath(new URL('src/components/home/SignatureZhang.astro', root))))
  assert.ok(fs.existsSync(fileURLToPath(new URL('src/components/home/TopicDirectory.astro', root))))
  assert.equal(
    fs.existsSync(fileURLToPath(new URL('src/components/home/LatestPosts.astro', root))),
    false
  )
})

test('签名 C 用双段 SVG mask 描摹，并遵守降动效设置', () => {
  const signature = read('src/components/home/SignatureZhang.astro')
  assert.match(signature, /viewBox=['"]48 48 760 248['"]/)
  assert.match(signature, /role=['"]img['"]/)
  assert.match(signature, /aria-label=['"]Zhang Congyan/)
  assert.match(signature, /fill=['"]currentColor['"]/)
  assert.match(signature, /maskUnits=['"]userSpaceOnUse['"]/)
  assert.equal((signature.match(/<mask\b/g) ?? []).length, 2)
  assert.match(signature, /prefers-reduced-motion: reduce/)
})

test('领域目录按构建期数据生成篇数，不写死统计', () => {
  const directory = read('src/components/home/TopicDirectory.astro')
  assert.match(directory, /getBlogCollection/)
  assert.match(directory, /getAllCategories/)
  assert.match(directory, /href=\{`\/categories\/\$\{topic\.path\}`\}/)
  assert.doesNotMatch(directory, /\b\d+\s*POSTS\b/)
  assert.match(directory, /animation-timeline: view\(\)/)
  assert.match(directory, /prefers-reduced-motion: no-preference/)
})
