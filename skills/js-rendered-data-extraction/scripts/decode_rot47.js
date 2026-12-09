#!/usr/bin/env node
/**
 * Decode a ROT47-encoded response body to JSON.
 *
 * Usage:
 *   node decode_rot47.js <url> [output.json]
 *   cat body.bin | node decode_rot47.js - > out.json
 *
 * ROT47 leaves the body 99% printable ASCII while making it look like neither
 * JSON nor a cipher, so `content-type` claims lie and byte stats look like
 * garbage. Detect it fast: raw[0] != '{' but (raw[0] + 0x2f) % 256 == '{'.
 *
 * Many sites ship several different encodings on different endpoints of the
 * same host (ROT47 on the config route, protobuf on the binary routes). Run
 * this only after base64/gzip/protobuf have been ruled out.
 */
'use strict';

const https = require('https');
const http = require('http');
const zlib = require('zlib');
const fs = require('fs');

function rot47(buf) {
  const out = Buffer.allocUnsafe(buf.length);
  for (let i = 0; i < buf.length; i++) {
    const c = buf[i];
    out[i] = (c >= 33 && c <= 126) ? (33 + ((c - 33 + 47) % 94)) : c;
  }
  return out;
}

function fetchRaw(url) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept': '*/*',
        'Accept-Encoding': 'gzip, deflate, br',
      },
      timeout: 25000,
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        let body = Buffer.concat(chunks);
        const enc = (res.headers['content-encoding'] || '').toLowerCase();
        try {
          if (enc.includes('br')) body = zlib.brotliDecompressSync(body);
          else if (enc.includes('gzip')) body = zlib.gunzipSync(body);
          else if (enc.includes('deflate')) body = zlib.inflateSync(body);
        } catch (_) { /* return raw */ }
        resolve(body);
      });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

async function main() {
  const args = process.argv.slice(2);
  let raw;

  if (args[0] === '-') {
    raw = fs.readFileSync(0);
  } else if (args[0]) {
    raw = await fetchRaw(args[0]);
  } else {
    console.error('usage: node decode_rot47.js <url|-> [output.json]');
    process.exit(2);
  }

  if (process.argv.includes('--probe')) {
 const looksJson = raw[0] === 0x7b || raw[0] === 0x5b;
    const rotLooksJson = (raw[0] + 0x2f) % 256 === 0x7b;
    console.error(`bytes=${raw.length} startsWithBrace=${looksJson} rot47WouldStartBrace=${rotLooksJson}`);
  }

  const decoded = rot47(raw);
  const text = decoded.toString('utf8');

  let parsed;
  try { parsed = JSON.parse(text); }
  catch (e) {
    console.error('ROT47 decode succeeded but result is not valid JSON:', e.message);
    const out = args[1];
    if (out) fs.writeFileSync(out, decoded);
    process.exit(1);
  }

  const out = args[1];
  const pretty = JSON.stringify(parsed, null, 2);
  if (out) fs.writeFileSync(out, pretty);
  console.log(pretty);
}

main().catch((e) => { console.error('error:', e.message); process.exit(1); });
