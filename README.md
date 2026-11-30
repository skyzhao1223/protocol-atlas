# Protocol Atlas · 协议图谱

**English** · [简体中文](README.zh.md)

![protocols](https://img.shields.io/badge/protocols-499-2563eb)
![families](https://img.shields.io/badge/families-46-7c3aed)
![locales](https://img.shields.io/badge/locales-6-0891b2)
![license](https://img.shields.io/badge/license-MIT%20%2B%20CC%20BY--SA%204.0-16a34a)

A searchable, filterable, visual catalogue of network protocols. 499 entries across 11 domains — web, network layers, audio/video, hardware buses, industrial IoT, security, telecom, and vertical industries — grouped into 46 protocol families.

Unlike Wikipedia or a bare link list, the point here is **context**: which layer a protocol belongs to, what it runs over, which ports it uses, what it depends on, and where the official specification lives.

## Features

- Full-text search over name, full name, ports, standard identifiers and family
- Four views: default two-level grouping by domain → protocol family (8 cards per family, expandable), grouping by protocol family, an OSI 7-layer / TCP-IP 4-layer diagram, and a flat list
- Collapsible groups: click a group title to fold it, or use Collapse all / Expand all in the toolbar — collapsed, the page turns into a domain index
- Filters: domain, family, layer, transport, standard status (current / legacy / deprecated)
- Details: direct specification link, related protocols, dependency and supersession links, copy entry
- Six UI languages: 中文, English, 日本語, 한국어, Deutsch, Español — follows the browser by default
- Light and dark themes, mobile layout, keyboard shortcut (`/` focuses search)

## Languages

UI strings, domain names and family names all live in `data/i18n.json`.

| Code | Language | UI | Protocol descriptions |
|---|---|---|---|
| `zh` | 中文 | ✅ | ✅ original |
| `en` | English | ✅ | ✅ 45 reviewed, the other 454 flagged as template-generated |
| `ja` | 日本語 | ✅ | a few entries translated, rest fall back to English |
| `ko` | 한국어 | ✅ | a few entries translated, rest fall back to English |
| `de` | Deutsch | ✅ | a few entries translated, rest fall back to English |
| `es` | Español | ✅ | a few entries translated, rest fall back to English |

**Fallback chain**: `summaryI18n[locale]` → `summaryEn` → `summary`. When the page falls back to English, the detail panel shows a note saying no translation exists yet for that entry. Family names are currently Chinese and English only; other locales fall back to English.

By default the UI follows the browser language on **every** visit (matching `zh`, `en`, `ja`, `ko`, `de`, `es`; otherwise English). Choosing a specific language remembers that choice; selecting **Follow browser** returns to automatic switching. `?lang=ja` forces a language for one visit.

Every locale needs all 116 UI keys; the validator reports anything missing. Domain names are required in every locale, family names only in English.

## Quick start

Open `standalone.html` in a browser — no dependencies, no build step.

For local development:

```bash
node scripts/build.js       # generate data.js and standalone.html from data/*.json
node scripts/validate.js    # check data integrity
node scripts/check-links.js # check that specification links resolve
node scripts/sync-sources.js # sync authoritative sources, writes SYNC-REPORT.md
npm test                    # API tests + validation + build
npm run audit-specs         # regenerate SPEC-AUDIT.md (spec-link work queue)
```

`node scripts/gen-en.js --dry-run` previews regeneration of template-generated English summaries; without `--dry-run` it rewrites only entries flagged `summaryEnGenerated` and never touches human-reviewed text.

`SPEC-AUDIT.md` lists entries whose `spec` is only an organisation homepage, URLs shared by several entries, and entries missing a `standard` identifier. It is a contributor work queue: fix entries from authoritative sources, never by guessing.

`sync-sources.js` pulls the RFC index from the RFC Editor (~9,800 entries) and the IANA service-name and port registries (~6,300 entries), then validates each `standard` value against the real record, lists current RFCs that are not yet in the catalogue, and reports IANA service-name coverage.

It is a **discovery tool**: it never writes to `protocols.json`. Candidates are confirmed by hand and added through the contribution flow.

`data/*.json` is the single source of truth. `data.js` and `standalone.html` are build artefacts — don't edit them directly.

## Deployment

The site is static. At runtime it only needs `index.html`, `styles.css`, `app.js`, `data.js`, `standalone.html`, `favicon.svg`, `404.html`, `catalog.html`, `sitemap.xml`, `robots.txt`, `og-image.png` and `manifest.webmanifest`.

With GitHub Pages:

1. Repository Settings → Pages → Source: **GitHub Actions**
2. A push to `main` runs `.github/workflows/deploy.yml`, which builds and publishes the static site files
3. Replace the placeholder `repository` in `package.json` with the real repo URL and rebuild. This single field feeds the page footer, the npm metadata and the licence attribution; `bugs` and `homepage` use the same placeholder owner/repo.

CI (`.github/workflows/ci.yml`) validates and builds on every push and pull request, then fails if `data.js` or `standalone.html` is out of date with the data source — editing `data/*.json` without rebuilding breaks the build on purpose.

## Data format

Each protocol is one record in `data/protocols.json`:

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

Field definitions are in `data/schema.json`; domains in `data/categories.json`, families in `data/families.json`, language packs in `data/i18n.json`.

`summaryI18n` is optional — include only languages that actually have a translation. Everything else falls back along the chain described above.

## Domains and protocol families

Domains and families are two independent dimensions, not a parent-child hierarchy: a protocol belongs to exactly one domain but may belong to several families.

- **Domain** (`categories.json`, 11) answers "where is this used"
- **Family** (`families.json`, 46) answers "what does this share its lineage and mechanics with"

The two correlate strongly without being nested: 26 of the 46 families sit entirely inside one domain, while 20 cross domains (HTTP family is 68% web, plus 6 entries in storage, 3 in app services, 1 in industrial IoT).

To render the domain → family → protocol hierarchy, each family in `families.json` carries a derived `primaryCategory` — the domain holding most of its members:

```bash
node scripts/assign-primary.js   # recompute and write back to families.json
```

Don't edit that field by hand: `validate.js` recomputes the majority from the current data and fails when `primaryCategory` disagrees. Re-run `assign` after adding or moving protocols.

In the domain view each protocol is filed under the family that is strongest in that domain (computed as `primaryFamily` by `build.js`), so nothing appears twice; families that live mostly elsewhere are marked with a "Home: …" pill.

## Deep links

Query parameters accepted by `index.html` / `standalone.html`:

| Parameter | Values | Effect |
|---|---|---|
| `lang` | `zh`, `en`, `ja`, `ko`, `de`, `es` | Force a UI locale |
| `view` | `category`, `family`, `layer`, `list` | Choose a view |
| `group=1` | — | Legacy alias for `view=family` |
| `model` | `osi`, `tcpip` | Choose the layer diagram |
| `family` | family ID, e.g. `http` | Filter to one family |
| `category` | domain ID, e.g. `web` | Filter to one domain |
| `layer` / `transport` / `status` / `sort` | filter values | Restore filter selections |
| `q` | search text | Pre-fill the search box |
| `theme` | `light`, `dark` | Force a theme |
| `id` | protocol ID, e.g. `http3` | Open that protocol's detail drawer |

They can be combined, e.g. `?lang=en&view=layer&model=tcpip&q=tls`. The **Copy view link** button in the toolbar produces a URL for the current state, and opening a detail drawer updates the URL in place.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) (Chinese) or [CONTRIBUTING.en.md](CONTRIBUTING.en.md) (English). The easiest path is an issue using one of the templates: a missing protocol, or a correction. Report security issues privately as described in [SECURITY.md](SECURITY.md); participation is governed by [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## License

- Code: MIT, see [LICENSE](LICENSE)
- Data: CC BY-SA 4.0, see [DATA-LICENSE](DATA-LICENSE)

Protocol names and specifications belong to their respective standards bodies. This project's licence covers only its own descriptions, categorisation and data structure.

## Sources

RFC Editor, IANA, IEEE, W3C, OASIS, 3GPP, ISO, ITU-T, and the official bodies behind each protocol.
