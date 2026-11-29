#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

const protocols = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'protocols.json'), 'utf8'));
const families = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'families.json'), 'utf8'));
const categories = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'categories.json'), 'utf8'));

function matrix(protocols) {
  const map = {};
  protocols.forEach(function (p) {
    (p.familyIds || []).forEach(function (fid) {
      if (!map[fid]) map[fid] = {};
      map[fid][p.category] = (map[fid][p.category] || 0) + 1;
    });
  });
  return map;
}

function primaryOf(counts, categoryOrder) {
  let best = null;
  let bestCount = 0;
  Object.keys(counts).forEach(function (cat) {
    const n = counts[cat];
    if (n > bestCount || (n === bestCount && best && categoryOrder.indexOf(cat) < categoryOrder.indexOf(best))) {
      best = cat;
      bestCount = n;
    }
  });
  return { category: best, count: bestCount, total: Object.keys(counts).reduce(function (s, k) { return s + counts[k]; }, 0) };
}

const categoryOrder = Object.keys(categories);
const counts = matrix(protocols);
const report = [];

Object.keys(families).forEach(function (fid) {
  const c = counts[fid];
  if (!c) return;
  const primary = primaryOf(c, categoryOrder);
  families[fid].primaryCategory = primary.category;
  if (Object.keys(c).length > 1) {
    report.push({
      fid: fid,
      label: families[fid].label,
      primary: primary.category,
      share: Math.round((primary.count / primary.total) * 100),
      others: Object.keys(c).filter(function (k) { return k !== primary.category; })
        .sort(function (a, b) { return c[b] - c[a]; })
        .map(function (k) { return categories[k].label + ' ' + c[k]; })
    });
  }
});

fs.writeFileSync(path.join(DATA_DIR, 'families.json'), JSON.stringify(families, null, 2) + '\n');

console.log('Assigned primaryCategory to ' + Object.keys(families).length + ' families.');
console.log('\nCross-domain families (' + report.length + '), majority share in brackets:');
report.sort(function (a, b) { return a.share - b.share; }).forEach(function (r) {
  console.log('  ' + r.label + ' [' + r.primary + ' ' + r.share + '%] -> ' + r.others.join(', '));
});
