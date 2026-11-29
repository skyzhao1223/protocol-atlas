#!/usr/bin/env node
'use strict';

const assert = require('assert');
const api = require('../index.js');
const protocols = require('../data/protocols.json');
const families = require('../data/families.json');
const categories = require('../data/categories.json');
const i18n = require('../data/i18n.json');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('ok  ' + name);
}

check('all protocols exposed and IDs unique', function () {
  assert.strictEqual(api.protocols.length, protocols.length);
  assert.strictEqual(new Set(protocols.map(function (p) { return p.id; })).size, protocols.length);
});

check('references resolve', function () {
  const ids = new Set(protocols.map(function (p) { return p.id; }));
  protocols.forEach(function (p) {
    assert.ok(categories[p.category], p.id + ' has unknown category: ' + p.category);
    (p.familyIds || []).forEach(function (fid) {
      assert.ok(families[fid], p.id + ' has unknown family: ' + fid);
    });
    (p.dependsOn || []).forEach(function (dep) {
      assert.ok(ids.has(dep), p.id + ' depends on unknown protocol: ' + dep);
    });
  });
});

check('byId / byCategory / byFamily / byLayer', function () {
  assert.strictEqual(api.byId('http3').name, 'HTTP/3');
  assert.strictEqual(api.byId('does-not-exist'), undefined);
  assert.ok(api.byCategory('web').every(function (p) { return p.category === 'web'; }));
  assert.ok(api.byFamily('http').every(function (p) { return p.familyIds.indexOf('http') !== -1; }));
  assert.ok(api.byLayer('L7').some(function (p) { return p.id === 'http3'; }));
});

check('dependency graph works in both directions', function () {
  assert.ok(api.dependencies('http3').some(function (p) { return p.id === 'quic'; }));
  assert.ok(api.dependents('quic').some(function (p) { return p.id === 'http3'; }));
  assert.deepStrictEqual(api.dependencies('does-not-exist'), []);
});

check('search covers ports, standards and families', function () {
  assert.strictEqual(api.search('').length, protocols.length);
  assert.ok(api.search('443').some(function (p) { return p.id === 'http3'; }));
  assert.ok(api.search('RFC 9114').some(function (p) { return p.id === 'http3'; }));
  assert.ok(api.search('http').length > 0);
  assert.ok(api.search('quic http3').some(function (p) { return p.id === 'http3'; }));
});

check('localized summary fallback chain', function () {
  const p = { summary: '中文', summaryEn: 'English', summaryI18n: { ja: '日本語' } };
  assert.strictEqual(api.localizedSummary(p, 'zh'), '中文');
  assert.strictEqual(api.localizedSummary(p, 'ja'), '日本語');
  assert.strictEqual(api.localizedSummary(p, 'de'), 'English');
  assert.strictEqual(api.localizedSummary(p, 'es'), 'English');
  assert.strictEqual(api.localizedSummary(null, 'en'), '');
});

check('localized labels and UI packs', function () {
  const locale = i18n.fallbackLocale;
  assert.ok(api.categoryLabel('web', locale));
  assert.ok(api.familyLabel('http', locale));
  assert.ok(api.ui(locale)['header.version']);
  assert.strictEqual(api.locales.length, i18n.locales.length);
});

check('i18n packs and translated summaries', function () {
  Object.keys(i18n.ui).forEach(function (code) {
    assert.strictEqual(Object.keys(i18n.ui[code]).length, 116, code + ' UI key count');
  });
  const translated = protocols.filter(function (p) {
    return p.summaryI18n && Object.keys(p.summaryI18n).length === 4;
  });
  assert.ok(translated.length >= 6, 'sample translations exist');
});

console.log('\n' + passed + ' checks passed.');
