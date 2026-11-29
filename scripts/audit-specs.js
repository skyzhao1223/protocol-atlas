#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const protocols = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/protocols.json'), 'utf8'));
const categories = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/categories.json'), 'utf8'));

function isBareDomain(url) {
  try { return new URL(url).pathname.replace(/\/$/, '') === ''; } catch (err) { return false; }
}

const byHost = {};
const bySpec = {};
const missingStandard = {};

protocols.forEach(function (p) {
  if (isBareDomain(p.spec)) {
    const host = new URL(p.spec).host;
    if (!byHost[host]) byHost[host] = [];
    byHost[host].push(p.id);
  }
  if (!bySpec[p.spec]) bySpec[p.spec] = [];
  bySpec[p.spec].push(p.id);
  if (!p.standard) missingStandard[p.category] = (missingStandard[p.category] || 0) + 1;
});

const shared = Object.keys(bySpec).filter(function (url) { return bySpec[url].length > 1; });
const bareCount = Object.keys(byHost).reduce(function (n, host) { return n + byHost[host].length; }, 0);
const missingCount = Object.keys(missingStandard).reduce(function (n, cat) { return n + missingStandard[cat]; }, 0);

const lines = [
  '# Specification link audit',
  '',
  'Generated ' + new Date().toISOString() + ' by `node scripts/audit-specs.js`.',
  '',
  'This is a contributor work queue, not a build artefact. Entries here pass validation but',
  'their `spec` field is not a useful direct link to an official specification.',
  '',
  '- Entries linking only to a bare domain: **' + bareCount + '** (across ' + Object.keys(byHost).length + ' hosts)',
  '- Entries sharing a `spec` URL with another entry: **' + shared.reduce(function (n, u) { return n + bySpec[u].length; }, 0) + '** (across ' + shared.length + ' URLs)',
  '- Entries with no `standard` identifier: **' + missingCount + '**',
  '',
  '## How to fix an entry',
  '',
  '1. Find the official specification page on the standards body website (not a blog, wiki or homepage).',
  '2. Set `spec` to that exact URL in `data/protocols.json`.',
  '3. If the identifier is known, add `standard` (e.g. `RFC 9114`, `ISO/IEC 11898-1`).',
  '4. Run `node scripts/validate.js && node scripts/build.js`, then `node scripts/audit-specs.js`.',
  '',
  'Never guess a URL or identifier just to make this report shorter.',
  ''
];

lines.push('## Bare-domain links by host', '');
Object.keys(byHost).sort(function (a, b) { return byHost[b].length - byHost[a].length; }).forEach(function (host) {
  lines.push('- **' + host + '** (' + byHost[host].length + '): ' + byHost[host].join(', '));
});
lines.push('');

lines.push('## Shared specification URLs', '');
shared.sort(function (a, b) { return bySpec[b].length - bySpec[a].length; }).forEach(function (url) {
  lines.push('- ' + bySpec[url].length + ' × `' + url + '` — ' + bySpec[url].join(', '));
});
lines.push('');

lines.push('## Missing `standard` by domain', '');
Object.keys(categories).forEach(function (cat) {
  lines.push('- ' + categories[cat].label + ': ' + (missingStandard[cat] || 0));
});
lines.push('');

fs.writeFileSync(path.join(ROOT, 'SPEC-AUDIT.md'), lines.join('\n'));
console.log('Wrote SPEC-AUDIT.md: ' + bareCount + ' bare-domain links, ' + shared.length + ' shared URLs, ' +
  missingCount + ' missing identifiers.');
