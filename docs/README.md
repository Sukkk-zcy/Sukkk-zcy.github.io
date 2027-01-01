# 文档索引

早期审查、修复和规划报告统一归档在 `docs/archive/`。归档文档保留原文与日期，其中的统计数字、路径、结论和待办均为当时快照，不再代表当前状态。

## 当前文档

- [README.md](../README.md)：站点简介、文章导览和阅读入口。
- [development.md](development.md)：本地运行、源码导航、测试与发布说明。
- [AGENTS.md](../AGENTS.md)：维护入口、常用命令、部署流程和项目事实。
- [package.json](../package.json)：构建、测试和检查脚本。
- [.github/workflows/ci.yml](../.github/workflows/ci.yml)：push / pull request 自动执行类型检查、单元测试、渲染检查与 Edge 浏览器回归，不包含部署。

## 历史归档

| 文档 | 日期 | 内容 | 状态说明 |
| --- | --- | --- | --- |
| [REVIEW-2026-08.md](archive/REVIEW-2026-08.md) | 2026-08-20 | 全站代码、内容与规范审查 | P0 问题已在同期修复，其余建议部分落地；仅作历史证据 |
| [BUGFIX-2026-08.md](archive/BUGFIX-2026-08.md) | 2026-08-20 | 审查后的修复与误报澄清 | 修复已生效；文中 Linux 路径和部署示例已过时 |
| [review-ui.md](archive/review-ui.md) | 2026-12-05 | 前端视觉审查与升级 | 改动已合入；文中引用的截图目录未入库 |
| [review-ia.md](archive/review-ia.md) | 2026-12-05 | 信息架构审查与整合 | 主体改动已合入；部分建议未执行 |
| [content-plan.md](archive/content-plan.md) | 2026-12-05 | 内容运营与写作计划 | 统计与选题状态停留在当时；front matter 规范和写作流程仍可参考 |

需要依据现状维护时，以源码、`package.json` 和 `AGENTS.md` 为准。
