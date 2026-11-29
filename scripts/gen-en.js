#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const FILE = path.join(ROOT, 'data/protocols.json');
const ps = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const dryRun = process.argv.indexOf('--dry-run') !== -1;

const phrase = {
  'web': 'Web and Internet', 'network': 'networking', 'media': 'audio/video and streaming',
  'hardware': 'hardware and bus', 'industrial': 'industrial automation and IoT',
  'security': 'security and authentication', 'app': 'application services',
  'storage': 'storage and messaging', 'wireless': 'wireless communication',
  'telecom': 'telecommunications', 'industry': 'industry-specific systems'
};
const layerText = {
  'L1': 'physical layer', 'L2': 'data link layer', 'L3': 'network layer', 'L4': 'transport layer',
  'L5': 'session layer', 'L6': 'presentation layer', 'L7': 'application layer', '—': 'format or encoding'
};
const cnMap = [
  [/用于|应用于|面向/g, 'for '], [/基于/g, 'based on '], [/通过|经由/g, 'over '],
  [/提供|支持/g, 'provides '], [/协议/g, 'protocol'], [/标准/g, 'standard'],
  [/设备/g, 'devices'], [/数据/g, 'data'], [/网络/g, 'network'], [/安全/g, 'security'],
  [/传输/g, 'transport'], [/通信/g, 'communication'], [/接口/g, 'interface'],
  [/服务器/g, 'server'], [/客户端/g, 'client'], [/浏览器/g, 'browser'],
  [/视频/g, 'video'], [/音频/g, 'audio'], [/实时/g, 'real-time'], [/无线/g, 'wireless'],
  [/工业/g, 'industrial'], [/总线/g, 'bus'], [/认证/g, 'authentication'], [/加密/g, 'encryption']
];

function english(p) {
  const ascii = function (v) { return typeof v === 'string' && /^[\x20-\x7e]+$/.test(v); };
  const full = p.fullName && ascii(p.fullName) && p.fullName.toLowerCase() !== p.name.toLowerCase()
    ? ' (' + p.fullName + ')' : '';
  const cat = phrase[p.category] || p.category;
  const article = /^[aeiou]/i.test(cat) ? 'an' : 'a';
  const layer = layerText[p.layer] || (p.layer ? p.layer + ' layer' : 'protocol');
  const layerPhrase = p.layer === '—' ? 'for ' + layer
    : (p.layer && p.layer.indexOf('/') !== -1 ? 'across layers ' + p.layer : 'at the ' + layer);
  const transport = p.transport && ascii(p.transport) && !['无', '动态', '—'].includes(p.transport)
    ? ' over ' + p.transport : '';
  const port = p.ports && ascii(p.ports) && !['无', '动态'].includes(p.ports)
    ? ' (common ports: ' + p.ports + ')' : '';
  let s = p.name + full + ' is ' + article + ' ' + cat + ' protocol ' + layerPhrase + transport + port + '.';

  const summary = (p.summary || '').replace(/[，,。；;]/g, ' ').replace(/\s+/g, ' ').trim();
  if (summary && /^[A-Za-z0-9\s\-/.]+$/.test(summary)) {
    s += ' ' + summary.replace(/\.$/, '') + '.';
  }
  return s;
}

let regenerated = 0;
let kept = 0;
ps.forEach(function (p) {
  // Human-reviewed text is authoritative; only template-flagged or missing summaries are rebuilt.
  if (p.summaryEn && !p.summaryEnGenerated) { kept++; return; }
  const next = english(p);
  if (next !== p.summaryEn) { p.summaryEn = next; regenerated++; }
  p.summaryEnGenerated = true;
});

if (!dryRun) fs.writeFileSync(FILE, JSON.stringify(ps, null, 2) + '\n');
console.log('English summaries: ' + regenerated + ' regenerated, ' + kept + ' human-reviewed kept' +
  (dryRun ? ' (dry run, nothing written)' : '') + '.');
