import type { Root } from 'mdast'
import { visit } from 'unist-util-visit'

/** 提取可检索正文，保留普通文本、行内代码与围栏代码。 */
export function extractSearchText(node: Root): string {
  const textParts: string[] = []

  visit(node, (node) => {
    if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'code') {
      textParts.push(node.value)
    }
  })

  return textParts.join(' ').replace(/\s+/g, ' ').trim()
}
