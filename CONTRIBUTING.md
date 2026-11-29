# 贡献指南

[English](CONTRIBUTING.en.md) · **简体中文**

谢谢你愿意完善协议图谱。这个项目的数据比代码重要，所以贡献流程围绕数据展开。

## 报告问题

用 Issue 模板最快：

- **报告缺失协议**：给出协议名、官方规范链接、所属层级、一句话说明
- **报告数据错误**：指出条目 ID 和错误字段，附上权威来源

## 新增协议条目

1. 在 `data/protocols.json` 末尾追加一条记录
2. 字段要求见 `data/schema.json`，必填字段一个不能少
3. `id` 用小写连字符格式，必须唯一
4. `spec` 必须指向官方规范或标准组织页面，不要指向博客或维基
5. `familyIds` 至少填一个，可用的族见 `data/families.json`
6. 如果新协议依赖其他协议，在 `dependsOn` 里填对方的 id（双向不必都写）
7. 运行校验与构建：

```bash
node scripts/assign-primary.js   # 族的主领域可能因你的新条目而变化
node scripts/validate.js
node scripts/build.js
```

8. 提交 PR，说明数据来源

如果新增的协议让某个族的成员多数换了领域，`validate.js` 会报 `primaryCategory` 与实际多数派不一致，跑一次 `assign-primary.js` 就会修正。

## 修改代码

`app.js`、`styles.css`、`index.html` 是源文件；`data.js` 和 `standalone.html` 是构建产物，不要直接改。改完源文件后运行 `node scripts/build.js` 重新生成产物，并把产物一起提交。

## 新增一种界面语言

界面语言由 `data/i18n.json` 驱动，加一种语言只需三步：

1. 在 `locales` 数组里加一项：`{ "code": "fr", "name": "Français", "htmlLang": "fr", "contentLocale": "en" }`
2. 复制 `ui.zh` 整包到 `ui.fr`，逐条翻译。**key 不能增删**，校验脚本会逐个比对
3. 在 `categories` 和 `categoryShorts` 里为 11 个领域补上该语言的名称（这两项要求所有语言齐全）

协议族名称只要求英文（`families` / `familyDescs`），其余语言自动回退；如果愿意，也可以按 `{ "fr": "..." }` 追加。

```bash
node scripts/validate.js   # 会报出缺失的 key 和分类名
node scripts/build.js
```

翻译时注意：

- 界面里的 `{n}`、`{v}`、`{url}`、`{layer}`、`{lang}` 是占位符，必须原样保留
- 术语保持一致：一个语言里「协议族」「领域」「层级」只用一个译法
- 不要把协议名翻译掉，`HTTP/3`、`I2C` 保持原文

## 补充某种语言的协议说明

想让某个语言的用户看到母语说明，在该条目上加 `summaryI18n`：

```json
"summaryI18n": { "ja": "QUIC 上に構築された HTTP の第 3 版。..." }
```

只写确实翻译过的语言。没写的语言会回退到 `summaryEn`，页面会显示「当前显示英文」的提示。这类 PR 标题写 `[i18n][ja] 协议名称`。

## 润色英文摘要

英文摘要中标有 `summaryEnGenerated: true` 的条目是模板生成的，欢迎润色：

1. 改写 `data/protocols.json` 里该条目的 `summaryEn`
2. 删除该条目的 `summaryEnGenerated` 字段
3. 运行 `node scripts/validate.js && node scripts/build.js`
4. 提交 PR，标题写 `[i18n] 协议名称`

润色时以官方规范为准，不要直译中文摘要的措辞。模板摘要可用 `node scripts/gen-en.js` 重新生成（只处理带 `summaryEnGenerated` 标记的条目，`--dry-run` 预览）；人工润色过的摘要不会被覆盖。

## 数据许可

提交即表示你同意自己的贡献以 CC BY-SA 4.0 发布，见 DATA-LICENSE。

## 命名约定

- 协议名保留官方写法：`HTTP/3`、`I2C`、`OAuth 2.0`
- 中文描述一句话说清用途，不要写历史沿革
- 端口未知写 `动态`，无端口概念写 `无`
- 非分层格式（编解码、数据表示）的 `layer` 写 `—`
