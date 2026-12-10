import assert from 'node:assert/strict'
import test from 'node:test'

import { rankDocuments, scoreDocument, tokenizeQuery } from '../src/utils/search.ts'

const doc = (input: {
  slug: string
  title: string
  description?: string
  tags?: string[]
  categories?: string[]
  content?: string
  publishDate?: string
}) => input

const sdnSeries = [
  doc({
    slug: 'blog/sdn/sdn-01-sdn-introduction',
    title: 'SDN 概述',
    description: '从传统网络的问题讲到 SDN 的控制与转发分离。',
    tags: ['SDN', 'OpenFlow', '网络'],
    categories: ['SDN'],
    content: 'SDN 的核心是把控制平面和转发平面分开。',
    publishDate: '2025-01-05T00:00:00.000Z'
  }),
  doc({
    slug: 'blog/sdn/sdn-02-architecture-deep-dive',
    title: 'SDN 三层架构',
    tags: ['SDN', '网络架构'],
    categories: ['SDN'],
    content: '应用层、控制层和基础设施层。',
    publishDate: '2025-01-12T00:00:00.000Z'
  })
]

const wslDashboard = doc({
  slug: 'blog/devtools/wsl-dashboard-guide',
  title: 'WSL Dashboard 使用指南',
  description: '在 Windows 上管理 WSL 发行版和网络实验环境。',
  tags: ['WSL', 'Windows', 'Devtools'],
  categories: ['Devtools'],
  // 正文里出现了双链目标 sdn-04-mininet-experiment，旧实现会把它当正文命中。
  content:
    '我之前的 [[sdn-04-mininet-experiment|Mininet 网络实验]] 就是在 WSL2 上跑的，平时也做嵌入式开发。',
  publishDate: '2026-11-20T00:00:00.000Z'
})

test('搜索 SDN 时，标题/标签命中排在正文双链命中之前', () => {
  const ranked = rankDocuments([wslDashboard, ...sdnSeries], 'SDN')

  assert.ok(ranked[0]?.title.startsWith('SDN'), `首条应是 SDN 系列，实际为 ${ranked[0]?.title}`)
  assert.ok(
    ranked.findIndex((item) => item.slug.includes('/sdn/')) <
      ranked.findIndex((item) => item.slug === wslDashboard.slug),
    'SDN 系列文章应排在 WSL Dashboard 之前'
  )
})

test('正文命中只作为兜底，不会因发布时间更新而压过标题命中', () => {
  const newerContentOnly = doc({
    slug: 'blog/devtools/newer-note',
    title: '终端环境记录',
    content: '这里顺带提到 SDN 和 OpenFlow。',
    publishDate: '2026-12-01T00:00:00.000Z'
  })

  const ranked = rankDocuments([newerContentOnly, ...sdnSeries], 'SDN')
  assert.ok(ranked[0]?.title.startsWith('SDN'), `首条应是 SDN 系列，实际为 ${ranked[0]?.title}`)
})

test('多词查询按各字段累加，标题与标签同时命中者优先', () => {
  const ranked = rankDocuments(
    [
      doc({
        slug: 'blog/ai-agent/context-engineering-guide',
        title: '上下文工程',
        tags: ['AI Agent', 'MCP'],
        content: '上下文里要控制 MCP 工具返回的长度。',
        publishDate: '2025-10-05T00:00:00.000Z'
      }),
      doc({
        slug: 'blog/ai-agent/mcp-protocol-guide',
        title: 'MCP 协议',
        tags: ['MCP', 'AI Agent', '协议'],
        content: 'MCP 的 Host、Client、Server 三方结构。',
        publishDate: '2025-05-15T00:00:00.000Z'
      })
    ],
    'MCP 协议'
  )

  assert.equal(ranked[0]?.title, 'MCP 协议')
})

test('标题权重高于标签，标签高于正文', () => {
  const tokens = tokenizeQuery('openflow')
  const titleHit = doc({ slug: 'a', title: 'OpenFlow 协议' })
  const tagHit = doc({ slug: 'b', title: '网络实验', tags: ['OpenFlow'] })
  const contentHit = doc({ slug: 'c', title: '实验记录', content: '用到了 OpenFlow。' })

  assert.ok(scoreDocument(titleHit, tokens) > scoreDocument(tagHit, tokens))
  assert.ok(scoreDocument(tagHit, tokens) > scoreDocument(contentHit, tokens))
})
