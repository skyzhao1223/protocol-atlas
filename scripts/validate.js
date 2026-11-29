#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

const categories = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'categories.json'), 'utf8'));
const families = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'families.json'), 'utf8'));
const protocols = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'protocols.json'), 'utf8'));
const i18n = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'i18n.json'), 'utf8'));

const errors = [];
const warnings = [];
const seen = new Map();
const referenced = new Set();

function error(msg) { errors.push(msg); }
function warn(msg) { warnings.push(msg); }

protocols.forEach(function (p, i) {
  const at = '[' + i + '] ' + (p.id || '<no id>');
  const required = ['id', 'name', 'fullName', 'category', 'layer', 'transport', 'ports', 'spec', 'summary', 'tags', 'familyIds'];
  required.forEach(function (field) {
    if (p[field] === undefined || p[field] === null || p[field] === '') error(at + ' missing field: ' + field);
  });

  if (p.id && !/^[a-z0-9][a-z0-9-]*$/.test(p.id)) error(at + ' invalid id format');
  if (p.id && seen.has(p.id)) error(at + ' duplicate id, first seen at ' + seen.get(p.id));
  if (p.id) seen.set(p.id, i);

  if (p.category && !categories[p.category]) error(at + ' unknown category: ' + p.category);
  if (!Array.isArray(p.tags) || p.tags.length === 0) error(at + ' tags must be a non-empty array');
  if (!Array.isArray(p.familyIds) || p.familyIds.length === 0) error(at + ' familyIds must be a non-empty array');

  (p.familyIds || []).forEach(function (fid) {
    if (!families[fid]) error(at + ' unknown family: ' + fid);
    referenced.add(fid);
  });

  (p.dependsOn || []).forEach(function (dep) { referenced.add('protocol:' + dep); });
  (p.supersededBy || []).forEach(function (dep) { referenced.add('protocol:' + dep); });

  if (p.spec && !/^https?:\/\//.test(p.spec)) error(at + ' spec is not an http(s) URL: ' + p.spec);
  if (p.status && !['current', 'legacy', 'deprecated'].includes(p.status)) error(at + ' invalid status: ' + p.status);
  if (!p.summaryEn) warn(at + ' missing English summary');
  if (!p.standard) warn(at + ' missing standard identifier');
});

protocols.forEach(function (p) {
  (p.dependsOn || []).forEach(function (dep) {
    if (!seen.has(dep)) error(p.id + ' dependsOn unknown protocol: ' + dep);
  });
  (p.supersededBy || []).forEach(function (dep) {
    if (!seen.has(dep)) error(p.id + ' supersededBy unknown protocol: ' + dep);
  });
});

Object.keys(families).forEach(function (fid) {
  if (!referenced.has(fid)) warn('family "' + fid + '" is not used by any protocol');
});

// --- family home category checks ---
const familyCategoryCounts = {};
protocols.forEach(function (p) {
  (p.familyIds || []).forEach(function (fid) {
    if (!familyCategoryCounts[fid]) familyCategoryCounts[fid] = {};
    familyCategoryCounts[fid][p.category] = (familyCategoryCounts[fid][p.category] || 0) + 1;
  });
});

const categoryOrder = Object.keys(categories);
Object.keys(families).forEach(function (fid) {
  const counts = familyCategoryCounts[fid] || {};
  const fam = families[fid];
  if (!fam.primaryCategory) {
    error('family "' + fid + '" missing primaryCategory (run: node scripts/assign-primary.js)');
    return;
  }
  if (!categories[fam.primaryCategory]) {
    error('family "' + fid + '" has unknown primaryCategory: ' + fam.primaryCategory);
    return;
  }
  let best = null;
  let bestCount = 0;
  Object.keys(counts).forEach(function (cat) {
    const n = counts[cat];
    if (n > bestCount || (n === bestCount && best && categoryOrder.indexOf(cat) < categoryOrder.indexOf(best))) {
      best = cat;
      bestCount = n;
    }
  });
  if (best && best !== fam.primaryCategory) {
    error('family "' + fid + '" primaryCategory is "' + fam.primaryCategory + '" but the majority is "' + best +
      '" (run: node scripts/assign-primary.js)');
  }
});

// --- localization checks ---
const localeCodes = (i18n.locales || []).map(function (l) { return l.code; });
const baseLocale = i18n.defaultLocale || 'zh';
const baseKeys = Object.keys(i18n.ui[baseLocale] || {});

if (!localeCodes.length) error('i18n: no locales declared');
if (localeCodes.indexOf(i18n.fallbackLocale) === -1) error('i18n: fallbackLocale "' + i18n.fallbackLocale + '" is not a declared locale');

localeCodes.forEach(function (code) {
  const pack = i18n.ui[code];
  if (!pack) { error('i18n: missing UI pack for locale ' + code); return; }
  baseKeys.forEach(function (key) {
    if (typeof pack[key] !== 'string' || !pack[key].trim()) {
      error('i18n: locale "' + code + '" missing UI key: ' + key);
    }
  });
  Object.keys(pack).forEach(function (key) {
    if (baseKeys.indexOf(key) === -1) warn('i18n: locale "' + code + '" has key not present in "' + baseLocale + '": ' + key);
  });
});

Object.keys(categories).forEach(function (cat) {
  const labelPack = (i18n.categories || {})[cat];
  const shortPack = (i18n.categoryShorts || {})[cat];
  localeCodes.forEach(function (code) {
    if (!labelPack || !labelPack[code]) error('i18n: missing category label ' + cat + '/' + code);
    if (!shortPack || !shortPack[code]) error('i18n: missing category short name ' + cat + '/' + code);
  });
});

Object.keys(families).forEach(function (fid) {
  const pack = (i18n.families || {})[fid];
  if (!pack || !pack[i18n.fallbackLocale]) {
    warn('i18n: family "' + fid + '" has no "' + i18n.fallbackLocale + '" label');
  }
});

protocols.forEach(function (p) {
  Object.keys(p.summaryI18n || {}).forEach(function (code) {
    if (localeCodes.indexOf(code) === -1) error(p.id + ' summaryI18n uses undeclared locale: ' + code);
    else if (!p.summaryI18n[code]) error(p.id + ' summaryI18n.' + code + ' is empty');
  });
});

// --- release metadata and inline-style safety ---
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const expectedTag = 'v' + pkg.version + ' · ' + protocols.length + ' protocols';
if (html.indexOf('>' + expectedTag + '<') === -1) {
  error('index.html version tag is stale: expected "' + expectedTag + '"');
}
[['statProtocols', protocols.length], ['statCategories', Object.keys(categories).length], ['statFamilies', Object.keys(families).length]].forEach(function (pair) {
  const match = html.match(new RegExp('id="' + pair[0] + '">(\\d+)<'));
  if (!match || Number(match[1]) !== pair[1]) {
    error('index.html ' + pair[0] + ' is stale: expected ' + pair[1]);
  }
});
if (!pkg.repository || !pkg.repository.url) error('package.json has no repository URL');

function validColor(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}
Object.keys(categories).forEach(function (key) {
  if (!validColor(categories[key].color)) error('category "' + key + '" has invalid color: ' + categories[key].color);
});
Object.keys(families).forEach(function (fid) {
  if (!validColor(families[fid].color)) error('family "' + fid + '" has invalid color: ' + families[fid].color);
});

function isBareSpec(url) {
  try { return new URL(url).pathname.replace(/\/$/, '') === ''; } catch (err) { return false; }
}
const specCounts = {};
protocols.forEach(function (p) { specCounts[p.spec] = (specCounts[p.spec] || 0) + 1; });
const bareSpecs = protocols.filter(function (p) { return isBareSpec(p.spec); }).length;
const sharedSpecs = protocols.filter(function (p) { return specCounts[p.spec] > 1; }).length;
if (bareSpecs) warn('spec audit: ' + bareSpecs + ' entries link to a bare domain (see SPEC-AUDIT.md)');
if (sharedSpecs) warn('spec audit: ' + sharedSpecs + ' entries share a spec URL (see SPEC-AUDIT.md)');

console.log('Validated ' + protocols.length + ' protocols, ' + Object.keys(families).length + ' families, ' + Object.keys(categories).length + ' categories.');
warnings.forEach(function (w) { console.log('WARN  ' + w); });
errors.forEach(function (e) { console.error('ERROR ' + e); });

if (errors.length) {
  console.error('\n' + errors.length + ' error(s). Validation failed.');
  process.exit(1);
}
const templated = protocols.filter(function (p) { return p.summaryEnGenerated; }).length;
console.log('English summaries: ' + (protocols.length - templated) + ' reviewed, ' + templated + ' template-generated (flagged in data).');
console.log('Locales: ' + localeCodes.join(', ') + ' (' + baseKeys.length + ' UI keys each).');
console.log('\nValidation passed (' + warnings.length + ' warning(s)).');
