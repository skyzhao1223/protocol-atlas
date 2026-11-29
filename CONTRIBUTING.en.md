# Contributing

**English** · [简体中文](CONTRIBUTING.md)

Thanks for helping improve Protocol Atlas. The data matters more than the code here, so the contribution flow is built around data.

## Reporting a problem

The issue templates are the fastest route:

- **Missing protocol** — give the protocol name, official specification link, layer and a one-line description.
- **Incorrect data** — give the entry ID, the wrong field and an authoritative source.

## Adding an entry

1. Append a record to the end of `data/protocols.json`.
2. Field definitions are in `data/schema.json`; all required fields must be present.
3. Use a unique lowercase, hyphenated `id`.
4. `spec` must point to an official specification or standards body — not a blog or wiki.
5. Add at least one `familyIds` value; available families are in `data/families.json`.
6. If the protocol builds on others, add their IDs to `dependsOn` (no need to list both directions).
7. Run validation and build:

```bash
node scripts/assign-primary.js   # a family's home domain may change with your new entry
node scripts/validate.js
node scripts/build.js
```

8. Open a PR and explain where the data came from.

If your entry changes which domain holds the majority of a family, `validate.js` will report a `primaryCategory` mismatch; run `assign-primary.js` to fix it.

## Changing the code

`app.js`, `styles.css` and `index.html` are sources; `data.js` and `standalone.html` are build artefacts — don't edit them directly. After changing a source, run `node scripts/build.js` and commit the regenerated artefacts.

## Adding a UI language

UI text is driven by `data/i18n.json`. Adding a language takes three steps:

1. Add an item to `locales`, e.g. `{ "code": "fr", "name": "Français", "htmlLang": "fr", "contentLocale": "en" }`.
2. Copy the whole `ui.zh` pack to `ui.fr` and translate it line by line. **Do not add or remove keys** — the validator compares them one by one.
3. Add names for all 11 domains under `categories` and `categoryShorts` (these are required in every locale).

Family names and descriptions only require English (`families` / `familyDescs`); other locales fall back to English. You can optionally add them with `{ "fr": "..." }`.

```bash
node scripts/validate.js   # reports missing keys and category names
node scripts/build.js
```

Translation notes:

- Keep placeholders verbatim: `{n}`, `{v}`, `{url}`, `{layer}`, `{lang}`.
- Use one consistent term per language for “family”, “domain” and “layer”.
- Don't translate protocol names — `HTTP/3`, `I2C` stay as-is.

## Adding a description in another language

To show a native-language description, add `summaryI18n` to the entry:

```json
"summaryI18n": { "ja": "QUIC 上に構築された HTTP の第 3 版。..." }
```

List only languages you actually translated. Missing languages fall back to `summaryEn`, and the detail panel shows a note that English is being displayed. Title these PRs `[i18n][ja] Protocol name`.

## Improving English summaries

Entries marked `summaryEnGenerated: true` have template-generated English text; patches are welcome:

1. Rewrite `summaryEn` for that entry in `data/protocols.json`.
2. Remove the entry's `summaryEnGenerated` flag.
3. Run `node scripts/validate.js && node scripts/build.js`.
4. Open a PR titled `[i18n] Protocol name`.

Use the official specification as your source rather than translating the Chinese wording literally. Template summaries can be regenerated with `node scripts/gen-en.js` (only flagged entries are touched; use `--dry-run` to preview). Human-reviewed summaries are never overwritten.

## Data licence

By contributing you agree that your contribution is released under CC BY-SA 4.0 — see `DATA-LICENSE`.

## Naming conventions

- Keep official protocol spellings: `HTTP/3`, `I2C`, `OAuth 2.0`.
- Keep Chinese descriptions to one sentence about the use case, not history.
- Use `动态` when ports are unknown and `无` when ports do not apply.
- Use `—` for `layer` on non-layered formats such as codecs and data representations.
