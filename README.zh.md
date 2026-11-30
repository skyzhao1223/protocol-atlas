# 协议图谱 · Protocol Atlas

[English](README.md) · **简体中文**

![protocols](https://img.shields.io/badge/protocols-499-2563eb)
![families](https://img.shields.io/badge/families-46-7c3aed)
![locales](https://img.shields.io/badge/locales-6-0891b2)
![license](https://img.shields.io/badge/license-MIT%20%2B%20CC%20BY--SA%204.0-16a34a)

一个可搜索、可筛选、可视化的协议目录。覆盖 Web、网络分层、音视频、硬件总线、工业物联网、安全、电信、行业专用等 11 个领域，收录 499 条协议，按 46 个协议族归类。

与 Wikipedia 或纯链接清单不同，这个项目的重点是把协议放进**上下文**：它属于哪一层、跑在什么承载上、用什么端口、依赖哪些下层协议、官方规范在哪。

## 功能

- 全文搜索：名称、全称、端口、标准号、协议族
- 四种视图：默认按「领域 → 协议族 → 协议」两级分组（每个族先显示 8 条，可展开）、按协议族分组、OSI 七层 / TCP/IP 四层分层图、平铺列表
- 筛选：领域、协议族、层级、承载方式、标准状态（现行 / 遗留 / 已废弃）
- 详情：官方规范直链、相关协议、依赖关系、替代关系、复制条目
- 六种界面语言：中文、English、日本語、한국어、Deutsch、Español；默认跟随浏览器
- 分组折叠：点分组标题收起该组，右上角「全部收起 / 全部展开」一键切换，收起后整页变成一份领域索引
- 深浅色主题、移动端适配、键盘快捷键（`/` 聚焦搜索）

## 多语言

界面文案、领域名称和协议族名称都有独立语言包，放在 `data/i18n.json`。当前支持 6 种：

| 代码 | 语言 | 界面 | 协议说明 |
|---|---|---|---|
| `zh` | 中文 | ✅ | ✅ 原始中文 |
| `en` | English | ✅ | ✅ 45 条人工审校，其余 454 条标记为模板生成 |
| `ja` | 日本語 | ✅ | 少量条目已翻译，其余回退到英文 |
| `ko` | 한국어 | ✅ | 少量条目已翻译，其余回退到英文 |
| `de` | Deutsch | ✅ | 少量条目已翻译，其余回退到英文 |
| `es` | Español | ✅ | 少量条目已翻译，其余回退到英文 |

**回退链**：协议说明按 `summaryI18n[当前语言]` → `summaryEn` → `summary` 顺序取值。回退到英文时，详情页会显示一行提示，说明该条目暂无当前语言的说明。协议族名称目前只有中文和英文，其余语言回退到英文。

默认**每次**访问都按浏览器语言自动匹配（`zh`/`en`/`ja`/`ko`/`de`/`es`，匹配不到用英文）。手动选某种语言后会记住该选择；在下拉里选「跟随浏览器」即可恢复自动。`?lang=ja` 可临时指定本次访问的语言。

`data/i18n.json` 中的 `locales` 声明可用语言，`ui` 是各语言的界面文案（每个语言 116 个 key，校验脚本会检查缺失）。分类名要求所有语言齐全，协议族只要求有英文名。

## 快速开始

直接用浏览器打开 `standalone.html` 即可，无需任何依赖。

本地开发：

```bash
node scripts/build.js      # 从 data/*.json 生成 data.js 与 standalone.html
node scripts/validate.js   # 校验数据完整性
node scripts/check-links.js # 检查规范链接可达性
node scripts/sync-sources.js # 同步权威源，生成 SYNC-REPORT.md
npm test                    # API 测试 + 校验 + 构建
npm run audit-specs         # 重新生成 SPEC-AUDIT.md（规范链接待修清单）
```

`node scripts/gen-en.js --dry-run` 可预览模板英文摘要的重新生成；不带 `--dry-run` 时只重写带 `summaryEnGenerated` 标记的条目，人工润色过的内容不会被覆盖。

`SPEC-AUDIT.md` 列出 `spec` 只指向组织首页的条目、被多条共用的 URL，以及缺少 `standard` 标识的条目。它是贡献者待办清单：请依据权威来源修正，不要为了缩短清单而猜 URL 或编号。

`sync-sources.js` 会从 RFC Editor 抓取 RFC 索引（约 9800 条），从 IANA 抓取服务名与端口注册表（约 6300 条），然后：

- 校验已收录协议的 `standard` 字段是否在 RFC 索引中存在、状态是否一致
- 列出尚未收录的现行 RFC 候选（按编号倒序，过滤掉历史与未知状态）
- 统计 IANA 服务名与目录条目的匹配情况

生成结果在 `SYNC-REPORT.md`。它目前是**发现工具**，不会自动改写 `protocols.json`——候选需要人工确认后按贡献流程添加。

`data/*.json` 是唯一数据源。`data.js` 和 `standalone.html` 是构建产物，不要直接编辑。

## 部署

站点是纯静态文件，运行时只需要 `index.html`、`styles.css`、`app.js`、`data.js`、`standalone.html`、`favicon.svg`、`404.html`、`catalog.html`、`sitemap.xml`、`robots.txt`、`og-image.png`、`manifest.webmanifest`.

用 GitHub Pages：

1. 仓库 Settings → Pages → Source 选 **GitHub Actions**
2. 推到 `main` 会触发 `.github/workflows/deploy.yml`：先构建，再只发布站点所需的静态文件
3. 把 `package.json` 里占位的 `repository` 换成真实仓库地址后重新构建。页脚链接、npm 元信息和许可署名都取自这一处；`bugs` 与 `homepage` 使用同一组占位 owner/repo。

CI（`.github/workflows/ci.yml`）在每次 push 和 PR 上跑校验与构建，并检查 `data.js`、`standalone.html` 是否与数据源同步——改了 `data/*.json` 但忘了 build 会直接失败。

## 数据格式

每条协议在 `data/protocols.json` 中是一条记录：

```json
{
  "id": "http3",
  "name": "HTTP/3",
  "fullName": "Hypertext Transfer Protocol 3",
  "category": "web",
  "layer": "L7",
  "transport": "QUIC/UDP",
  "ports": "443",
  "spec": "https://www.rfc-editor.org/rfc/rfc9114",
  "standard": "RFC 9114",
  "status": "current",
  "summary": "基于 QUIC 的新一代 HTTP...",
  "summaryEn": "The third major version of HTTP, built on QUIC...",
  "summaryI18n": { "ja": "QUIC 上に構築された HTTP の第 3 版..." },
  "tags": ["web", "browser", "quic"],
  "familyIds": ["http"],
  "dependsOn": ["quic"]
}
```

字段定义见 `data/schema.json`。分类见 `data/categories.json`，协议族见 `data/families.json`，语言包见 `data/i18n.json`。

`summaryI18n` 是可选的，只写实际有的语言；没写的语言按回退链取英文。

## 领域与协议族

领域和协议族是两个独立的维度，不是父子层级：一条协议只属于一个领域，但可以属于多个族。

- **领域**（`categories.json`，11 个）回答"用在哪"
- **协议族**（`families.json`，46 个）回答"和谁同源、共用哪套机制"

两者有很强的相关性但没有隶属关系：46 个族里有 26 个完全落在一个领域内，20 个跨领域（HTTP 家族 68% 在 Web，另有 6 条在存储与消息、3 条在应用服务、1 条在工业与物联网）。

为了让界面呈现"领域 → 族 → 协议"的层级，`families.json` 里每个族有一个派生的 `primaryCategory` 字段，取值是族内成员最多的那个领域：

```bash
node scripts/assign-primary.js   # 重新推导并写回 families.json
```

这个字段不要手改——`validate.js` 会按当前数据重新算一遍多数派，与 `primaryCategory` 不一致就报错。新增或调整协议后跑一次 `assign` 即可。

领域视图里，每条协议归到它在这个领域内"最主场"的族（`build.js` 计算成 `primaryFamily`），所以不会重复出现；跨领域的族会带一个「主场：某领域」的小标注。

## 深链参数

`index.html` / `standalone.html` 支持这些查询参数：

| 参数 | 取值 | 作用 |
|---|---|---|
| `lang` | `zh`、`en`、`ja`、`ko`、`de`、`es` | 指定界面语言 |
| `view` | `category`、`family`、`layer`、`list` | 选择视图 |
| `group=1` | — | `view=family` 的旧别名 |
| `model` | `osi`、`tcpip` | 选择分层模型 |
| `family` | 协议族 ID，如 `http` | 按协议族筛选 |
| `category` | 领域 ID，如 `web` | 按领域筛选 |
| `layer` / `transport` / `status` / `sort` | 筛选值 | 恢复筛选状态 |
| `q` | 搜索词 | 预填搜索框 |
| `theme` | `light`、`dark` | 指定主题 |
| `id` | 协议 ID，如 `http3` | 直接打开该协议的详情 |

可以组合使用，例如 `?lang=zh&view=layer&model=tcpip&q=tls`。工具栏的「复制视图链接」会生成当前状态的 URL；打开详情抽屉时地址栏也会同步更新。

## 贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)（中文）或 [CONTRIBUTING.en.md](CONTRIBUTING.en.md)（英文）。最简单的方式是用 Issue 模板报告缺失协议或错误。安全问题请按 [SECURITY.md](SECURITY.md) 私下报告；参与项目需遵守 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

## 许可证

- 代码：MIT，见 [LICENSE](LICENSE)
- 数据：CC BY-SA 4.0，见 [DATA-LICENSE](DATA-LICENSE)

协议名称与规范归各自标准组织所有。本项目的许可仅覆盖自己撰写的描述、分类与数据结构。

## 数据来源

RFC Editor、IANA、IEEE、W3C、OASIS、3GPP、ISO、ITU-T，以及各协议官方标准组织。
