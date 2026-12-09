---
name: encrypted-api-scraping
description: "Scrape APIs that encrypt responses (AES-GCM/AES-CBC) — find keys in frontend JS, decrypt, paginate, export. Covers browser-console approach as fallback when crypto libs aren't on the page."
tags: [api, scraping, encryption, aes, browser-console, reverse-engineering, rsa-handshake, jsencrypt, session-key-exchange]
triggers:
  - encrypted API response base64 blob
  - AES-GCM encrypted API data
  - government portal scraping
  - entity parameter encrypted
---
<!-- credit: OhMyOmop -->
<!-- credit: OhMyOmop -->

# Encrypted API Scraping

When an API returns encrypted blobs instead of plain JSON, the frontend JS must decrypt them. Two strategies: **intercept crypto** (programmatic) or **piggyback browser** (console script).

## 1. Recon — Identify Encryption

### Signs of encrypted API:
- Response has `"data": "long base64 string"` instead of JSON array
- Request body has `entity` / `payload` parameter with base64
- Frontend bundle has AES/CryptoJS/forge references

### Find the key and method:
1. **F12 → Sources → Ctrl+F** search for: `CryptoJS`, `forge`, `AES`, `GCM`, `encrypt`, `decrypt`, `APP_KEY`, `SECRET_KEY`
2. Look for hardcoded keys (base64 strings assigned to constants)
3. Identify mode: GCM (has `tagLength`, `authTag`) vs CBC (has `IV` + `PKCS7`)
4. Note the cipher flow: key derivation → IV extraction → decrypt → JSON.parse

### HAR file method (fastest):
1. F12 → Network → right-click requests → "Save all as HAR with content"
2. The HAR captures both encrypted request/response
3. Can replay from Python with known key

## 2. Strategy A — Programmatic (Python/curl)

Use when: you can extract the key and the crypto is reproducible.

```python
# Option A: PyCryptodome (pip install pycryptodome)
from Crypto.Cipher import AES
import base64, json

raw = base64.b64decode(b64_data)
iv = raw[:12]
tag = raw[-16:]       # last 16 bytes = auth tag
ciphertext = raw[12:-16]

key = base64.b64decode(APP_KEY)
cipher = AES.new(key, AES.MODE_GCM, nonce=iv)
plaintext = cipher.decrypt_and_verify(ciphertext, tag)
data = json.loads(plaintext)

# Encrypt:
iv = os.urandom(12)
cipher = AES.new(key, AES.MODE_GCM, nonce=iv)
ciphertext, tag = cipher.encrypt_and_digest(json.dumps(body).encode())
entity = base64.b64encode(iv + ciphertext + tag).decode()
```

```python
# Option B: cryptography library (pip install cryptography)
# Often easier to install on Windows than PyCryptodome
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import base64, json, os

def decrypt_gcm(b64_data, key_b64):
    raw = base64.b64decode(b64_data)
    iv, tag, ciphertext = raw[:12], raw[-16:], raw[12:-16]
    key = base64.b64decode(key_b64)
    plaintext = AESGCM(key).decrypt(iv, ciphertext + tag, None)
    return json.loads(plaintext.decode('utf-8'))

def encrypt_entity(obj, key_b64):
    key = base64.b64decode(key_b64)
    iv = os.urandom(12)
    ct_and_tag = AESGCM(key).encrypt(iv, json.dumps(obj).encode('utf-8'), None)
    return base64.b64encode(iv + ct_and_tag).decode('ascii')
```

**Pitfall**: VPS may be geo-blocked from target API. Test connectivity first.
**Pitfall**: `authorization` header is separate from encrypted entity — both are needed. Token expires fast (minutes). Grab fresh from browser Network tab right before running.

## 3. Strategy B — Browser Console (preferred for geo-blocked / complex auth)

Use when: API is geo-blocked, auth is complex, or you want to skip reverse-engineering.

### Template: Auto-paginating fetcher

```javascript
(async function fetchAll() {
  // 1. Load missing crypto libs
  if (typeof forge === 'undefined') {
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/node-forge@1.3.1/dist/forge.min.js';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
    console.log('forge loaded');
  }

  const APP_KEY = "BASE64_KEY_HERE";
  const API_BASE = "https://api.example.com";

  function decryptGCM(b64, keyB64) {
    const raw = CryptoJS.enc.Base64.parse(b64).toString(CryptoJS.enc.Latin1);
    const iv = raw.substring(0, 12);
    const tag = raw.substring(raw.length - 16);
    const ciphertext = raw.substring(12, raw.length - 16);
    const key = forge.util.decode64(keyB64);
    const decipher = forge.cipher.createDecipher('AES-GCM', key);
    decipher.start({ iv, tagLength: 128, tag: forge.util.createBuffer(tag) });
    decipher.update(forge.util.createBuffer(ciphertext));
    if (!decipher.finish()) throw new Error('Auth tag mismatch');
    return JSON.parse(decipher.output.toString());
  }

  function encryptEntity(obj, keyB64) {
    const key = forge.util.decode64(keyB64);
    const iv = forge.random.getBytesSync(12);
    const cipher = forge.cipher.createCipher('AES-GCM', key);
    cipher.start({ iv, tagLength: 128 });
    cipher.update(forge.util.createBuffer(JSON.stringify(obj), 'utf8'));
    cipher.finish();
    return forge.util.encode64(iv + cipher.output.getBytes() + cipher.mode.tag.getBytes());
  }

  async function apiPost(path, body) {
    const entity = encryptEntity(body, APP_KEY);
    const form = new FormData();
    form.append('entity', entity);
    const resp = await fetch(API_BASE + path, { method: 'POST', body: form });
    const json = await resp.json();
    return decryptGCM(json.data, APP_KEY);
  }

  // Paginate
  const first = await apiPost('/endpoint', { page: 1, per_page: 50 });
  const totalPages = first.total_page;
  let all = [...first.data];
  console.log(`Page 1/${totalPages}: ${all.length} rows`);

  for (let p = 2; p <= totalPages; p++) {
    try {
      const r = await apiPost('/endpoint', { page: p, per_page: 50 });
      all.push(...r.data);
      console.log(`Page ${p}/${totalPages}: total ${all.length}`);
      await new Promise(r => setTimeout(r, 800));
    } catch (e) {
      console.error(`Page ${p} failed, retrying...`, e.message);
      await new Promise(r => setTimeout(r, 2000));
      try {
        const retry = await apiPost('/endpoint', { page: p, per_page: 50 });
        all.push(...retry.data);
      } catch (e2) { console.error(`Page ${p} give up`); }
    }
  }

  // Download
  const blob = new Blob([JSON.stringify(all, null, 2)], {type: 'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'data_full.json';
  a.click();
  console.log(`DONE: ${all.length} records`);
  return all;
})();
```

## 4. Strategy C — DOM Scraping Fallback

Use when: cannot reverse crypto at all, or data is rendered in visible table.

```javascript
(async () => {
  const all = [];
  while (true) {
    const rows = [...document.querySelectorAll('table tbody tr')];
    rows.forEach(tr => {
      all.push([...tr.querySelectorAll('td')].map(td => td.textContent.trim()));
    });
    const next = document.querySelector('.pagination-next:not([disabled]), [class*="next"]:not(.disabled)');
    if (!next) break;
    next.click();
    await new Promise(r => setTimeout(r, 1500));
  }
  console.log(`${all.length} rows`);
  copy(all);
})();
```

## 5. Strategy D — HAR File Offline Extraction (BEST when available)

Use when: User has a HAR file from browser Network tab. This is the **fastest and most reliable** method — no network calls, no auth needed, no geo-blocking.

**Key insight**: A HAR file captured while the user browsed through ALL pages contains ALL encrypted responses already. Just decrypt them offline.

```python
import json, base64, csv
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

def decrypt_gcm(b64_data, key_b64):
    raw = base64.b64decode(b64_data)
    iv, tag, ct = raw[:12], raw[-16:], raw[12:-16]
    return json.loads(AESGCM(base64.b64decode(key_b64)).decrypt(iv, ct + tag, None).decode('utf-8'))

def extract_from_har(har_path, app_key_b64):
    har = json.load(open(har_path))
    all_data = []
    for i, entry in enumerate(har['log']['entries']):
        text = entry['response']['content'].get('text', '')
        if not text: continue
        resp = json.loads(text)
        if 'data' not in resp: continue
        try:
            decrypted = decrypt_gcm(resp['data'], app_key_b64)
            rows = decrypted.get('data', decrypted if isinstance(decrypted, list) else [])
            all_data.extend(rows)
            print(f"[+] Entry {i+1}: +{len(rows)} rows (total: {len(all_data)})")
        except Exception as e:
            print(f"[!] Entry {i+1}: {e}")
    # Dedup by unique key
    seen = set()
    unique = []
    for r in all_data:
        key = r.get('id') or r.get('id_keluarga') or r.get('uuid') or r.get('no_kk')
        if key and key not in seen:
            seen.add(key)
            unique.append(r)
        elif not key:
            unique.append(r)
    return unique
```

**Why this is best:**
- No auth headers needed (response already captured)
- No geo-blocking (no network calls)
- No rate limiting (offline)
- All pages already in the file if user browsed through them
- Works even if auth tokens expired since capture

**Workflow when user sends HAR/zip:**
1. `file <path>` — check if it's actually JSON (Telegram may name it .zip)
2. Parse as JSON → check `har.log.entries`
3. Find response patterns → identify encrypted data field
4. Extract APP_KEY (from memory or ask user)
5. Decrypt all entries → dedup → save JSON + CSV

## 6. CSV Export Best Practices (Indonesian Excel users)

```python
import csv

fields = list(data[0].keys())
with open('output.csv', 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f, quoting=csv.QUOTE_ALL, lineterminator='\r\n')
    w.writerow(fields)
    for row in data:
        w.writerow([str(row.get(k, '')) for k in fields])
```

- **`csv.QUOTE_ALL`** — prevents comma/character issues in fields
- **`utf-8-sig`** (BOM) — Excel detects charset correctly for Indonesian text
- **`lineterminator='\r\n'`** — Windows CRLF, prevents Excel display issues
- **Explicit values** — Replace empty strings with descriptive labels ("AKTIF"/"NONAKTIF" not ""/"NONAKTIF")

## Pitfalls

1. **`forge is not defined`** — Page does not load node-forge. Load it dynamically from CDN (see template above).
2. **`CryptoJS is not defined`** — Page does not use CryptoJS. Load from CDN: `https://cdn.jsdelivr.net/npm/crypto-js@4.2.0/crypto-js.min.js`
3. **Entity/keys expire** — Encrypted params often contain session tokens or timestamps. If getting auth errors, refresh page and re-extract APP_KEY.
4. **Blank results from DOM scrape** — Selectors do not match. Run diagnostic: check `document.querySelectorAll('table')` / shadow DOM / iframes.
5. **Running JS as Python** — Users sometimes paste browser JS into .py files. Always label clearly: "paste in F12 Console" vs "save as .py and run". When sending files, use `.py` for Python and `.js` for browser console scripts. If sending as `.txt`, prepend a clear comment header.
6. **Rate limiting** — Government portals often rate-limit. 500-1000ms delay between pages is safe. Retry on 429/500.
7. **Geo-blocking** — VPS IPs often blocked by .go.id domains. Browser console approach bypasses this since it runs from user local browser. HAR offline extraction also bypasses (no network calls).
8. **per_page limits** — Some APIs cap at 50/100 per page even if you request more. Test with small page first, then use actual limit.
9. **AUTH header not always needed** — Some encrypted APIs don't require auth headers; the encryption (entity field) acts as authentication. Always test without auth first. If API works without it, skip it in scripts.
10. **HAR files disguised as .zip** — Telegram may save .har files as .zip. Use `file <path>` to check — if it's JSON text, it's a HAR file. Parse directly with `json.load()`.
11. **Dedup after pagination** — Always deduplicate scraped results by a unique key field. Some APIs return overlapping records across pages. Find the unique identifier first (UUID, ID, no_kk, etc.).
12. **Empty status fields** — Replace empty strings with explicit labels before exporting. Indonesian users expect "AKTIF"/"NONAKTIF" not ""/"NONAKTIF". Same pattern for any yes/no/status fields.

## 7. Session-Based Key Exchange (RSA + AES-GCM)

Some APIs (especially Telegram mini apps) use **per-session AES keys** exchanged via RSA handshake, instead of hardcoded static keys. The frontend uses `JSEncrypt` (PKCS1v1.5) + Web Crypto `AES-GCM`.

### How to identify:
- JS has `handshake` endpoint call before other API calls
- RSA public key hardcoded as `-----BEGIN PUBLIC KEY-----...`
- `JSEncrypt` library referenced (uses PKCS1v1.5, NOT OAEP)
- AES key generated at runtime: `I(16)` = `secrets.token_hex(16)` (hex string, not bytes)

### Critical asymmetry (common pitfall):
- **Requests**: AES-GCM encrypt WITH AAD = `f"{timestamp}:{nonce_hex}"`
- **Responses**: AES-GCM decrypt WITHOUT AAD

Mixing these up causes `MAC check failed` / `ValueError: MAC check failed`.

### Full implementation: see `telegram-miniapp-bot` skill → `references/rsa-aes-gcm-handshake.md`

### Auth Headers (Beyond Authorization Bearer)

Many encrypted mini apps require additional headers beyond the standard `Authorization: Bearer <jwt>`:
```python
headers = {
    'Content-Type': 'application/json',
    'deviceid': secrets.token_hex(16),    # 32 hex chars, generated once per session
    'X-Session-ID': session_id,           # from handshake response
    'Authorization': f'Bearer {jwt}',     # from login endpoint
}
```
- `deviceid` — found in JS as `E.deviceid` or `localStorage.getItem("deviceid")`. Generated once, reused.
- `X-Session-ID` — from the handshake response's `sessionId` field
- Missing any of these causes silent failures (200 OK with wrong data) or 400/401 errors

### Quick reference (PyCryptodome):
```python
# Key exchange
aes_key_hex = secrets.token_hex(16)  # 32 hex chars
encrypted_key = base64.b64encode(PKCS1_v1_5.new(RSA.import_key(pub_pem)).encrypt(aes_key_hex.encode()))

# Request encrypt (WITH AAD)
nonce_hex = secrets.token_hex(12)
aad = f"{timestamp_ms}:{nonce_hex}"
c = AES.new(bytes.fromhex(aes_key_hex), AES.MODE_GCM, nonce=bytes.fromhex(nonce_hex))
c.update(aad.encode())
ct, tag = c.encrypt_and_digest(json.dumps(data).encode())

# Response decrypt (NO AAD)
d = AES.new(bytes.fromhex(aes_key_hex), AES.MODE_GCM, nonce=iv_bytes)
pt = d.decrypt_and_verify(ct_bytes, tag_bytes)  # No d.update() call!
```
