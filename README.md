# Sukkk 的技术博客

[阅读博客](https://sukkk-zcy.github.io/) · [文章归档](https://sukkk-zcy.github.io/archives/) · [站内搜索](https://sukkk-zcy.github.io/search/) · [RSS 订阅](https://sukkk-zcy.github.io/rss.xml)

我在这里记录网络实验、嵌入式项目、开发环境配置和 AI Agent 的使用经验。这个仓库保存文章原文和生成博客的 Astro 源码。

## 从一篇文章开始

| 专题 | 推荐起点 | 相关内容 |
| --- | --- | --- |
| [SDN](https://sukkk-zcy.github.io/categories/SDN/) | [Mininet 网络实验](https://sukkk-zcy.github.io/blog/sdn/sdn-04-mininet-experiment/) | OpenFlow、网络架构、入侵检测 |
| [P4](https://sukkk-zcy.github.io/categories/P4/) | [P4 可编程数据平面概述](https://sukkk-zcy.github.io/blog/p4/p4-01-quickstart-overview/) | 语言基础、流水线、P4Runtime |
| [嵌入式](https://sukkk-zcy.github.io/categories/Embedded/) | [Blinker 开发入门指南](https://sukkk-zcy.github.io/blog/embedded/blinker-getting-started/) | ESP32、固件烧录、空气监测 |
| [开发工具](https://sukkk-zcy.github.io/categories/Devtools/) | [Nushell + Starship 终端环境配置指南](https://sukkk-zcy.github.io/blog/devtools/nushell-starship-guide/) | WSL、PlatformIO、图床搭建 |
| [AI Agent](https://sukkk-zcy.github.io/categories/ai-agent/) | [Agent Skills](https://sukkk-zcy.github.io/blog/ai-agent/agent-skills-guide/) | MCP、提示词、上下文工程 |

想找某条命令或配置项，可以直接搜索 `NODE_OPTIONS` 这样的行内代码。搜索会综合标题、标签、分类、摘要和正文排序。阅读时，鼠标悬停在文章双链上可以预览目标文章，反向链接则能帮你找到引用当前文章的其他笔记。

发现文章错误、失效链接或页面问题，欢迎[提交反馈](https://github.com/Sukkk-zcy/Sukkk-zcy.github.io/issues/new/choose)，附上页面地址和相关段落。

## 本地运行

在仓库根目录使用 Node.js 24 和 npm。项目通过 npm workspaces 加载本地主题，按锁文件安装时需要兼容 TypeScript 的对等依赖。

```sh
npm ci --legacy-peer-deps
npm run dev
```

打开终端中显示的本地地址。要预览静态站点，依次运行 `npm run build` 和 `npm run preview`。

## 源码导航

| 要做的事 | 从这里开始 |
| --- | --- |
| 写文章或修改分类 | [Markdown / MDX 文章](src/content/blog/) · [文章字段](src/content.config.ts) · [路径规则](src/utils/content-paths.ts) |
| 调整导航和样式 | [站点配置](src/site.config.ts) · [UnoCSS](uno.config.ts) · [本地主题](packages/pure/) |
| 修改双链和预览 | [双链解析](src/plugins/remark-wikilinks.ts) · [反向链接](src/utils/backlinks.ts) · [预览脚本](src/components/scripts/wikilink-preview.ts) |
| 调整搜索 | [索引生成](src/pages/contentIndex.json.ts) · [相关性排序](src/utils/search.ts) · [搜索页](src/pages/search/index.astro) |
| 检查文章渲染 | [Markdown 插件](src/plugins/markdown-config.ts) · [RSS 正文转换](src/utils/rss-content.ts) · [回归测试](tests/) |

### 验证与发布

- `npm test` 检查首页链接、文章结构、Markdown 编译、RSS 和搜索逻辑。
- `npm run sync` 后运行 `npm run check` 生成类型并检查源码。
- `npm run test:render` 重新构建，核对文章内容、搜索索引、站内链接和锚点。
- `npm run test:browser` 重新构建，在本机 Edge 中验证搜索和双链预览。可用 `BROWSER_PATH` 指定浏览器路径。
- GitHub Actions 在 push 到 `main` 和 pull request 时自动执行上述类型检查、单元测试、渲染检查与浏览器回归，不包含部署。

`main` 保存源码。GitHub Pages 从 `gh-pages` 提供静态站点。发布时单独同步 `dist/` 的内容，保留 `.nojekyll`。提交源码不会自动部署博客。

## 许可

代码采用 [Apache License 2.0](LICENSE)，主题基于 [Astro Theme Pure](https://github.com/cworld1/astro-theme-pure)，原作者 CWorld。
