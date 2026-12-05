import type { CardListData, Config, IntegrationUserConfig, ThemeUserConfig } from 'astro-pure/types'

export const theme: ThemeUserConfig = {
  // [Basic]
  title: 'Sukkk',
  author: 'Sukkk',
  description: '记录技术笔记和成长历程',
  favicon: '/favicon/favicon.svg',
  socialCard: '/og-cover.png',
  locale: {
    lang: 'zh-CN',
    attrs: 'zh_CN',
    dateLocale: 'zh-CN',
    dateOptions: {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }
  },
  logo: {
    src: '/src/assets/avatar.png',
    alt: 'Sukkk'
  },

  titleDelimiter: '•',
  prerender: true,
  npmCDN: 'https://cdn.jsdelivr.net/npm',

  head: [],
  customCss: [],

  header: {
    // 顶层导航只保留“内容入口”：博客 / 分类 / 归档 / 友链 / 关于。
    // 标签是跨目录的二级维度，入口在 /blog 的“沿标签发现”、每篇文章的标签
    // 以及页头的标签云按钮，不再占用顶层导航位。
    menu: [
      { title: '博客', link: '/blog' },
      { title: '分类', link: '/categories' },
      { title: '归档', link: '/archives' },
      { title: '友链', link: '/links' },
      { title: '关于', link: '/about' }
    ]
  },

  footer: {
    year: `© ${new Date().getFullYear()}`,
    links: [],
    credits: true,
    social: [
      { icon: 'github', label: 'GitHub', href: 'https://github.com/Sukkk-zcy' },
      { icon: 'rss', label: 'RSS', href: '/rss.xml' }
    ]
  },

  content: {
    externalLinks: {
      content: ' ↗',
      properties: { style: 'user-select:none' }
    },
    blogPageSize: 8,
    share: ['weibo', 'x', 'bluesky']
  }
}

export const integ: IntegrationUserConfig = {
  links: {
    logbook: [],
    applyTip: [],
    cacheAvatar: false
  },
  quote: {
    server: 'https://dummyjson.com/quotes/random',
    target: `(data) => (data.quote.length > 80 ? \`\${data.quote.slice(0, 80)}...\` : data.quote || 'Error')`
  },
  typography: {
    class: 'prose text-[1.0625rem] leading-[1.85]',
    blockquoteStyle: 'normal',
    inlineCodeBlockStyle: 'modern'
  },
  mediumZoom: {
    enable: true,
    selector: '.prose .zoomable',
    options: {
      className: 'zoomable'
    }
  },
  waline: {
    enable: false
  },
  giscus: {
    enable: false,
    repo: '',
    repoId: '',
    category: '',
    categoryId: ''
  }
}

export const terms: CardListData = {
  title: 'Terms content',
  list: []
}

const config = { ...theme, integ } as Config
export default config
