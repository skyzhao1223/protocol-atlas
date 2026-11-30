# Changelog

All notable changes to this project are documented here.

## [1.5.0] - 2026-11-29

### Fixed

- Clearing filters no longer silently resets the selected UI language to English; collapse state is preserved too.
- The closed detail drawer is no longer keyboard-focusable, and focus stays inside it while it is open.
- `check-links.js` reports redirects correctly, treats 403 as blocked rather than broken, and retries HEAD rejections with GET.
- `sync-sources.js` parses quoted IANA CSV fields instead of splitting on every comma.
- Corrected 180+ specification links to actual official spec pages (ISO, IEC, 3GPP, IEEE, ETSI and others) and backfilled standard identifiers for most of them; the remaining gaps are listed in `SPEC-AUDIT.md`.
- The static version tag in `index.html` matches `package.json`, and `validate.js` now fails when it drifts.
- Header and filter dropdowns use a custom chevron with consistent hover/focus states; the language picker has a globe icon.
- Removed the onboarding sentence under the first domain group; it read like that group's description and duplicated the visible collapse controls.
- Added a visible GitHub link in the header, issue-reporting links in the footer, empty state and detail drawer, a back-to-top button and a keyboard skip link.
- Added canonical / `og:url` metadata pointing at the Pages URL (substituted into both the standalone and deployed HTML), a custom 404 page, licence links in the footer, and feedback when following an `?id=` deep link (including an invalid one).
- Added `SECURITY.md` and `CODE_OF_CONDUCT.md`, and upgraded Actions to Node 24-compatible majors (Node 22 for the project itself).
- UI language now follows the browser on every visit by default; a "Follow browser" option in the picker restores automatic switching after a manual choice.
- Added a static full catalogue, `sitemap.xml`, `robots.txt`, a 1200×630 OG image, a web app manifest, and hand-written English summaries for 20 high-traffic protocols (45 reviewed in total).

### Added

- English contribution guide and bilingual issue / PR templates.
- Automated API tests (`npm test`), wired into CI alongside validation and build.
- Deep-link parameters documented in both READMEs.
- Colour values in category/family data are validated before being used in inline styles.
- Sample translated protocol descriptions through `summaryI18n` in Japanese, Korean, German and Spanish.
- "Copy view link" action and `?id=` URL updates when opening a protocol.
- Compact density mode (default), with a one-click switch back to the roomier layout; choice is persisted locally.
- `SPEC-AUDIT.md` and `npm run audit-specs`: a contributor work queue for bare-domain/shared spec links and missing identifiers.
- Social metadata: `og:site_name`, `og:url` derived from `repository`, and Twitter title/description.
- `npm test` in the deploy workflow, so a broken data change cannot be published accidentally.

### Changed

- `README.md` is now the English version and the default shown on GitHub; the Chinese version moved to `README.zh.md`. Both cross-link to each other.
- Repository metadata is centralised in the `repository` field of `package.json` (currently a placeholder); the page footer, npm metadata, `og:url` and licence attribution derive from it.
- Template-generated English summaries are regenerated with a cleaner, shorter sentence; human-reviewed summaries are never overwritten.
- `DATA-LICENSE` now states explicitly which files are CC BY-SA and which are MIT.
- The documented UI-key count matches the data (105, not 103).

## [1.4.0] - 2026-11-28

### Added

- Six UI locales: 中文、English、日本語、한국어、Deutsch、Español
- `data/i18n.json` as the single source for UI strings, category names and family labels
- Language picker in the header, persisted to `localStorage`, plus `?lang=` deep link
- First visit follows the browser language instead of always starting in Chinese
- Optional per-entry `summaryI18n` descriptions; missing locales fall back to English with a visible note
- `localizedSummary()`, `categoryLabel()`, `familyLabel()` and `ui()` helpers in the npm API
- Validation for missing UI keys, category names and undeclared locale codes
- English README and language switcher in both READMEs (since renamed to `README.md` / `README.zh.md`)
- Favicon and social metadata; the footer links to the repository once `package.json` has a `repository` field
- Deploy workflow publishes only the six runtime files instead of the whole repository
- Collapsible groups in both grouped views: click a group title to fold it, plus Collapse all / Expand all in the toolbar
- Family view now pages groups at 8 cards like the domain view instead of rendering every card at once
- Domain view is now two-level: domain → protocol family → cards, with each family's 8-card limit applied per sub-group
- Derived `primaryCategory` on every family (majority domain), written by `scripts/assign-primary.js` and enforced by the validator
- `primaryFamily` computed at build time so each protocol appears once under a domain; cross-domain families carry a "Home: …" marker and cards show their secondary family instead of repeating the group's

### Changed

- Localized `<html lang>`, page title, meta description and all aria labels
- English mode no longer shows Chinese category or family names
- Fixed the malformed `wan` family label (广域网与physical → 广域网与物理层)

## [1.3.0] - 2026-11-28

### Added

- 499 protocol entries across 11 categories and 46 families
- Three views: flat list, family grouping, OSI 7-layer / TCP-IP 4-layer diagram
- Direct specification links on every card and in detail drawer
- Mobile responsive layout, dark/light theme, `/` search shortcut
- Structured JSON data source with schema and build script
- Validation, link-check and source-sync scripts
- English summaries, standard identifiers and dependency graph

## [1.2.0] - 2026-11-28

- 425 protocols; added automotive, on-chip, pro-audio, IoT security families

## [1.1.0] - 2026-11-28

- 378 protocols; introduced protocol family dimension

## [1.0.0] - 2026-11-28

- Initial release with 214 protocols
