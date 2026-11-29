# Security Policy / 安全策略

## Supported versions / 支持版本

| Version | Supported / 是否支持 |
|---|---|
| 1.5.x | ✅ |
| < 1.5 | ❌ |

## Reporting a vulnerability / 报告漏洞

Please report security issues privately via GitHub's **Report a vulnerability** form at
[`security/advisories/new`](security/advisories/new). Do not open a public issue for a
security problem.

请通过 GitHub 的「报告漏洞」入口 [`security/advisories/new`](security/advisories/new)
私下提交，不要创建公开 Issue。

## Scope / 范围

This is a static site with no server-side code, database or user accounts. The realistic
risk areas are:

- `data/*.json` feeding `innerHTML` and inline `style` values in `app.js` — contributions
  are validated (`scripts/validate.js`) but reviewers should still watch for injected
  markup or CSS.
- The build output (`data.js`, `standalone.html`) and the CI / Pages workflows in
  `.github/workflows/`.
- Third-party specification links: if one is taken over, the link on a card could lead
  somewhere unexpected.

本项目的风险点主要在：数据文件被注入 HTML/CSS、构建产物与 CI/Pages 工作流、以及第三方
规范链接被劫持。

## Response / 响应

We aim to acknowledge a report within a week and to publish a fix or mitigation before
disclosing details. / 我们争取一周内确认，修复或缓解措施发布后再公开细节。
