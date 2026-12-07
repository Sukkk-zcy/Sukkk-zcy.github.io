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

test('签名 2.6s 落笔后入口才淡入，重播时两者一起重置', () => {
  const home = read('src/pages/index.astro')
  const signature = read('src/components/home/SignatureZhang.astro')
  assert.match(home, /--sig-dur:\s*2\.6s/)
  assert.match(signature, /--sig-dur:\s*2\.6s/)
  assert.match(
    home,
    /animation:\s*home-entry-in 1400ms cubic-bezier\(0\.16, 1, 0\.3, 1\)\s*calc\(var\(--sig-dur, 2\.6s\) \+ 0\.12s\)/
  )
  assert.match(home, /transform:\s*translateY\(8px\)/)
  assert.match(home, /margin-top:\s*clamp\(180px, 20vh, 220px\)/)
  assert.match(home, /margin-top:\s*clamp\(70px, 9vh, 100px\)/)
  assert.match(home, /data-home-cover/)
  assert.match(home, /\.home-cover\.is-replaying \.home-cover__entry\s*\{\s*animation:\s*none;/)
  assert.match(signature, /is-replaying/)
  assert.match(signature, /aria-label='重播签名动画'/)
})

test('签名放大后仍在视口内：桌面 1008px 上限，窄屏 94vw', () => {
  const signature = read('src/components/home/SignatureZhang.astro')
  assert.match(signature, /width:\s*min\(1008px, 94vw\)/)
})

test('移动端顶栏保留搜索与标签云，抽屉只留纯导航', () => {
  const header = read('src/components/CustomHeader.astro')
  const styleStart = header.indexOf('<style>')
  const mobileStart = header.indexOf('@media (max-width: 900px)', styleStart)
  assert.ok(mobileStart > -1, '缺少移动端媒体查询')
  const mobile = header.slice(mobileStart, header.indexOf('</style>', mobileStart))

  // 顶栏工具组不再在窄屏隐藏，而是靠右紧贴模式圆点
  assert.doesNotMatch(mobile, /\.site-tools\s*\{[^}]*display:\s*none/, '移动端不应隐藏 .site-tools')
  assert.doesNotMatch(mobile, /\.site-nav,\s*\.site-tools/)
  assert.match(mobile, /\.site-tools\s*\{[^}]*margin-inline-start:\s*auto/)
  assert.doesNotMatch(mobile, /\.site-modes\s*\{[^}]*margin-inline-start:\s*auto/)

  // 抽屉里不再有工具条，只剩导航链接
  assert.doesNotMatch(header, /site-drawer__tools?/)
  const drawer = header.slice(
    header.indexOf("id='headerExpandContent'"),
    header.indexOf('</header-component>')
  )
  assert.match(drawer, /site-drawer__nav/)
  assert.doesNotMatch(drawer, /href='\/search'/)
  assert.doesNotMatch(drawer, /data-tagcloud-trigger/)
  assert.doesNotMatch(drawer, /<button/)
  assert.equal(
    (header.match(/data-tagcloud-trigger/g) ?? []).length,
    1,
    '标签云触发按钮只应保留顶栏一个'
  )
  assert.equal((header.match(/href='\/search'/g) ?? []).length, 1, '搜索入口只应保留顶栏一个')
})

test('顶栏不自带矩形底色，滚动底色整幅宽渐隐', () => {
  const header = read('src/components/CustomHeader.astro')
  const headerRule = /\.site-header\s*\{([\s\S]*?)\n  \}/.exec(header)
  assert.ok(headerRule, '缺少 .site-header 规则')
  assert.match(headerRule[1], /background:\s*transparent/)
  assert.doesNotMatch(headerRule[1], /backdrop-filter/)
  const scrimRule = /\.site-header__scrim\s*\{([\s\S]*?)\n  \}/.exec(header)
  assert.ok(scrimRule, '缺少 .site-header__scrim 规则')
  assert.match(scrimRule[1], /position:\s*fixed/)
  assert.match(scrimRule[1], /inset:\s*0 0 auto/)
  assert.match(scrimRule[1], /linear-gradient/)
  assert.match(header, /:global\(html\.is-scrolled\) \.site-header__scrim/)
  assert.match(read('src/layouts/BaseLayout.astro'), /is-scrolled/)
})

const pngSize = (name) => {
  const png = fs.readFileSync(fileURLToPath(new URL(name, root)))
  assert.equal(png.toString('ascii', 1, 4), 'PNG', `${name} 不是 PNG`)
  return [png.readUInt32BE(16), png.readUInt32BE(20)]
}

test('站点图标换成纸页签章 B，不再含旧蓝色 #246FE5', () => {
  const svg = read('public/favicon/favicon.svg')
  assert.doesNotMatch(svg, /#246FE5/i)
  assert.match(svg, /viewBox=['"]0 0 128 128['"]/)
  assert.match(svg, /#C0420C/i)
  assert.deepEqual(pngSize('public/favicon/favicon-32.png'), [32, 32])
  assert.deepEqual(pngSize('public/favicon/favicon-180.png'), [180, 180])
  assert.deepEqual(pngSize('public/favicon/favicon-192.png'), [192, 192])
})

test('社交分享卡片是 1200×630 的墨夜签名版', () => {
  assert.deepEqual(pngSize('public/og-cover.png'), [1200, 630])
})

test('页面标题不再拼接 titleDelimiter 与站点名后缀', () => {
  const head = read('src/components/BaseHead.astro')
  assert.match(head, /const siteTitle = title \|\| config\.title/)
  assert.doesNotMatch(head, /titleDelimiter/)
})
