#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.resolve(__dirname, '..');
const CACHE = path.join(ROOT, '.cache');
if (!fs.existsSync(CACHE)) fs.mkdirSync(CACHE);

const SOURCES = {
  rfcIndex: 'https://www.rfc-editor.org/rfc-index.xml',
  ianaPorts: 'https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.csv'
};

function fetch(name, url) {
  return new Promise(function (resolve, reject) {
    const file = path.join(CACHE, name);
    https.get(url, { headers: { 'User-Agent': 'ProtocolAtlas/1.0 sync' } }, function (res) {
      if (res.statusCode !== 200) { res.resume(); reject(new Error(name + ' HTTP ' + res.statusCode)); return; }
      const chunks = [];
      res.on('data', function (c) { chunks.push(c); });
      res.on('end', function () {
        const body = Buffer.concat(chunks);
        fs.writeFileSync(file, body);
        resolve(body.length);
      });
    }).on('error', reject);
  });
}

function parseRfcIndex(text) {
  const map = new Map();
  const re = /<rfc-entry>\s*<doc-id>RFC(\d+)<\/doc-id>\s*<title>([\s\S]*?)<\/title>[\s\S]*?<current-status>([\s\S]*?)<\/current-status>/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    map.set('RFC ' + m[1], {
      title: m[2].replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').trim(),
      status: m[3].trim()
    });
  }
  return map;
}

function parseCsvLine(line) {
  const cols = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === ',' && !quoted) {
      cols.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur);
  return cols;
}

function parseIanaPorts(text) {
  const map = new Map();
  const lines = text.split(/\r?\n/).slice(1);
  lines.forEach(function (line) {
    const cols = parseCsvLine(line);
    const name = (cols[0] || '').trim().toLowerCase();
    const port = (cols[1] || '').trim();
    const proto = (cols[2] || '').trim().toLowerCase();
    if (name && port && /^\d+$/.test(port)) {
      if (!map.has(name)) map.set(name, new Set());
      map.get(name).add(port + '/' + proto);
    }
  });
  return map;
}

async function main() {
  console.log('Fetching authoritative indexes...');
  for (const [name, url] of Object.entries(SOURCES)) {
    try {
      const size = await fetch(name, url);
      console.log('  ' + name + ': ' + size + ' bytes');
    } catch (err) {
      console.error('  ' + name + ': ' + err.message);
    }
  }

  const protocols = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/protocols.json'), 'utf8'));
  const rfcFile = path.join(CACHE, 'rfcIndex');
  const ianaFile = path.join(CACHE, 'ianaPorts');

  const issues = [];
  const candidates = [];
  let rfcCount = 0, ianaCount = 0, portMatches = 0;

  if (fs.existsSync(rfcFile)) {
    const rfcs = parseRfcIndex(fs.readFileSync(rfcFile, 'utf8'));
    rfcCount = rfcs.size;

    protocols.forEach(function (p) {
      if (!p.standard || !/^RFC \d+$/.test(p.standard)) return;
      const entry = rfcs.get(p.standard);
      if (!entry) {
        issues.push(p.id + ': standard ' + p.standard + ' not found in RFC index');
        return;
      }
      const current = entry.status.toLowerCase();
      if (current.includes('obsolete') && p.status !== 'deprecated') {
        issues.push(p.id + ': ' + p.standard + ' is ' + entry.status + ' in RFC index but data says ' + p.status);
      }
    });

    const known = new Set(protocols.map(function (p) { return p.standard; }).filter(Boolean));
    const important = [/transport/i, /http/i, /routing/i, /security/i, /stream/i, /ipv6/i, /tls/i, /quic/i, /mqtt/i];
    const active = /standard|draft/i;
    const pool = [];
    rfcs.forEach(function (entry, num) {
      if (known.has(num)) return;
      if (!active.test(entry.status)) return;
      if (!important.some(function (r) { return r.test(entry.title); })) return;
      const id = parseInt(num.replace(/\D/g, ''), 10);
      if (id < 7000) return;
      pool.push({ standard: num, title: entry.title, status: entry.status, id: id });
    });
    pool.sort(function (a, b) { return b.id - a.id; });
    pool.slice(0, 30).forEach(function (x) { candidates.push(x); });
  }

  if (fs.existsSync(ianaFile)) {
    const iana = parseIanaPorts(fs.readFileSync(ianaFile, 'utf8'));
    ianaCount = iana.size;
    protocols.forEach(function (p) {
      const key = p.name.toLowerCase().split(/[\s/]/)[0];
      if (iana.has(key)) portMatches++;
    });
  }

  const lines = [
    '# Source sync report',
    '',
    'Generated ' + new Date().toISOString(),
    '',
    '- Protocols: ' + protocols.length,
    '- RFCs in index: ' + rfcCount,
    '- IANA service names: ' + ianaCount,
    '- IANA name matches: ' + portMatches,
    '- Issues found: ' + issues.length,
    '',
    '## Issues',
    '',
    issues.length ? issues.map(function (x) { return '- ' + x; }).join('\n') : 'None.',
    '',
    '## Candidate RFCs not yet catalogued (first 30)',
    '',
    candidates.length
      ? candidates.map(function (x) { return '- **' + x.standard + '** — ' + x.title + ' (' + x.status + ')'; }).join('\n')
      : 'None.',
    ''
  ];
  fs.writeFileSync(path.join(ROOT, 'SYNC-REPORT.md'), lines.join('\n'));
  console.log('\nWrote SYNC-REPORT.md: ' + issues.length + ' issues, ' + candidates.length + ' candidates.');
}

main();
