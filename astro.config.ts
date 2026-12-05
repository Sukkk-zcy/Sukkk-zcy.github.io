import { unified } from '@astrojs/markdown-remark'
import sitemap from '@astrojs/sitemap'
import mermaid from 'astro-mermaid'
//import vercel from '@astrojs/vercel'
import AstroPureIntegration from 'astro-pure'
import { defineConfig, svgoOptimizer } from 'astro/config'

// import { typst } from 'astro-typst'
// Local integrations
import { createMarkdownPlugins } from './src/plugins/markdown-config.ts'
import p4Grammar from './src/plugins/p4-grammar.ts'
// Shiki
import {
  addCollapse,
  addCopyButton,
  addLanguage,
  addTitle,
  updateStyle
} from './src/plugins/shiki-custom-transformers.ts'
import {
  transformerNotationDiff,
  transformerNotationHighlight,
  transformerRemoveNotationEscape
} from './src/plugins/shiki-official/transformers.ts'
import config from './src/site.config.ts'
import { buildWikilinkIndex } from './src/utils/wikilink-map.ts'

// Scanned once at config load so `[[wikilinks]]` resolve to the canonical
// /blog/<category>/<slug> route instead of a bare-filename redirect page.
const wikilinkIndex = buildWikilinkIndex()

// Astro's unified processor renders Markdown files, while @astrojs/mdx extends
// the legacy plugin arrays for the blog's .mdx content. Keep both pipelines in
// sync so Mermaid, math, wikilinks, and heading anchors behave identically.
const { remarkPlugins: markdownRemarkPlugins, rehypePlugins: markdownRehypePlugins } =
  createMarkdownPlugins(wikilinkIndex)

// https://astro.build/config
export default defineConfig({
  // [Performance]
  compressHTML: true,

  // [Basic]
  site: 'https://sukkk-zcy.github.io',
  // Deploy to a sub path
  // https://astro-pure.js.org/docs/setup/deployment#platform-with-base-path
  // base: '/astro-pure/',
  trailingSlash: 'never',
  // root: './my-project-directory',
  // Keep local development private; expose to the LAN only with an explicit --host.
  server: { host: '127.0.0.1' },
  // https://docs.astro.build/en/guides/prefetch/
  prefetch: {
    defaultStrategy: 'viewport'
  },

  // [Adapter]
  // https://docs.astro.build/en/guides/deploy/
  // GitHub Pages 使用静态输出
  // adapter: vercel(),
  // output: 'server',
  output: 'static',

  // [Redirects]
  // 标签收敛后，旧的“分类同名标签”地址仍可能被外部收藏或搜索结果引用。
  // 只保留历史上真实出现过的写法（front matter 与站内链接中的原始大小写）。
  // Windows 文件系统大小写不敏感，同时写大小写两组键会被折叠成同一个目录，
  // 而 GitHub Pages 按路径大小写精确匹配，因此不能覆盖 /tags/sdn、/tags/p4。
  // 静态托管只能为每个条目生成一个 meta refresh 页面（不是 HTTP 301），
  // 由浏览器跳转到对应的分类目录。
  redirects: {
    '/tags/SDN': '/categories/SDN',
    '/tags/P4': '/categories/P4',
    '/tags/开发工具': '/categories/Devtools'
  },
  // Local (standalone)
  // adapter: node({ mode: 'standalone' }),
  // output: 'server',

  // [Assets]
  image: {
    responsiveStyles: true,
    service: { entrypoint: 'astro/assets/services/sharp' },
    // domains: ['ghchart.rshah.org'],
    remotePatterns: [{ protocol: 'https' }]
  },
  // Enable font preloading and optimization
  // https://docs.astro.build/en/guides/fonts/
  fonts: [],

  // [Markdown]
  markdown: {
    // Astro 6.4+ only runs Markdown extensions registered on its unified
    // processor. This also lets astro-mermaid append its transform before
    // Shiki turns code blocks into highlighted HTML.
    processor: unified({
      remarkPlugins: markdownRemarkPlugins,
      rehypePlugins: markdownRehypePlugins
    }),
    // @astrojs/mdx extends these arrays when compiling blog posts. Astro 6.4+
    // deprecates them for plain Markdown, which uses `processor` above.
    remarkPlugins: markdownRemarkPlugins,
    rehypePlugins: markdownRehypePlugins,
    // https://docs.astro.build/en/guides/syntax-highlighting/
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark'
      },
      // Shiki ships no P4 grammar; without this every ```p4 block renders as
      // plain text. See src/plugins/p4-grammar.ts
      // @ts-ignore LanguageRegistration shape differs slightly between shiki versions
      langs: [p4Grammar],
      transformers: [
        // Two copies of @shikijs/types (one under node_modules
        // and another nested under @astrojs/markdown-remark → shiki).
        // Use type assertion to work around version mismatch
        // Official transformers
        // @ts-ignore this happens due to multiple versions of shiki types
        transformerNotationDiff(),
        // @ts-ignore this happens due to multiple versions of shiki types
        transformerNotationHighlight(),
        // @ts-ignore this happens due to multiple versions of shiki types
        transformerRemoveNotationEscape(),
        // Custom transformers
        // @ts-ignore this happens due to multiple versions of shiki types
        updateStyle(),
        // @ts-ignore this happens due to multiple versions of shiki types
        addTitle(),
        // @ts-ignore this happens due to multiple versions of shiki types
        addLanguage(),
        // @ts-ignore this happens due to multiple versions of shiki types
        addCopyButton(2000), // timeout in ms
        // @ts-ignore this happens due to multiple versions of shiki types
        addCollapse(15) // max lines that needs to collapse
      ]
    }
  },

  // [Integrations]
  integrations: [
    // Sitemap is normally added automatically by astro-pure. We configure it
    // explicitly so the filter keeps the canonical nested URLs
    // (/blog/<category>/<slug>) and drops the bare-filename redirect pages
    // (/blog/<slug>) that [...]id.astro generates.
    sitemap({
      filter: (page) => {
        const parts = new URL(page).pathname.split('/').filter(Boolean)
        // 已合并的标签地址只是重定向页，不进入 sitemap
        const legacyTags = new Set(['SDN', 'sdn', 'P4', 'p4', '开发工具'])
        if (parts[0] === 'tags' && parts.length === 2 && legacyTags.has(parts[1])) return false
        if (parts[0] !== 'blog') return true
        if (parts.length === 1) return true // /blog (list page)
        if (parts.length === 2) return /^\d+$/.test(parts[1]) // pagination /blog/2
        return true // /blog/<category>/<slug> canonical article URLs
      }
    }),
    // astro-pure will automatically add mdx & unocss
    // mdx(),
    // typst(),
    AstroPureIntegration(config),
    // https://github.com/astro-community/astro-mermaid
    mermaid({
      // 布局与视觉升级：base 主题 + 与博客主色调（紫调）一致的浅色配色
      // 深色模式配色由 global.css 中 .dark .mermaid 覆盖规则接管
      mermaidConfig: {
        securityLevel: 'loose',
        // base 主题允许完整自定义变量，避免默认主题的单一配色
        theme: 'base',
        themeVariables: {
          fontFamily: 'Noto Serif SC, ui-serif, Songti SC, SimSun, Georgia, serif',
          fontSize: '14px',
          // 暖色纸张配色（与站点 day 模式一致），深色模式由 global.css 覆盖接管
          primaryColor: '#f8f1e4',
          primaryBorderColor: '#d6a06a',
          primaryTextColor: '#2b231c',
          lineColor: '#b07d4b',
          secondaryColor: '#f4e8d6',
          tertiaryColor: '#eef0e2',
          secondaryBorderColor: '#dfc39c',
          tertiaryBorderColor: '#c6cfae',
          edgeLabelBackground: '#faf6ef',
          clusterBkg: '#f9f3e9',
          clusterBorder: '#e0c8a6',
          titleColor: '#2b231c',
          mainBkg: '#f8f1e4',
          nodeBorder: '#d6a06a',
          nodeTextColor: '#2b231c',
          actorBkg: '#f8f1e4',
          actorBorder: '#d6a06a',
          actorTextColor: '#2b231c',
          actorLineColor: '#b07d4b',
          signalColor: '#b07d4b',
          signalTextColor: '#2b231c',
          labelBoxBkgColor: '#fbf5ea',
          labelBoxBorderColor: '#dfc39c',
          labelTextColor: '#2b231c',
          loopTextColor: '#2b231c',
          noteBkgColor: '#efe6d6',
          noteBorderColor: '#dcc3a2',
          noteTextColor: '#2b231c',
          activationBkgColor: '#f2e4cf',
          activationBorderColor: '#d6a06a',
          sequenceNumberColor: '#fffaf3',
          sectionBkgColor: '#f8f1e4',
          altSectionBkgColor: '#fbf6ee',
          sectionBkgColor2: '#f5ead8',
          excludeBkgColor: '#f2ece2',
          taskBorderColor: '#b07d4b',
          taskBkgColor: '#f2e4cf',
          taskTextLightColor: '#fffaf3',
          taskTextColor: '#2b231c',
          taskTextDarkColor: '#2b231c',
          todayLineColor: '#c2410c',
          gridColor: '#e9dfcf',
          border1: '#d6a06a',
          border2: '#dfc39c',
          border3: '#c6cfae',
          border4: '#a8c0a0',
          border5: '#e0c48a',
          border6: '#cbb79a',
          border7: '#d8b0a0',
          border8: '#b6c3bd',
          border9: '#d8c6c6',
          background: '#f5f0eb'
        },
        flowchart: {
          curve: 'basis',
          nodeSpacing: 50,
          rankSpacing: 45,
          padding: 8,
          htmlLabels: true,
          // 输出固定像素宽度，避免大图被压缩导致文字过小
          useMaxWidth: false,
          nodeMinWidth: 120
        },
        sequence: {
          mirrorActors: false,
          useMaxWidth: false,
          actorMargin: 60,
          boxMargin: 12,
          messageMargin: 40,
          width: 160 // 参与者框宽度
        },
        gantt: {
          useMaxWidth: false,
          barHeight: 28
        },
        pie: {
          useMaxWidth: false
        },
        er: {
          useMaxWidth: false
        }
      }
    })
  ],

  // [Experimental]
  experimental: {
    // Allow compatible editors to support intellisense features for content collection entries
    // https://docs.astro.build/en/reference/experimental-flags/content-intellisense/
    contentIntellisense: true,
    // Enable SVGO optimization for SVG assets
    // https://docs.astro.build/en/reference/experimental-flags/svg-optimization/
    svgOptimizer: svgoOptimizer(),
    // Enables using the new Rust-based compiler for Astro files.
    // https://docs.astro.build/en/reference/experimental-flags/rust-compiler/
    rustCompiler: false,
    // https://docs.astro.build/en/reference/experimental-flags/queued-rendering/
    queuedRendering: {
      enabled: true
    }
  },
  vite: {
    build: {
      minify: 'esbuild',
      cssMinify: 'esbuild',
      rollupOptions: {
        output: {}
      }
    },
    ssr: {
      external: ['astro-typst', '@myriaddreamin/typst-ts-node-compiler', 'cheerio']
    }
  }
})
