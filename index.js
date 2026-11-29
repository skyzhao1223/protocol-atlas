'use strict';

const protocols = require('./data/protocols.json');
const families = require('./data/families.json');
const categories = require('./data/categories.json');
const i18n = require('./data/i18n.json');

const locales = i18n.locales.map(function (l) { return l.code; });

function normalize(q) {
  return String(q || '').toLowerCase().trim();
}

function localizedSummary(protocol, locale) {
  if (!protocol) return '';
  if (protocol.summaryI18n && protocol.summaryI18n[locale]) return protocol.summaryI18n[locale];
  if (locale === 'zh') return protocol.summary;
  return protocol.summaryEn || protocol.summary;
}

function categoryLabel(categoryId, locale) {
  const pack = i18n.categories && i18n.categories[categoryId];
  if (pack && (pack[locale] || pack[i18n.fallbackLocale])) return pack[locale] || pack[i18n.fallbackLocale];
  return categories[categoryId] ? categories[categoryId].label : categoryId;
}

function familyLabel(familyId, locale) {
  const pack = i18n.families && i18n.families[familyId];
  if (pack && (pack[locale] || pack[i18n.fallbackLocale])) return pack[locale] || pack[i18n.fallbackLocale];
  return families[familyId] ? families[familyId].label : familyId;
}

function ui(locale) {
  return i18n.ui[locale] || i18n.ui[i18n.fallbackLocale] || i18n.ui[i18n.defaultLocale];
}

function searchText(p) {
  const famLabels = (p.familyIds || []).map(function (fid) {
    const fam = families[fid];
    const pack = (i18n.families || {})[fid] || {};
    return [fid, fam && fam.label].concat(Object.keys(pack).map(function (code) { return pack[code]; }))
      .filter(Boolean).join(' ');
  }).join(' ');
  const translated = Object.keys(p.summaryI18n || {}).map(function (code) {
    return p.summaryI18n[code];
  }).join(' ');
  return [p.id, p.name, p.fullName, p.category, p.layer, p.transport, p.ports,
    p.summary, p.summaryEn || '', p.standard || '',
    (categories[p.category] && categories[p.category].label) || '',
    (p.tags || []).join(' '), famLabels, translated].join(' ').toLowerCase();
}

function search(query) {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return protocols.slice();
  return protocols.filter(function (p) {
    const text = searchText(p);
    return tokens.every(function (token) { return text.indexOf(token) !== -1; });
  });
}

function byId(id) {
  return protocols.find(function (p) { return p.id === id; });
}

function byFamily(familyId) {
  return protocols.filter(function (p) { return (p.familyIds || []).includes(familyId); });
}

function byCategory(categoryId) {
  return protocols.filter(function (p) { return p.category === categoryId; });
}

function byLayer(layer) {
  return protocols.filter(function (p) { return (p.layer || '').split('/').includes(layer); });
}

function dependencies(id) {
  const p = byId(id);
  if (!p) return [];
  return (p.dependsOn || []).map(byId).filter(Boolean);
}

function dependents(id) {
  return protocols.filter(function (p) { return (p.dependsOn || []).includes(id); });
}

module.exports = {
  protocols: protocols,
  families: families,
  categories: categories,
  i18n: i18n,
  locales: locales,
  search: search,
  byId: byId,
  byFamily: byFamily,
  byCategory: byCategory,
  byLayer: byLayer,
  dependencies: dependencies,
  dependents: dependents,
  localizedSummary: localizedSummary,
  categoryLabel: categoryLabel,
  familyLabel: familyLabel,
  ui: ui
};
