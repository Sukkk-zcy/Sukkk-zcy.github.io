<h1 align="center">Sukkk 的技术博客</h1>

<p align="center">
  <a href="https://sukkk-zcy.github.io/">博客</a> ·
  <a href="https://sukkk-zcy.github.io/archives/">归档</a> ·
  <a href="https://sukkk-zcy.github.io/search/">搜索</a> ·
  <a href="https://sukkk-zcy.github.io/rss.xml">RSS</a>
</p>

记录网络实验、嵌入式项目、开发环境配置和 AI Agent 的使用经验。这个仓库保存文章原文和生成博客的 Astro 源码。

## 从这里开始

| 专题 | 推荐起点 | 相关内容 |
| --- | --- | --- |
| [SDN](https://sukkk-zcy.github.io/categories/SDN/) | [Mininet 网络实验](https://sukkk-zcy.github.io/blog/sdn/sdn-04-mininet-experiment/) | OpenFlow、网络架构、入侵检测 |
| [P4](https://sukkk-zcy.github.io/categories/P4/) | [P4 可编程数据平面概述](https://sukkk-zcy.github.io/blog/p4/p4-01-quickstart-overview/) | 语言基础、流水线、P4Runtime |
| [嵌入式](https://sukkk-zcy.github.io/categories/Embedded/) | [Blinker 开发入门指南](https://sukkk-zcy.github.io/blog/embedded/blinker-getting-started/) | ESP32、固件烧录、空气监测 |
| [开发工具](https://sukkk-zcy.github.io/categories/Devtools/) | [Nushell + Starship 终端环境配置指南](https://sukkk-zcy.github.io/blog/devtools/nushell-starship-guide/) | WSL、PlatformIO、图床搭建 |
| [AI Agent](https://sukkk-zcy.github.io/categories/ai-agent/) | [Agent Skills](https://sukkk-zcy.github.io/blog/ai-agent/agent-skills-guide/) | MCP、提示词、上下文工程 |

## 阅读体验

- **全文搜索**：标题、标签、摘要、正文和行内代码统一进入索引，按相关性排序；`NODE_OPTIONS`、`AGENTS.md` 这类技术词也能直接搜到。
- **双链与预览**：文章中的 `[[双链]]` 连接相关笔记，鼠标悬停即可预览目标文章，反向链接用来回溯引用来源。
- **知识索引**：分类、标签和知识图谱按主题聚合文章，归档页按时间浏览全部内容。

## 本地运行

需要 Node.js 24 和 npm。项目通过 npm workspaces 加载本地主题。

```sh
npm ci --legacy-peer-deps
npm run dev
```

`npm run build` 生成静态站点，`npm run preview` 启动本地预览。源码导航、测试和发布说明见 [docs/development.md](docs/development.md)。

## 反馈

发现文章错误、失效链接或页面问题，欢迎[提交反馈](https://github.com/Sukkk-zcy/Sukkk-zcy.github.io/issues/new/choose)，附上页面地址和相关段落。

## 许可

代码采用 [Apache License 2.0](LICENSE)，主题基于 [Astro Theme Pure](https://github.com/cworld1/astro-theme-pure)，原作者 CWorld。
