import assert from 'node:assert/strict'
import test from 'node:test'
import remarkParse from 'remark-parse'
import { unified } from 'unified'

import { extractSearchText } from '../src/utils/search-content.ts'

test('搜索正文同时收录普通文本、行内代码与围栏代码', () => {
  const tree = unified()
    .use(remarkParse)
    .parse('构建前设置 `NODE_OPTIONS`，规则文件使用 `AGENTS.md`。\n\n```sh\nnpm run build\n```')

  assert.equal(
    extractSearchText(tree),
    '构建前设置 NODE_OPTIONS ，规则文件使用 AGENTS.md 。 npm run build'
  )
})

test('搜索正文不会收录链接地址或 Markdown 标记', () => {
  const tree = unified().use(remarkParse).parse('查看 [文档](https://example.com/docs) **说明**。')

  assert.equal(extractSearchText(tree), '查看 文档 说明 。')
})
