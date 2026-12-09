#!/usr/bin/env node
/**
 * Extract an embedded JSON array from a Next.js RSC flight payload.
 *
 * Usage:
 *   node extract_rsc_array.js <url> <arrayKey> [--sport-route-var]
 *
 * Example:
 *   node extract_rsc_array.js https://example.com/live/football laga
 *
 * Prints JSON to stdout. Exit codes: 0 = found, 1 = not found/parse failed.
 *
 * Two rules this encodes that are easy to get wrong:
 *   1. The chunk regex must be DOTALL (`/s`) and non-greedy. A char-class
 *      alternation like [^"\\]|\\. truncates on the first escaped quote and
 *      shifts every downstream offset.
 *   2. The bracket scan starts at depth 1 (the opening `[` is part of the key)
 *      and does NOT skip brackets inside strings — a `[` or `]` in a team name
 *      or URL otherwise throws the depth off and overshoots the array's end.
 */
'use strict';

const https = require('https');
const http = require('http');
const zlib = require('zlib');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function fetchText(url, opts = {}) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(url, {
      headers: {
        // Pin this Accept header. Sending `*/*` or an application/json entry can
        // trigger a JSON-only response path with no flight payload at all.
        'User-Agent': UA,
        'Accept': 'text/html,application/xhtml+xml,*/*;q=0.8',
        'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        ...(opts.headers || {}),
      },
      timeout: opts.timeout || 25000,
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(fetchText(new URL(res.headers.location, url).href, opts));
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        let body = Buffer.concat(chunks);
        const enc = (res.headers['content-encoding'] || '').toLowerCase();
        try {
          if (enc.includes('br')) body = zlib.brotliDecompressSync(body);
          else if (enc.includes('gzip')) body = zlib.gunzipSync(body);
          else if (enc.includes('deflate')) body = zlib.inflateSync(body);
        } catch (_) { /* fall through with raw bytes */ }
        resolve({ status: res.statusCode, headers: res.headers, body });
      });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

/** Decode every RSC chunk and concatenate into one string. */
function decodeFlight(html) {
  const text = html.toString('utf8');
  const re = /self\.__next_f\.push\(\[1,"(.*?)"\]\)<\/script>/gs;
  let txt = '', m, chunks = 0;
  while ((m = re.exec(text)) !== null) {
    chunks++;
    try { txt += JSON.parse('"' + m[1] + '"'); } catch (_) { /* skip malformed */ }
  }
  return { txt, chunks };
}

/** Pull the array stored under `"<key>":[` out of the decoded flight stream. */
function extractArray(txt, key) {
  const needle = '"' + key + '":[';
  const i = txt.indexOf(needle);
  if (i < 0) return null;

  let k = i + needle.length, depth = 1;   // depth starts at 1: '[' is in the key
  for (let p = k; p < txt.length; p++) {
    const c = txt[p];
    if (c === '[') depth++;
    else if (c === ']') { depth--; if (depth === 0) { k = p + 1; break; } }
  }
  if (depth !== 0) return null;

  // slice excludes the closing ']'; wrap so the bare element list parses
  try { return JSON.parse('[' + txt.slice(i + needle.length, k - 1) + ']'); }
  catch (_) { return null; }
}

async function main() {
  const [url, key] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!url || !key) {
    console.error('usage: node extract_rsc_array.js <url> <arrayKey>');
    process.exit(2);
  }

  const r = await fetchText(url, { timeout: 30000 });
  if (r.status !== 200) {
    console.error(`fetch failed: HTTP ${r.status}`);
    process.exit(1);
  }

  const { txt, chunks } = decodeFlight(r.body);
  const arr = extractArray(txt, key);

  if (process.argv.includes('--debug')) {
    console.error(`chunks=${chunks} txtLen=${txt.length} keyFound=${txt.includes('"' + key + '":[')}`);
  }

  if (!arr) {
    console.error(`array "${key}" not found or unparseable`);
    process.exit(1);
  }
  console.log(JSON.stringify(arr, null, 2));
}

main().catch((e) => { console.error('error:', e.message); process.exit(1); });
