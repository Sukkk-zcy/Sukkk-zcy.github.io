# 本地开发与维护

本文件保留源码导航、验证命令和发布说明；面向读者的站点入口和文章导览见根目录 [README.md](../README.md)，完整维护约定见 [AGENTS.md](../AGENTS.md)。

## 环境与本地运行

在仓库根目录使用 Node.js 24 和 npm。项目通过 npm workspaces 加载本地主题，按锁文件安装时需要兼容 TypeScript 的对等依赖。

```sh
npm ci --legacy-peer-deps
npm run dev
```

打开终端中显示的本地地址。要预览静态站点，依次运行 `npm run build` 和 `npm run preview`。

## 源码导航

| 要做的事 | 从这里开始 |
| --- | --- |
| 写文章或修改分类 | [Markdown / MDX 文章](../src/content/blog/) · [文章字段](../src/content.config.ts) · [路径规则](../src/utils/content-paths.ts) |
| 调整导航和样式 | [站点配置](../src/site.config.ts) · [UnoCSS](../uno.config.ts) · [本地主题](../packages/pure/) |
| 修改双链和预览 | [双链解析](../src/plugins/remark-wikilinks.ts) · [反向链接](../src/utils/backlinks.ts) · [预览脚本](../src/components/scripts/wikilink-preview.ts) |
| 调整搜索 | [索引生成](../src/pages/contentIndex.json.ts) · [相关性排序](../src/utils/search.ts) · [搜索页](../src/pages/search/index.astro) |
| 检查文章渲染 | [Markdown 插件](../src/plugins/markdown-config.ts) · [RSS 正文转换](../src/utils/rss-content.ts) · [回归测试](../tests/) |

## 验证

- `npm test` 检查首页链接、文章结构、Markdown 编译、RSS 和搜索逻辑。
- `npm run sync` 后运行 `npm run check` 生成类型并检查源码。
- `npm run test:render` 重新构建，核对文章内容、搜索索引、站内链接和锚点。
- `npm run test:browser` 重新构建，在本机 Edge 中验证搜索和双链预览。可用 `BROWSER_PATH` 指定浏览器路径。
- GitHub Actions 在 push 到 `main` 和 pull request 时自动执行上述类型检查、单元测试、渲染检查与浏览器回归，不包含部署。

## 发布

`main` 保存源码。GitHub Pages 从 `gh-pages` 提供静态站点。发布时单独同步 `dist/` 的内容，保留 `.nojekyll`；发布前核验远端分支、保留回滚引用并确认构建产物，具体流程见 [AGENTS.md](../AGENTS.md)。提交源码不会自动部署博客。
