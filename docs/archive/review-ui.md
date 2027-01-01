# 博客前端视觉审查与「高级感」升级（分支 A：UI）

> 历史文档（已归档）：2026-12-05 的 UI 审查与落地记录。文中提到的截图目录 `docs/ui-screenshots/` 未纳入仓库。

- 分支：`try/claude/blog-ui`
- 日期：2026-12-05
- 范围：全局样式与设计令牌、首页、文章页模板、博客列表页；不改文章内容、不改路由、不升级依赖主版本。
- 验证环境：Windows 11、Node.js / npm、Astro 6.4.8，本地 `astro dev`（127.0.0.1:4321）与 `astro build`。

## 一、现状

**技术栈**：Astro 6.4.8 静态站点 + MDX 内容集合；样式以 UnoCSS（`presetMini` + `presetTypography`）为主，`src/assets/styles/app.css` 与 `global.css` 提供全局 CSS；主题组件在 `packages/pure`（本地 workspace，astro-pure 1.4.6）。深浅色由 `html.dark` / `html[data-theme='dark']` 与 `localStorage` 控制。

**页面结构**：

- 首页 `src/pages/index.astro`：全屏 Hero（头像、站名、描述、三个入口按钮、社交图标、滚动提示）+ Bento 网格（`src/components/bento/`）+ 外部随机引用。
- 文章页 `src/layouts/ContentLayout.astro` + `src/layouts/BlogPost.astro`：三栏（左阅读工具/进度、中间正文、右目录），`packages/pure/components/pages/Hero.astro` 负责标题区。
- 列表页 `src/pages/blog/[...page].astro`：知识索引 Hero + 入口卡 + 文章流 + 分类/标签发现区。
- 排版主入口：`src/site.config.ts` 的 `integ.typography` 与 `uno.config.ts` 的 `cssExtend`；两处共同决定 `.prose` 的标题、引用、表格、行内代码样式。

**审查方式**：逐文件读样式与模板，结合 1440×900 桌面与 390×844 移动端、明暗两套主题的实际渲染截图（ego-browser / Chromium），并用 `astro check`、`npm test`、`astro build` 做回归。本文档中的字号、颜色均为源码实际值，不是估算。

## 二、问题清单

优先级：**严重**＝功能或可读性受损；**中**＝明显影响质感与一致性；**轻**＝细节优化。

| #   | 问题                                                                                                                                                | 位置                                                                                           | 优先级 | 处理                                                                                                        |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| 1   | `--font-mono` 从未定义，`ArticleRail`、博客列表等 12+ 处 `font-family: var(--font-mono)` 静默回退到浏览器默认等宽字体，等宽排版不可控               | `src/assets/styles/app.css`（缺失定义）、`ArticleRail.astro`、`src/pages/blog/[...page].astro` | 严重   | 已在 `:root` 定义 `--font-mono`（JetBrains Mono → Cascadia Code → SF Mono → Consolas 回退链）               |
| 2   | `--destructive`、`--accent`、`--primary-foreground` 未定义：草稿标记、断链样式失效，知识索引第三张统计卡 `hsl(var(--accent) / 0.72)` 为无效值       | `app.css`、`KnowledgeIndexHero.astro`、`blog/[...page].astro`                                  | 严重   | 已补齐三个变量（明暗两套）；统计卡改为统一中性背景，不再依赖 `--accent` 渐变                                |
| 3   | 中文正文被强制假斜体：`blockquoteStyle: 'italic'` 与文章描述外层 `italic`，中文没有真斜体，浏览器合成倾斜，笔画变形                                 | `src/site.config.ts`、`packages/pure/components/pages/Hero.astro`、`uno.config.ts`             | 严重   | 引用改为 `normal` 字重直排，改用左侧细线与浅底区分层级；文章描述改为普通段落                                |
| 4   | 首页劫持滚动：在 Hero 区间向上滚动会自动滚回顶部，用户无法停在中间阅读                                                                              | `src/pages/index.astro`（原 `handleScroll`）                                                   | 严重   | 已删除整段自动回滚逻辑与相关滚动监听                                                                        |
| 5   | 移动端「从这里开始」卡片内容被裁：固定 `row-span-3`（420px）+ 内部 `overflow-y-auto`，第三条路径及末尾链接需要卡片内二次滚动，实际被截断            | `src/components/bento/widgets/StartHereWidget.astro`                                           | 严重   | 移动端改为 `row-span-4`，桌面维持 `md:row-span-2`；三条路径与全部链接完整可见                               |
| 6   | 知识关联列表在窄屏横向溢出后被裁剪：子容器实际宽 502px，正文容器仅 358px，右半部分不可见                                                            | `src/components/blog/ArticleKnowledge.astro`                                                   | 严重   | 网格改为 `grid-template-columns: minmax(0, 1fr)`，子项 `min-width: 0`                                       |
| 7   | 视口底部硬边：`#highlight-gradient` 固定 `h-screen`，渐变到 100vh 处突然截断，形成一条水平分界                                                      | `src/layouts/BaseLayout.astro`                                                                 | 中     | 透明度 0.25→0.14，并在底部 78% 处用 `mask-image` 淡出                                                       |
| 8   | 首屏过高且空：`min-h-[calc(100vh-4rem)]` 在大屏上留下大面积空白                                                                                     | `src/pages/index.astro`                                                                        | 中     | 改为 `calc(76svh-4rem)`，滚动提示下移并弱化                                                                 |
| 9   | 强调色泛滥：9 个 Bento 组件各自硬编码 `#fb7299/#10b981/#00d2d3/#a855f7/#eab308/#8a7fb8/#3b82f6/#f43f5e/#f97316`，hover 还有彩色 glow 与青色整卡反色 | `src/components/bento/*`、`BentoCard.astro`                                                    | 中     | 卡片表面统一 `bg-card` + `border`，彩色仅保留小圆点/图标等小面积标识；hover 只保留 2px 上浮、边框与中性阴影 |
| 10  | 动效噪音：任意链接 hover 都让头像旋转 360°；滚动提示无限 bounce + pulse；卡片 hover `scale(1.01)` + 彩色光晕                                        | `src/pages/index.astro`、`BentoCard.astro`、`CustomHeader.astro`                               | 中     | 删除头像旋转、bounce/pulse、整卡缩放；入场改为一次 320ms 淡入上移；全局保留 `prefers-reduced-motion` 降级   |
| 11  | 正文层级弱：正文 16px/1.75，标题字重 500，H1 仅 24–30px                                                                                             | `src/site.config.ts`、`uno.config.ts`、`Hero.astro`                                            | 中     | 正文 17px/1.85，标题 600 字重 + `-0.01em` 字距；文章 H1 28/34px，描述 14/16px                               |
| 12  | 元信息与标签字号过小：10–12px 大量出现（`0.62rem`–`0.78rem`），中文在 12px 以下清晰度差                                                             | `ArticleRail.astro`、`blog/[...page].astro`、`StartHereWidget.astro`、`ArticleOverview.astro`  | 中     | 统一上调到 11–14px 区间，正文型描述升到 14px                                                                |
| 13  | 文章标题区分隔线只有 1/3 宽，与左对齐标题脱节                                                                                                       | `Hero.astro`                                                                                   | 中     | 改为全宽 1px 细分隔线，间距随断点收紧                                                                       |
| 14  | TOC 标题全大写常规字重，视觉权重高于其导航属性；目录项 `text-foreground/75` 与正文抢注意力                                                          | `packages/pure/components/pages/TOC.astro`、`TOCHeading.astro`                                 | 中     | 改为 11px、600 字重、0.12em 字距的次级标签；目录项改 `text-muted-foreground`，选中态用主色 + 浅底           |
| 15  | 右侧目录滚动条为系统深色轨道 + 上下箭头，贯穿大半个视口，像一条多余竖线                                                                             | `ContentLayout.astro`、`TOC.astro`                                                             | 中     | 轨道透明、滑块 4px、默认 18% 透明度，hover 提高到 32%                                                       |
| 16  | 顶栏交互不一致：部分图标按钮带边框、部分没有；`not-top` 状态无背景，内容从标题栏下穿过                                                              | `src/components/CustomHeader.astro`                                                            | 中     | 统一 32px 无边框图标按钮 + muted hover；`not-top` 使用 82% 背景 + 16px 模糊与 `shadow-sm`                   |
| 17  | 代码块无边框、背景与正文区分弱，字号与圆角不统一                                                                                                    | `src/assets/styles/global.css`                                                                 | 中     | 增加 1px 边框、`--radius-md` 圆角、等宽字体与 14px/1.7 行高                                                 |
| 18  | 博客列表卡片正文 13px、标签 10px、日期 10.5px，信息密度高但阅读吃力                                                                                 | `src/pages/blog/[...page].astro`                                                               | 中     | 描述升到 14px/1.7，元信息 11–12px，标题字重 640→600、字距 −0.02em                                           |
| 19  | 知识索引 Hero 字距 −0.055em 对中文过紧，三张统计卡用了三套不同渐变                                                                                  | `src/components/KnowledgeIndexHero.astro`                                                      | 中     | 字距改 −0.03em、字重 600、字号 clamp(2rem, 5vw, 3.25rem)；统计卡统一中性表面                                |
| 20  | 首页 Bento 卡片 hover 的彩色 glow 与整卡反色在深色模式下对比突兀                                                                                    | `BentoCard.astro`                                                                              | 轻     | 一并移除，改为极淡的主题色阴影                                                                              |
| 21  | 博客列表无封面卡片固定 `min-height: 11.5rem`，描述与页脚之间留白偏多                                                                                | `blog/[...page].astro`                                                                         | 轻     | 未改（涉及卡片节奏，留待下一轮统一评估）                                                                    |
| 22  | GitHub 贡献图在 390px 下被压缩到难以辨认                                                                                                            | `GithubWidget.astro`                                                                           | 轻     | 未改（作为装饰图形可接受；若需可读需改为可横向滚动）                                                        |
| 23  | 首页引用依赖 `dummyjson.com`，网络慢时显示 `Loading...`                                                                                             | `src/site.config.ts` `integ.quote`                                                             | 轻     | 未改（现有外部依赖，不在本轮范围）                                                                          |
| 24  | 首页 Profile 卡片重复站点描述，与 Hero 信息重复                                                                                                     | `ProfileWidget.astro`                                                                          | 轻     | 未改（内容取舍问题，非样式缺陷）                                                                            |

## 三、设计方向与令牌

核心思路是「减少同时出现的强调手段」：颜色只在一个主色相上做明度变化，表面用中性色分层，字号/间距用固定比例，动效只保留 120–320ms 的状态过渡。这样页面不会靠渐变、发光和动画堆质感，而是靠层级、留白和稳定的排版节奏。

### 3.1 颜色

主色只保留紫色一个色相（`267`），明暗两套各自调整饱和度与亮度：

| 令牌                   | 亮色          | 暗色          | 用途                       |
| ---------------------- | ------------- | ------------- | -------------------------- |
| `--primary`            | `267 42% 48%` | `267 62% 74%` | 链接、选中态、强调点       |
| `--primary-foreground` | `0 0% 100%`   | `240 10% 8%`  | 主色底上的文字             |
| `--foreground`         | `240 10% 8%`  | `240 10% 96%` | 主文字                     |
| `--muted-foreground`   | `240 4% 34%`  | `240 5% 70%`  | 次级文字（对背景 ≥ 4.5:1） |
| `--background`         | `240 20% 99%` | `240 16% 6%`  | 页面底色                   |
| `--muted`              | `240 6% 96%`  | `240 6% 12%`  | 浅底块、引用底             |
| `--card`               | `0 0% 100%`   | `240 6% 15%`  | 卡片表面                   |
| `--accent`             | `267 38% 96%` | `267 24% 20%` | 主色浅底                   |
| `--border`             | `240 6% 90%`  | `240 6% 19%`  | 分隔线、卡片描边           |
| `--destructive`        | `0 64% 48%`   | `0 62% 60%`   | 草稿、错误                 |

使用规则：大面积只使用 `background / card / muted`；`primary` 只出现在链接、选中态和小面积标识；不再为每张卡片分配独立色相。

### 3.2 字体与字号

- `--font-sans`：`-apple-system → Segoe UI → PingFang SC → Hiragino Sans GB → Microsoft YaHei → Noto Sans SC`，中西文统一字族，避免中文回退到宋体。
- `--font-mono`：`JetBrains Mono → Cascadia Code → SF Mono → Consolas → Menlo`。
- 字号阶：`--text-xs 12px`、`--text-sm 14px`、`--text-base 16px`、`--text-md 17px`、`--text-lg 20px`、`--text-xl 24px`、`--text-2xl 30px`、`--text-3xl 36px`、`--text-display clamp(40px, 24px+3vw, 56px)`。
- 行高：`--leading-tight 1.2`（标题）、`--leading-normal 1.6`（界面）、`--leading-relaxed 1.85`（中文长文）。
- 标题统一 600 字重，负字距只用于拉丁字母为主的展示标题，中文标题控制在 `-0.01em` 至 `-0.02em`。

### 3.3 间距、圆角、阴影、动效

- 间距：`4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64 / 80 / 96px`（`--space-1`…`--space-24`）。
- 圆角：`--radius-sm 6px`、`--radius-md 10px`、`--radius-lg 14px`、`--radius-xl 18px`、`--radius-2xl 24px`、`--radius-full 999px`。
- 阴影：`--shadow-xs/sm/md/lg` 四级，暗色主题单独加深；卡片默认 `xs`，hover `md`。
- 动效：`--duration-fast 120ms`、`--duration-base 200ms`、`--duration-slow 320ms`；`--ease-standard cubic-bezier(0.2,0,0,1)`、`--ease-out cubic-bezier(0.16,1,0.3,1)`。
- 全局 `prefers-reduced-motion: reduce` 下取消动画与平滑滚动。

### 3.4 版面建议（已落地）

- **首页**：Hero 从满屏改为 76svh，头像 104px、标题 36/48px、描述 16/18px、入口按钮改为低对比描边胶囊；内容区紧跟其后，避免首屏只剩空白。Bento 卡片改为白/深灰表面 + 1px 边框，间距 16px，hover 只上浮 2px。
- **文章页**：标题区按「元信息 13px → H1 28/34px → 描述 14/16px → 全宽分隔线」建立四级层次；正文 17px/1.85；引用改为浅底 + 左侧细线；表格表头加浅底、单元格 0.6em/0.75em；代码块加边框并与正文分离。
- **列表页**：统计卡统一中性表面，标题区字号收敛；文章卡片元信息、描述、标签整体上调 1–2px，减少「小字堆叠」。

## 四、改动摘要

| 文件                                                           | 改动                                                                                                              |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `src/assets/styles/app.css`                                    | 重写设计令牌层：补齐颜色/字体/字号/间距/圆角/阴影/动效；新增全局排版、选区、焦点、平滑滚动与 reduced-motion 规则  |
| `uno.config.ts`                                                | 正文/链接颜色改用令牌；标题 600 字重与字距；引用改为浅底+左侧细线、去斜体与装饰引号；表格字号/表头/单元格间距调整 |
| `src/site.config.ts`                                           | 排版类改为 `prose text-[1.0625rem] leading-[1.85]`；引用 `blockquoteStyle: 'normal'`                              |
| `src/components/BaseHead.astro`                                | body 字体改为 `var(--font-sans)`                                                                                  |
| `src/layouts/BaseLayout.astro`                                 | 顶部高亮渐变降低透明度并加底部遮罩淡出                                                                            |
| `src/components/CustomHeader.astro`                            | 导航与图标按钮统一为 muted/悬停态；`not-top` 毛玻璃背景与阴影；移除头像旋转脚本                                   |
| `src/pages/index.astro`                                        | Hero 高度/字号/头像/按钮/滚动提示重做；删除滚动劫持、头像旋转、bounce/pulse 与多段入场动画，改为一次淡入          |
| `src/components/bento/BentoCard.astro`                         | 卡片改为 `bg-card` + 边框 + 中性阴影；删除彩色 glow / `hover-invert`；hover 仅上浮 2px                            |
| `src/components/bento/widgets/*`                               | 六个首页卡片去掉硬编码彩虹色与大阴影/缩放，统一标题字重、字号与图标容器；StartHere 移动端行高改为 4 行            |
| `packages/pure/components/pages/Hero.astro`                    | 文章 H1 放大到 28/34px、600 字重；描述改普通段落；元信息 13px；分隔线全宽                                         |
| `packages/pure/components/pages/TOC.astro`、`TOCHeading.astro` | 目录标题改为小号字距标签；目录项颜色/圆角/滚动条收敛                                                              |
| `src/components/blog/ArticleOverview.astro`                    | 阅读导览卡片字号、间距、圆角统一到令牌                                                                            |
| `src/components/blog/ArticleRail.astro`                        | 进度文字、标题、按钮字号上调                                                                                      |
| `src/components/blog/ArticleKnowledge.astro`                   | 修复窄屏横向溢出裁剪                                                                                              |
| `src/components/KnowledgeIndexHero.astro`                      | 标题字距/字重/字号收敛；统计卡统一中性表面；修复 `--accent` 依赖                                                  |
| `src/pages/blog/[...page].astro`                               | 列表页元信息、描述、标签、发现区字号整体上调；标题字重与字距统一                                                  |
| `src/layouts/ContentLayout.astro`                              | 左右侧栏滚动条透明化收窄，消除深色轨道                                                                            |
| `src/assets/styles/global.css`                                 | 代码块增加边框、等宽字体、14px/1.7 行高与统一圆角                                                                 |
| `docs/ui-screenshots/`                                         | 新增改动前后截图（见第六节）                                                                                      |

未改动：文章 `.mdx` 内容、路由、依赖版本、部署流程；`package-lock.json` 的改动在本轮开始前已存在，未由本轮产生。

## 五、验证结果

以下均为本分支最终代码的实际执行结果（2026-12-05）：

| 项目            | 命令                                                    | 结果                                                                                  |
| --------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 回归测试        | `npm test`                                              | 22 项全部通过（首页链接、RSS、文章 UI、Markdown/MDX 渲染）                            |
| 类型检查        | `NODE_OPTIONS=--max-old-space-size=8192 npm run check`  | 180 个文件，0 errors / 0 warnings / 0 hints                                           |
| 静态构建        | `NODE_OPTIONS=--max-old-space-size=8192 npm run build`  | 74 个页面构建成功，耗时 26.32s（最后一次改动后重跑）                                  |
| 浏览器渲染      | ego-browser（Chromium），1440×900 与 390×844，明/暗主题 | 首页、文章页、列表页均正常；移动端 StartHere 三条路径完整显示；知识关联区不再横向溢出 |
| 控制台/构建告警 | `astro check` / `astro build`                           | 仅有既存的 `markdown.remarkPlugins` 弃用提示与 astro-mermaid 初始化日志，无新增错误   |

未覆盖：Safari / Firefox 实机、真机触控、Lighthouse 分数、全站逐页视觉回归；外部引用接口（dummyjson）在慢网下仍会短暂显示 `Loading...`。

## 六、截图

目录：`docs/ui-screenshots/`

**改动前（基线）**

- `00-home-before-light.png`（实际为深色首屏）、`01-home-before-full-light.png`
- `02-article-before-full-light.png`
- `03-home-before-1440.png`、`04-article-before-1440.png`
- `05-home-before-mobile-light.png`

**改动后**

- `10-home-after-1440-light.png` / `11-home-after-full-light.png`
- `12-home-after-1440-dark.png`
- `13-blog-after-1440-light.png` / `14-blog-after-full-light.png`
- `15-article-after-1440-light.png` / `16-article-after-full-light.png`
- `17-article-after-1440-dark.png`
- `18-home-after-mobile-light.png` / `19-home-after-mobile-full-light.png`
- `20-article-after-mobile-light.png` / `21-article-after-mobile-full-light.png`

截图中的差异集中在：首屏高度与留白、按钮与图标对比度、卡片表面与 hover、文章标题层级、引用/表格/代码块、TOC 与侧栏滚动条、移动端 StartHere 完整性。

## 七、后续建议（不在本轮范围）

1. 统一博客列表卡片在「有封面/无封面」两种状态下的最小高度与留白节奏。
2. GitHub 贡献图在窄屏改为可横向滚动或按容器裁剪，而不是整体压缩。
3. 为引用接口增加本地兜底文案或缓存，避免 `Loading...` 长时间可见。
4. 若要继续提升，可考虑为文章页加入阅读进度吸附高亮（当前已有百分比，但目录与正文滚动联动可更精确），以及在 `prefers-reduced-motion` 下提供手动关闭入场动画的开关。
