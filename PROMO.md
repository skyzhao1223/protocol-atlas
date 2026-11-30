# Launch copy drafts / 发布文案草稿

## Hacker News — Show HN

Title: `Show HN: Protocol Atlas – 499 protocols with layers, ports and official specs`

Body:

> I built a static catalogue of 499 network, media, hardware and industry protocols.
>
> Unlike a link list, each entry carries context: which OSI layer it lives on, what it runs over, common ports, what it depends on, what superseded it, and a link to the official specification. Four views: domain → family grouping, family grouping, an OSI / TCP-IP layer diagram, and a flat list. Everything is client-side — open `standalone.html` with no build step.
>
> Sources: RFC Editor, IANA, IEEE, W3C, OASIS, 3GPP, ISO, ITU-T and the official bodies. `data/*.json` is the source of truth; a validator, link checker and source-sync script are included. `SPEC-AUDIT.md` tracks the entries whose spec link still points at an organisation homepage — contributions welcome.
>
> Site: https://skyzhao1223.github.io/protocol-atlas/
> Code: https://github.com/skyzhao1223/protocol-atlas

## V2EX — 分享创造

标题：`协议图谱：499 个协议的层级、端口、承载与官方规范，一页查清`

正文：

> 做了个纯静态的协议目录，收录 499 条协议、11 个领域、46 个协议族。
>
> 不只是链接清单：每条都有所属层级、承载方式、常见端口、依赖关系、替代关系和官方规范链接。支持领域→协议族两级分组、协议族分组、OSI 七层 / TCP-IP 四层分层图、平铺列表四种视图；六种界面语言默认跟随浏览器，深浅色、键盘搜索、一键复制当前视图链接。
>
> 数据来自 RFC Editor、IANA、IEEE、W3C、OASIS、3GPP、ISO、ITU-T 等官方源，`data/*.json` 是唯一数据源，校验/构建/链接检查脚本都在仓库里。还有 8 条规范链接只指向组织首页、140 条缺标准编号，欢迎来提 PR。
>
> 在线：https://skyzhao1223.github.io/protocol-atlas/
> 源码：https://github.com/skyzhao1223/protocol-atlas

## 掘金 — 技术文章提纲

标题：`用一张分层图，把 499 个网络协议放进同一张地图`

结构：

1. 开场：协议太多，Wikipedia 查一个是一个，缺少"它们之间是什么关系"的视角。
2. 四个视图实际截图：领域→协议族、OSI/TCP-IP 分层图、筛选与搜索、`?id=` 深链详情。
3. 数据怎么组织：领域与协议族是两个独立维度；`primaryCategory` / `primaryFamily` 的推导；常见端口、依赖、替代关系。
4. 工程实现：纯静态、无构建依赖、`data/*.json` → 构建产物；六种语言与回退链；`SPEC-AUDIT.md` 如何把内容缺口变成贡献入口。
5. 结尾：链接 + 征集贡献（模板生成的英文摘要、裸链规范页都可以认领）。

参考文案（结尾）：

> 项目开源在 GitHub，数据采用 CC BY-SA 4.0、代码 MIT。如果你发现协议层级、端口或官方链接有误，最方便的反馈方式是仓库里的 Issue 模板；也欢迎直接补一条你熟悉的协议。

## 发布注意

- HN / Lobsters 标题克制，不写 emoji、不写 "revolutionary"。
- Reddit / V2EX 先读版规，避免同日多版重复发帖。
- 所有链接用完整 HTTPS 地址，方便爬虫与社交预览。
