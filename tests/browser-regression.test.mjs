import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { parse } from 'node-html-parser'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distRoot = path.join(projectRoot, 'dist')
const edgeCandidates = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/microsoft-edge'
].filter(Boolean)
const browserPath = edgeCandidates.find((candidate) => fs.existsSync(candidate))

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
}

const searchIndex = Object.fromEntries(
  Array.from({ length: 25 }, (_, index) => {
    const slug = `blog/regression/post-${index + 1}`
    return [
      slug,
      {
        slug,
        aliases: [],
        title: `回归文章 ${index + 1}`,
        description: '用于验证搜索交互的固定文章。',
        content: '共同关键词',
        tags: ['回归'],
        categories: ['测试'],
        links: [],
        collection: 'blog',
        publishDate: `2026-01-${String(index + 1).padStart(2, '0')}T00:00:00.000Z`
      }
    ]
  })
)

function resolveDistFile(pathname) {
  const target = path.join(distRoot, decodeURIComponent(pathname))
  if (!target.startsWith(distRoot + path.sep)) return null
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    return path.join(target, 'index.html')
  }
  if (!fs.existsSync(target) && !path.extname(target)) {
    return path.join(target, 'index.html')
  }
  return target
}

function startStaticServer() {
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://blog.test')
    if (url.pathname === '/contentIndex.json') {
      response.writeHead(200, {
        'Content-Type': contentTypes['.json'],
        'Cache-Control': 'no-store'
      })
      response.end(JSON.stringify(searchIndex))
      return
    }

    const file = resolveDistFile(url.pathname)
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      response.end('Not found')
      return
    }

    response.writeHead(200, {
      'Content-Type': contentTypes[path.extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store'
    })
    fs.createReadStream(file).pipe(response)
  })

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      resolve({ server, origin: `http://127.0.0.1:${address.port}` })
    })
  })
}

class CdpSession {
  constructor(socket) {
    this.socket = socket
    this.nextId = 0
    this.pending = new Map()
    this.handlers = new Map()
    socket.addEventListener('message', ({ data }) => {
      const message = JSON.parse(data)
      if (message.id) {
        const request = this.pending.get(message.id)
        if (!request) return
        this.pending.delete(message.id)
        if (message.error) request.reject(new Error(message.error.message))
        else request.resolve(message.result)
        return
      }
      for (const handler of this.handlers.get(message.method) ?? []) handler(message.params)
    })
  }

  static async connect(url) {
    const socket = new WebSocket(url)
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true })
      socket.addEventListener('error', reject, { once: true })
    })
    return new CdpSession(socket)
  }

  send(method, params = {}) {
    const id = ++this.nextId
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.socket.send(JSON.stringify({ id, method, params }))
    })
  }

  on(method, handler) {
    const handlers = this.handlers.get(method) ?? []
    handlers.push(handler)
    this.handlers.set(method, handlers)
  }

  once(method, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`等待 ${method} 超时`)), timeout)
      const handler = (params) => {
        clearTimeout(timer)
        const handlers = this.handlers.get(method) ?? []
        this.handlers.set(
          method,
          handlers.filter((item) => item !== handler)
        )
        resolve(params)
      }
      this.on(method, handler)
    })
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true
    })
    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.exception?.description ?? result.exceptionDetails.text
      )
    }
    return result.result.value
  }

  async navigate(url) {
    const loaded = this.once('Page.loadEventFired')
    await this.send('Page.navigate', { url })
    await loaded
  }

  async waitFor(expression, timeout = 5000) {
    const deadline = Date.now() + timeout
    while (Date.now() < deadline) {
      if (await this.evaluate(expression)) return
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    throw new Error(`等待条件超时：${expression}`)
  }
}

async function launchBrowser() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-browser-regression-'))
  const processHandle = spawn(
    browserPath,
    [
      '--headless=new',
      '--disable-gpu',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-default-apps',
      '--disable-first-run',
      '--disable-sync',
      '--no-first-run',
      '--remote-allow-origins=*',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      'about:blank'
    ],
    { stdio: 'ignore' }
  )

  const portFile = path.join(profile, 'DevToolsActivePort')
  const deadline = Date.now() + 15000
  while (!fs.existsSync(portFile) && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  if (!fs.existsSync(portFile)) {
    processHandle.kill()
    throw new Error('Edge 未提供 DevTools 端口')
  }

  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0].trim()
  const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) =>
    response.json()
  )
  const page = targets.find((target) => target.type === 'page')
  if (!page) throw new Error('Edge 未创建页面目标')

  const cdp = await CdpSession.connect(page.webSocketDebuggerUrl)
  await cdp.send('Page.enable')
  await cdp.send('Runtime.enable')
  await cdp.send('Network.enable')

  return {
    cdp,
    async close() {
      cdp.socket.close()
      if (processHandle.exitCode === null) processHandle.kill()
      await new Promise((resolve) => setTimeout(resolve, 300))
      fs.rmSync(profile, { recursive: true, force: true })
    }
  }
}

function findPreviewTarget() {
  const files = fs
    .readdirSync(path.join(distRoot, 'blog'), { recursive: true })
    .map(String)
    .filter((file) => file.endsWith('index.html'))

  for (const file of files) {
    const fullPath = path.join(distRoot, 'blog', file)
    const page = parse(fs.readFileSync(fullPath, 'utf8'))
    const article = page.querySelector('#content')
    if (!article) continue
    for (const link of article.querySelectorAll('a.wikilink:not(.wikilink-broken)')) {
      const href = link.getAttribute('href')
      if (!href) continue
      const sourcePath = `/blog/${file
        .split(path.sep)
        .join('/')
        .replace(/index\.html$/, '')}`
      const targetUrl = new URL(href, `https://blog.test${sourcePath}`)
      const targetFile = resolveDistFile(targetUrl.pathname)
      if (!targetFile || targetFile === fullPath || !fs.existsSync(targetFile)) continue
      const title = parse(fs.readFileSync(targetFile, 'utf8'))
        .querySelector('h1.post-title, article h1, h1')
        ?.textContent.trim()
      if (!title) continue
      return { sourcePath, targetPath: targetUrl.pathname, href, title }
    }
  }
  return null
}

test('浏览器回归：搜索交互与双链预览', { skip: !browserPath && !process.env.CI }, async (context) => {
  assert.ok(browserPath, '未找到 Edge 浏览器，可通过 BROWSER_PATH 指定')
  assert.ok(fs.existsSync(path.join(distRoot, 'index.html')), '请先运行 npm run build')
  const { server, origin } = await startStaticServer()
  const browser = await launchBrowser()
  const { cdp } = browser
  const requests = []
  cdp.on('Network.requestWillBeSent', ({ request }) => requests.push(request.url))

  const searchState = () =>
    cdp.evaluate(`(() => {
      const input = document.querySelector('[data-search-input]')
      const status = document.querySelector('[data-search-status]')
      const more = document.querySelector('[data-search-more]')
      return {
        pathname: location.pathname,
        search: location.search,
        value: input?.value ?? null,
        status: status?.textContent ?? null,
        results: document.querySelectorAll('[data-search-option]').length,
        moreHidden: more?.hidden ?? null,
        moreText: more?.textContent ?? null
      }
    })()`)

  const setSearchInput = (value) =>
    cdp.evaluate(`(() => {
      const input = document.querySelector('[data-search-input]')
      input.focus()
      input.value = ${JSON.stringify(value)}
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })()`)

  try {
    await context.test('Esc 清空搜索后不会被防抖任务恢复', async () => {
      await cdp.navigate(`${origin}/search/`)
      await cdp.waitFor(
        `document.querySelector('[data-search-status]')?.textContent.includes('共 25 篇')`
      )

      await setSearchInput('共同关键词')
      await cdp.send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: 'Escape',
        code: 'Escape',
        windowsVirtualKeyCode: 27,
        nativeVirtualKeyCode: 27
      })
      await cdp.send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: 'Escape',
        code: 'Escape',
        windowsVirtualKeyCode: 27,
        nativeVirtualKeyCode: 27
      })
      await new Promise((resolve) => setTimeout(resolve, 400))

      const state = await searchState()
      assert.equal(state.value, '')
      assert.equal(state.search, '')
      assert.equal(state.results, 0)
      assert.match(state.status, /^共 25 篇文章/)
    })

    await context.test('结果数量准确且可通过加载更多查看全部结果', async () => {
      await setSearchInput('共同关键词')
      await cdp.waitFor(`document.querySelectorAll('[data-search-option]').length === 20`)

      const firstPage = await searchState()
      assert.equal(firstPage.status, '找到 25 篇文章，显示前 20 篇')
      assert.equal(firstPage.moreHidden, false)
      assert.equal(firstPage.moreText, '加载更多（剩余 5 篇）')

      await cdp.evaluate(`document.querySelector('[data-search-more]').click()`)
      const allResults = await searchState()
      assert.equal(allResults.results, 25)
      assert.equal(allResults.status, '找到 25 篇文章')
      assert.equal(allResults.moreHidden, true)
    })

    await context.test('站内导航返回搜索页后仍可搜索', async () => {
      await cdp.evaluate(`document.querySelector('.site-brand').click()`)
      await cdp.waitFor(`location.pathname === '/'`)
      await cdp.evaluate(`document.querySelector('a.site-tool[href="/search"]').click()`)
      await cdp.waitFor(
        `location.pathname === '/search' && document.querySelector('[data-search-status]')?.textContent.includes('共 25 篇')`
      )

      await setSearchInput('共同关键词')
      await cdp.waitFor(`document.querySelectorAll('[data-search-option]').length === 20`)
      const state = await searchState()
      assert.equal(state.value, '共同关键词')
      assert.equal(state.results, 20)
      assert.equal(state.search, '?q=%E5%85%B1%E5%90%8C%E5%85%B3%E9%94%AE%E8%AF%8D')
    })

    await context.test('双链预览直接读取目标文章标题，不加载完整搜索索引', async () => {
      const target = findPreviewTarget()
      assert.ok(target, '构建产物中没有可验证的跨文章双链')

      await cdp.navigate(`${origin}${target.sourcePath}`)
      await cdp.waitFor(
        `Boolean([...document.querySelectorAll('a.wikilink:not(.wikilink-broken)')].find((link) => link.getAttribute('href') === ${JSON.stringify(target.href)})?._tippy)`
      )
      requests.length = 0

      const point = await cdp.evaluate(`(() => {
        const link = [...document.querySelectorAll('a.wikilink:not(.wikilink-broken)')].find((item) => item.getAttribute('href') === ${JSON.stringify(target.href)})
        link.scrollIntoView({ block: 'center' })
        const rect = link.getBoundingClientRect()
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      })()`)
      await cdp.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: point.x,
        y: point.y
      })
      await cdp.evaluate(`(() => {
        const link = [...document.querySelectorAll('a.wikilink:not(.wikilink-broken)')].find((item) => item.getAttribute('href') === ${JSON.stringify(target.href)})
        link.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
      })()`)
      await cdp.waitFor(
        `(() => {
          const title = document.querySelector('.wikilink-preview-title')
          return Boolean(title && title.textContent.trim() && title.textContent !== '加载中...')
        })()`,
        8000
      )

      const previewTitle = await cdp.evaluate(
        `document.querySelector('.wikilink-preview-title').textContent.trim()`
      )
      const paths = requests.map((url) => new URL(url).pathname)
      assert.equal(previewTitle, target.title)
      assert.ok(paths.includes(target.targetPath), '预览没有请求目标文章')
      assert.ok(!paths.includes('/contentIndex.json'), '常规预览不应加载完整搜索索引')
    })
  } finally {
    await browser.close()
    await new Promise((resolve) => server.close(resolve))
  }
})
