#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const protocols = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/protocols.json'), 'utf8'));

const CONCURRENCY = 8;
const TIMEOUT = 12000;
const only = process.argv[2];

function request(url, method) {
  return new Promise(function (resolve) {
    let settled = false;
    const done = function (status) {
      if (settled) return;
      settled = true;
      resolve(status);
    };
    const mod = url.startsWith('https:') ? https : http;
    const req = mod.request(url, {
      method: method,
      timeout: TIMEOUT,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ProtocolAtlasLinkCheck/1.0)',
        'Accept': 'text/html,application/xhtml+xml,*/*'
      }
    }, function (res) {
      res.resume();
      const code = res.statusCode || 0;
      if (code >= 200 && code < 300) done('ok');
      else if (code >= 300 && code < 400 && res.headers.location) done('redirect');
      // 403/429 mean anti-bot or rate limiting, not a dead link.
      else if (code === 403 || code === 429) done('blocked');
      else done('HTTP ' + code);
    });
    req.on('timeout', function () { req.destroy(); done('timeout'); });
    req.on('error', function (e) { done(e.code || e.message); });
    req.end();
  });
}

async function check(url) {
  let status = await request(url, 'HEAD');
  // Some servers reject HEAD but accept GET for the same URL.
  if (status === 'HTTP 405') status = await request(url, 'GET');
  return status;
}

async function main() {
  const targets = only ? protocols.filter(function (p) { return p.id === only; }) : protocols;
  const results = [];
  let cursor = 0;

  async function worker() {
    while (cursor < targets.length) {
      const p = targets[cursor++];
      const status = await check(p.spec);
      results.push({ id: p.id, status: status, spec: p.spec });
      if (status !== 'ok' && status !== 'redirect' && status !== 'blocked') {
        console.log(status.padEnd(16) + p.id + '  ' + p.spec);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  const bad = results.filter(function (r) {
    return r.status !== 'ok' && r.status !== 'redirect' && r.status !== 'blocked';
  });
  const blocked = results.filter(function (r) { return r.status === 'blocked'; });
  console.log('\nChecked ' + results.length + ' links: ' + (results.length - bad.length - blocked.length) +
    ' reachable, ' + blocked.length + ' blocked by server (403), ' + bad.length + ' problematic.');
  if (blocked.length) console.log('Blocked/throttled links (403/429) need a manual check; they are not counted as failures.');
  if (bad.length && !only) process.exitCode = 1;
}

main();
