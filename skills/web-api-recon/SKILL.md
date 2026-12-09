---
name: web-api-recon
description: "Reverse engineer encrypted web APIs from HAR files, browser DevTools, and captured traffic. Identify encryption formats (Laravel, JWT, custom AES), extract JS bundles for key discovery, map API endpoint structures. Covers Indonesian gov sites (Kemensos SIKS/DTKS, etc.) and similar Laravel-backed APIs."
tags: [har, api-recon, encryption, laravel, reverse-engineering, javascript, browser-devtools, indonesian-gov, aes, decrypt, nuxt, vue, phaser, otp, cookie-auth, wasm, webassembly, kotlin, ktor, firebase, email-link-signin, imap-otp, attapoll]
triggers:
  - har file
  - analyze har
  - reverse engineer api
  - api encryption
  - decrypt api response
  - find api key
  - wasm binary
  - webassembly api
  - kotlin wasm
  - composeapp.js
  - strings app.wasm
  - laravel encryption
  - browser network capture
  - devtools network
  - siks.kemensos
  - dtks.kemensos
  - api.kemensos
  - indonesian gov api
  - bantuan sosial
  - bansos
  - dtsen
  - dtks
  - next.js api
  - __NEXT_DATA__
  - webpack chunk
  - jsbridge
  - multi-brand platform
  - referral exploit
  - invite link exploit
  - firebase email link
  - email signin link
  - sendOobCode
  - signInWithEmailLink
  - imap otp
  - gmail otp
  - oobCode extraction
  - firebase auth automation
  - attapoll
  - survey app api
  - reward app automation
  - vite spa
  - express react
  - admin console discovery
  - token earn exploit
  - client-side amount spoofing
  - vite env extraction
  - __VITE_ENVS__
  - gamified platform exploit
  - signup code bypass
  - promo code brute force
  - clicker game exploit
  - express vite spa recon
  - admin panel takeover
  - otp session kill
  - fastbit
  - sms activation
  - virtual number
  - otp receive
  - otp bypass
  - 1 attempt kill
  - otp session kill
  - admin brute force
  - rate limit bypass
  - browser autofill credential leak
  - sqlite backend detection
  - nuxt.js spa
  - nuxt 3
  - __NUXT__
  - pinia store
  - phaser game
  - phaser.io
  - game engine
  - pre-determined result
  - otp timer bypass
  - client-side timer
  - api tester page
  - /try endpoint
  - cookie auth
  - useCookie
  - vue spa
  - google recaptcha v3
  - claim prize api
  - goal_status
related_skills:
  - apk-api-recon
  - pentest
  - crypto-casino-botting
  - browser-agent
  - telegram-miniapp-bot
---
<!-- credit: OhMyOmop -->
<!-- credit: OhMyOmop -->

# Web API Reverse Engineering from HAR / Captured Traffic

## When to use
- User provides a `.har` file and wants to extract/decrypt API data
- Target site uses encrypted request/response bodies
- Need to identify encryption format from JS bundles
- Indonesian government sites (Kemensos, Kemendikbud, etc.)
- Laravel-backed APIs with AES encryption
- Next.js SSR apps with native mobile hybrid (WebView + JSBridge)
- Mobile app referral/reward platforms (PinJoy, ReelsCash, etc.)
- Multi-brand platforms (same backend, multiple frontend domains)
- Express/Node.js + Vite React SPA platforms (investment, crypto, gamified)
- Gamified token platforms with earn/claim/companion mechanics
- **Nuxt.js 3 (Vue.js) SPAs with Phaser game engine**
- **Canvas-based game apps with pre-determined server-side results**
- **OTP-based auth apps with client-side-only timer protections**
- **Any web app with a `/try` or `/api-tester` development page exposed**

## Step-by-step workflow

### 0. Next.js SSR App Recon (React/Next.js targets)

Many modern reward/referral platforms use Next.js SSR with a native mobile WebView hybrid. Quick recon:

**Read `__NEXT_DATA__`** — embedded in every SSR page:
```bash
curl -sL "https://target.com/page" | grep -oP '__NEXT_DATA__.*?</script>' | python3 -c "import sys,json; print(json.dumps(json.loads(sys.stdin.read().split('type=\"application/json\">')[1].split('</script>')[0]),indent=2))"
```
Reveals: `buildId`, `page`, `query` params, `locale`, `pageProps`.

**Find webpack chunks** — Next.js exposes chunk manifest:
```bash
# Build manifest reveals all route chunks
curl -sL "https://target.com/_next/static/{buildId}/_buildManifest.js"
# Or try turbopack format
curl -sL "https://target.com/_next/static/chunks/turbopack-*.js"
```

**Systematic chunk download + grep**:
```python
# Download all chunks from HTML <script> tags, then search
chunks = re.findall(r'/_next/static/chunks/([a-f0-9]+)\.js', html)
for chunk in chunks:
    content = curl(f"https://target.com/_next/static/chunks/{chunk}.js")
    endpoints = re.findall(r'["\'](/api/[a-zA-Z0-9/_-]+)["\']', content)
    hosts = re.findall(r'["\']https?://([a-zA-Z0-9.-]+\.[a-z]{2,6})["\']', content)
    auth = re.findall(r'(?:Token|token|localStorage|setItem|getItem)[^;]{0,150}', content)
```

**Multi-brand detection** — same backend often serves multiple frontend brands:
```javascript
// Pattern in JS: host-based routing to same API
const brands = [{host:"web.brand1.com", suffix:"brand1.com"}, {host:"web.brand2.com", suffix:"brand2.com"}]
// Found in chunk: list all hostnames, then test each as API domain
```

### 0b. JSBridge Auth Credential Flow (Native ↔ WebView)

When the target is a native app with embedded WebView, auth credentials flow from native → WebView via JSBridge:

**Detection pattern in JS**:
```javascript
// JSBridge call signature
window.pinjoy || window.webkit?.messageHandlers?.pinjoy || window.reelscash?.jsbridge
// Or: postMessage(JSON.stringify({action:"jsbridge", method:{method, params, callback}}))
```

**Credential storage keys** — search chunks for localStorage keys:
```bash
grep -oP 'XB_[A-Z_]+' chunk.js  # XB_ prefix is common for app-prefixed keys
# e.g. XB_USER_ID, XB_USER_SECRET_KEY, XB_COUNTRY_CODE, XB_USER_NAME
```

**Auth header construction** — find `prepareHeaders` or `addCommonHeaders`:
```javascript
// Typical pattern: custom headers instead of Bearer token
headers.set("User-Id", localStorage.getItem("XB_USER_ID"))
headers.set("User-Secret-Key", localStorage.getItem("XB_USER_SECRET_KEY"))
headers.set("Country-Code", country)
headers.set("product", "pinjoy")
```

**Pitfall**: User creation happens in the native app, NOT via web API. The web frontend just receives credentials. To find the registration API, you need the APK (see `apk-api-recon` skill).

### 0c. Internal/Admin Endpoint Discovery

Exposed admin endpoints can be found by probing paths from JS bundles:
```bash
# Common internal endpoint patterns
/api/internal/user/frozen    # freeze/unfreeze users
/api/internal/user/info      # admin user lookup
/api/admin/*                 # admin panel APIs
```

**Enumeration via error messages** — different errors reveal user existence:
- `"not in whitelist"` = user found, but IP/auth blocks you ← USER EXISTS
- `"email/adid not found"` = user doesn't exist ← USER NOT FOUND
- `"Must login"` = endpoint exists, needs auth ← ENDPOINT VALID

Use this differential to enumerate valid user IDs without authentication.

### 0d. Post-Hoc API Discovery via Performance API

When you can't inject a fetch interceptor before page load (e.g., the page already loaded, or you're analyzing a live session), use the browser's **Performance API** to discover all API calls made during page navigation:

```javascript
// Run in browser console AFTER the page has loaded and you've interacted with it
const entries = performance.getEntriesByType('resource');
const apiCalls = entries.filter(e => 
    e.name.includes('api.DOMAIN') || 
    e.name.includes('/api/') ||
    (e.name.includes('DOMAIN') && 
     !e.name.includes('.js') && !e.name.includes('.css') && 
     !e.name.includes('.png') && !e.name.includes('.jpg') &&
     !e.name.includes('.svg') && !e.name.includes('.woff') &&
     !e.name.includes('google') && !e.name.includes('facebook') &&
     !e.name.includes('clarity') && !e.name.includes('gtm') &&
     !e.name.includes('sentry') && !e.name.includes('privy') &&
     !e.name.includes('walletconnect') && !e.name.includes('intercom') &&
     !e.name.includes('statsig') && !e.name.includes('cdn-cgi'))
);
console.log(JSON.stringify(apiCalls.map(e => ({
    name: e.name,
    type: e.initiatorType,
    status: e.responseStatus,
    size: e.transferSize
})), null, 2));
```

**Advantages over fetch/XHR interceptor:**
- No need to inject before page load — works post-hoc
- Captures ALL resources including those from before the interceptor was injected
- Shows initiatorType (fetch, xmlhttprequest, script, img, etc.)
- Shows response status and transfer size
- Works in sandboxed browser environments where localStorage is blocked

**Limitations:**
- Only captures requests that completed — in-flight requests at the time of capture are missed
- Cross-origin requests may show `transferSize: 0` due to CORS restrictions
- Cleared on page navigation (full reload) — use client-side routing pages only

### 0e. Next.js RSC (React Server Components) API Pattern

Modern Next.js apps use Server Components where API calls are made **server-side** during SSR, not from the browser. This means:

- **Authenticated API endpoints appear as 404** from the browser — they don't exist as traditional REST routes
- The real API calls are embedded in Next.js server actions, not exposed as `/api/` endpoints
- Only public endpoints (like `getConnectionData`, `providers`) are accessible from the browser

**Detection pattern:**
```javascript
// RSC calls appear as GET requests with `?_rsc=` parameter
// These are NOT API calls — they're React Server Component payloads
performance.getEntriesByType('resource')
  .filter(e => e.name.includes('?_rsc='))
  .map(e => e.name)
```

**What to do when all API endpoints return 404:**
1. The API is likely proxied through the main Next.js domain (not a separate API subdomain)
2. Check `api.DOMAIN` — if it returns **521** (Cloudflare origin offline), the API is exclusively served through the Next.js app
3. Check for WebSocket connections — real-time features (casino, chat) often use WebSocket
4. Extract API calls from the browser's performance entries (see section 0d above)
5. Download ALL JS bundles and search for API endpoint patterns, server action names, and GraphQL operation names

### 0f. `api.DOMAIN` 521 Pattern (Next.js on Vercel/Same-Origin API)

When the API subdomain (`api.rolly.io`, `api.target.com`) returns **521** (Cloudflare origin offline) but the main domain works:
- The API is proxied through the main Next.js app, not a separate backend
- All API calls go through the same domain as the frontend (`/api/front-gateway/*`)
- The `api.` subdomain exists in DNS but has no origin server — it's a phantom subdomain
- This is common for Next.js apps deployed on Vercel with API routes

**Detection:**
```bash
curl -sv "https://api.DOMAIN/" 2>&1 | grep -E "521|HTTP/"
# Returns: 521 origin offline
```

**Implication:** There's no separate backend to attack directly. All API testing must go through the main Next.js domain.

### 0g. Network Interceptor Pattern (Browser-Based API Discovery)

When you can't extract endpoints from static JS analysis (complex Next.js apps, dynamic routing, auth-gated pages), use a **fetch/XHR interceptor** in the browser to capture ALL API calls the app makes during navigation.

**Setup (run BEFORE navigating to target pages):**
```javascript
// In browser console — intercept all fetch and XHR calls
window.__apiLog = [];
const origFetch = window.fetch.bind(window);
window.fetch = async function(...args) {
  const url = typeof args[0] === 'string' ? args[0] : args[0]?.url || '';
  const method = args[1]?.method || 'GET';
  const headers = args[1]?.headers || {};
  const headerKeys = typeof headers === 'object' ? Object.keys(headers) : [];
  window.__apiLog.push({url, method, headers: headerKeys, time: Date.now()});
  return origFetch(...args);
};

const origOpen = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function(method, url, ...rest) {
  window.__apiLog.push({url, method, type: 'xhr', time: Date.now()});
  return origOpen.call(this, method, url, ...rest);
};
```

**Then navigate the app** — click through pages, trigger actions, open modals:
```javascript
// Read captured calls (filter out analytics/static)
const apiCalls = window.__apiLog.filter(c =>
  c.url.includes('api.target.com') || c.url.includes('/v1/') || c.url.includes('/api/')
);
```

**What this reveals:**
- **Exact endpoint paths** — `/v1/missions/available/me?limit=48&offset=0&sortBy=recommended` (not guessed)
- **Auth headers used** — `['Authorization']`, `['X-Auth-Session', 'X-Device-Fingerprint', 'x-csrf-token']`
- **Header naming conventions** — `x-csrf-token` vs `X-CSRF-Token` (case matters for some servers)
- **CSRF double-submit pattern** — `GET /csrf-token` → `x-csrf-token` header + `_csrf` cookie
- **Next.js RSC calls** — `['rsc', 'next-router-state-tree', 'next-url', 'x-deployment-id']`

**React form submit interception** — When a form uses empty `name` attributes and React event handlers (no `action` on `<form>`, no traditional submit), use JavaScript to trigger the React handler and capture the underlying fetch:
```javascript
// 1. Inspect the form to find empty-name inputs
const input = document.querySelector('main form input');
input.name = 'wallet';           // React reads .value, not .name, but forcing name helps
input.value = '0xValidAddress';  // Set the value

// 2. Re-install interceptor before submitting
const origFetch = window.fetch.bind(window);
window.fetch = async function(...args) {
    const [url, opts] = args;
    if (String(url).includes('link_wallet')) {
        window.__revealedCall = {url, method: opts?.method, body: opts?.body};
    }
    return origFetch(...args);
};

// 3. Dispatch synthetic submit event (triggers React onSubmit handler)
document.querySelector('main form').dispatchEvent(
    new Event('submit', {bubbles: true, cancelable: true})
);

// 4. Read __revealedCall to see the real endpoint + payload
```
This reveals the actual API endpoint (e.g., `/web_api/link_wallet.php`) and exact payload format (`{"api_key":"...","wallet":"..."}`) that would otherwise be hidden behind React's synthetic event system.

**Pitfall:** The interceptor resets on page navigation (full reload). For Next.js apps with client-side routing, the interceptor survives navigation. For full reloads, re-inject after load.

**Pitfall:** Some apps override `fetch` themselves (for auth token injection). To avoid breaking the app, always call `origFetch(...args)` and only LOG, don't modify requests.

### 0h. npm Package Discovery for WASM/Verification Libraries

When a crypto casino or ZK-powered platform uses WASM libraries for client-side verification, check the npm registry for the package. The verification library often contains ALL the game logic, hash functions, and payout formulas:

```bash
# Find the package from the JS bundle (search for import statements)
# Common patterns: @PROJECT/verify, @PROJECT/wasm-signer, @PROJECT/sdk
curl -s "https://registry.npmjs.org/@rolly-dev/wasm-signer" | python3 -c "import sys,json; d=json.load(sys.stdin); print('Latest:', d.get('dist-tags',{}).get('latest')); print('Versions:', list(d.get('versions',{}).keys()))"

# Download the tarball
curl -sL "https://registry.npmjs.org/@rolly-dev/wasm-signer/-/wasm-signer-1.28.1.tgz" -o /tmp/wasm-signer.tgz
tar -xzf /tmp/wasm-signer.tgz -C /tmp/

# Check the package structure
ls /tmp/package/js/
# browser.mjs, node-inline.cjs, index.d.ts, react.mjs

# Extract all exported functions
cat /tmp/package/js/browser.mjs | grep -oP 'export \{[\s\S]+\}' | grep -oE '\w+' | sort -u
```

**What this reveals:**
- All verification functions (hash, seed, payout)
- Auth/security functions (session key derivation, user seed generation)
- Game-specific payout formulas
- WASM binary path (e.g., `dist/web/rolly_wasm_signer.js`)
- React bindings (if any)

**Pitfall:** The package files may have unusual timestamps (e.g., 1985) — this is normal for archived packages, not a sign of tampering.

### 1. Analyze the HAR file
```python
import json
with open('target.har') as f:
    har = json.load(f)

entries = har['log']['entries']
# Filter: skip OPTIONS, static assets (css/js/woff/png/analytics)
api_entries = [e for e in entries if e['request']['method'] != 'OPTIONS'
    and not any(x in e['request']['url'] for x in ['.css','.js','.woff','.png','analytic','static/'])]
```

Key things to extract per entry:
- URL, method, status
- Request headers (especially Authorization, custom tokens)
- Request body (postData.text or postData.params)
- Response body (response.content.text)
- Response headers (x-app-version, custom headers)

### 2. Identify encryption format
Two common patterns:

**Pattern A: Laravel Crypt::encrypt (JSON envelope)**
```json
{"iv":"base64_iv==","value":"base64_ciphertext==","mac":"hex_hmac","tag":""}
```
- IV = 16 bytes (AES-256-CBC)
- Value = ciphertext (must be multiple of 16 bytes)
- MAC = HMAC-SHA256(key, iv.value) for verification
- Wrapped in base64 at the outer level

Detection: base64-decode the response data, check if it parses as JSON with `iv`/`value`/`mac` keys. The raw base64 often starts with `eyJpvi` (=`{"iv").

**Pattern B: AES-GCM raw encryption (common in Indonesian gov sites)**  
- Response `data` field is raw base64-encoded  
- Structure: `IV(12 bytes) + ciphertext + auth_tag(16 bytes)`  
- **NOT** 16-byte IV — GCM standard uses 12-byte nonce  
- Key hardcoded in main JS bundle as `APP_KEY:"base64value=="`  
- pycryptodome: `AES.new(key, AES.MODE_GCM, nonce=iv)` + `decrypt_and_verify(ct, tag)`

**Pattern B2: Custom AES-CBC raw**  
- Response `data` field is raw base64-encoded ciphertext  
- First 16 bytes = IV, rest = ciphertext  
- Key hardcoded in main JS bundle

**Pattern C: JWT/JWE**
- Three dot-separated base64 segments
- Header.payload.signature

### 3. Extract JS bundles for key discovery

The encryption key is almost always in the **main JS bundle** (e.g., `main.[hash].js`, `app.[hash].js`), NOT in chunk files.

**Critical pitfall**: HAR files often do NOT capture the main bundle because it was already cached by the browser. Only chunk files (loaded on-demand for specific routes) appear in the HAR.

To get the main bundle:
1. Ask user to check DevTools → Sources → `/static/js/` for `main.*.js` or `app.*.js`
2. Or use console: `performance.getEntriesByType('resource').filter(r=>r.name.includes('.js')).map(r=>r.name)`
3. Or try Wayback Machine CDX API: `http://web.archive.org/cdx/search/cdx?url=TARGET/static/js/*&output=text&fl=original`

**What to search for in JS (main bundle first):**
```bash
# APP_KEY — most common pattern in React SPAs built on Laravel backends
grep -oP 'APP_KEY:"[^"]+"' main.*.js

# Crypto library patterns
grep -oiE '(aes|encrypt|decrypt|CryptoJS|cipher|CBC|ECB|GCM|Pkcs7|forge)' *.js

# Potential keys (16/24/32 byte strings)
grep -oP '"[A-Za-z0-9+/]{32,44}={0,2}"' *.js  # 32-byte base64 keys (APP_KEY format)

# Laravel-specific
grep -oP 'base64:[A-Za-z0-9+/=]{20,50}' *.js

# API base URL / service config
grep -oP '"(https?://api\.[^"]+)"' *.js
```

**Webpack structure**: Chunks define modules with IDs like `30430:function(u,e,n){...}`. The main bundle contains the runtime + shared modules (crypto, HTTP client, auth). Module imports use `n(moduleId)` or `t(moduleId)`.

### 4. Identify auth flow
Common patterns:
- **OTP-based**: POST `/matching-otp` with encrypted NIK → returns encrypted token
- **Header-less auth**: Token stored in encrypted response, passed back as `entity` field
- **Cookie-based**: Session cookies set after login
- **Bearer token**: Standard Authorization header

### 5. Decrypt and extract data

For Laravel format:
```python
import json, base64
from Crypto.Cipher import AES
from Crypto.Util.Padding import unpad

inner = json.loads(base64.b64decode(encrypted_response))
iv = base64.b64decode(inner['iv'])
value = base64.b64decode(inner['value'])

cipher = AES.new(key, AES.MODE_CBC, iv)
plaintext = unpad(cipher.decrypt(value), AES.block_size)
data = json.loads(plaintext)
```

For raw AES-GCM format (12-byte IV + ciphertext + 16-byte tag):
```python
decoded = base64.b64decode(encrypted_data)
iv = decoded[:12]         # GCM uses 12-byte nonce
tag = decoded[-16:]       # last 16 bytes = auth tag
ciphertext = decoded[12:-16]

from Crypto.Cipher import AES
cipher = AES.new(key, AES.MODE_GCM, nonce=iv)
plaintext = cipher.decrypt_and_verify(ciphertext, tag)  # raises ValueError if tag mismatch
data = json.loads(plaintext)
```

For raw AES-CBC format (16-byte IV prepended):
```python
decoded = base64.b64decode(encrypted_data)
iv, ciphertext = decoded[:16], decoded[16:]
cipher = AES.new(key, AES.MODE_CBC, iv)
plaintext = unpad(cipher.decrypt(ciphertext), AES.block_size)
```

### 6a. API Version Headers & Content-Type Patterns
**GrabPoints pattern discovered 2026-07-20:**
Some modern APIs require specific `Content-Type` version headers, not standard `application/json`:

```python
# CRITICAL: GrabPoints requires API version in Content-Type
headers = {
    'Content-Type': 'application/vnd-v4.0+json',  # NOT application/json
    'Origin': 'https://grabpoints.com',
    'Referer': 'https://grabpoints.com/',  # Homepage, not signup page
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/<host> Safari/537.36',
}

# Registration endpoint pattern
payload = {
    "email": "<email>",
    "password": "Password123",
    "passwordVerification": "Password123",
    "referrer": None
}

# curl-cffi implementation
from curl_cffi import requests as curl_requests
session = curl_requests.Session(impersonate="chrome110")
session.headers.update(headers)

# Get homepage cookies first (some platforms require this)
session.get("https://grabpoints.com/", timeout=10)

# Register
resp = session.post("https://api.grabpoints.com/signup", json=payload)
```

**Domain Selection Strategy from GrabPoints:**
- ✅ `yahoo.com` - Most reliable (gmail.com often returns "email already exists" even for random addresses)
- ✅ `outlook.com` - Works well
- ✅ `hotmail.com` - Acceptable
- ❌ Temporary/disposable domains - Usually blocked

**Rate Limiting Pattern Observed:**
After 2-3 successful registrations, server starts returning "email already exists" for fresh random emails — indicates IP-based rate limiting or pattern detection.

### 6b. Encrypt request bodies (for API replay)
```python
from Crypto.Random import get_random_bytes
def encrypt_entity(obj, key):
    iv = get_random_bytes(12)
    cipher = AES.new(key, AES.MODE_GCM, nonce=iv)
    ciphertext, tag = cipher.encrypt_and_digest(json.dumps(obj).encode('utf-8'))
    return base64.b64encode(iv + ciphertext + tag).decode()

# Usage: POST as multipart form-data
#   form.append('entity', encrypt_entity({"page": 1, "per_page": 10}, APP_KEY))
```

### 6b. Fetch all pages (pagination pattern)
```python
import time
all_data = []
for page in range(1, total_pages + 1):
    encrypted = encrypt_entity({"page": page, "per_page": 10}, APP_KEY)
    # POST multipart form-data with entity field
    resp = api_post(endpoint, encrypted)
    decrypted = decrypt_gcm(resp['data'], APP_KEY)
    all_data.extend(decrypted['data'])
    time.sleep(0.3)  # avoid rate limiting
```

### 7. Browser-side script (when VPS can't reach the API)

When the target blocks non-local IPs, deliver a browser console script to the user. Key rules:

**Use Web Crypto API (`crypto.subtle.*`), NOT `forge` or `CryptoJS`.**
These libraries are bundled inside the app's webpack modules and NOT exposed as browser globals. Using `forge.cipher.*` or `CryptoJS.AES.*` in console will throw `ReferenceError: forge is not defined`.

Template for AES-GCM encrypt/decrypt in browser:
```javascript
(async()=>{
const APP_KEY="DuwlELKGgZKS0EO64/5ROG0UEy84IiebaIoNLAi0bFU=";
const kb=Uint8Array.from(atob(APP_KEY),c=>c.charCodeAt(0));
async function getKey(){return crypto.subtle.importKey("raw",kb,{name:"AES-GCM"},false,["encrypt","decrypt"])}
function toB64(buf){let s="";const a=new Uint8Array(buf);for(let i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s)}
function fromB64(b){return Uint8Array.from(atob(b),c=>c.charCodeAt(0))}
async function dec(b){
  const raw=fromB64(b),iv=raw.slice(0,12),tag=raw.slice(-16),ct=raw.slice(12,-16);
  const buf=new Uint8Array(ct.length+tag.length);buf.set(ct);buf.set(tag,ct.length);
  const k=await getKey();
  const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv,tagLength:128},k,buf);
  return JSON.parse(new TextDecoder().decode(pt));
}
async function enc(o){
  const iv=crypto.getRandomValues(new Uint8Array(12)),k=await getKey(),
    pt=new TextEncoder().encode(JSON.stringify(o)),
    ct=await crypto.subtle.encrypt({name:"AES-GCM",iv,tagLength:128},k,pt),
    raw=new Uint8Array(12+ct.byteLength);raw.set(iv);raw.set(new Uint8Array(ct),12);
  return toB64(raw);
}
async function api(body){
  const f=new FormData();f.append("entity",await enc(body));
  const r=await fetch("API_ENDPOINT",{method:"POST",body:f,headers:{authorization:TOKEN}});
  if(!r.ok)throw new Error("HTTP "+r.status);
  return dec((await r.json()).data);
}
// ... pagination loop ...
})();
```

**Auth token in browser**: The app stores the token in localStorage. Key name varies:
- `"token"` (most common)
- `"@secure.s.token"` (some apps)
- Check with: `for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.includes("token"))console.log(k,localStorage.getItem(k))}`

**Debug-first approach**: Always send a DEBUG script first that tests which token key works, before sending the full fetch script. This avoids back-and-forth on 401 errors.

### 8. Reconstruct API calls
Once decrypted, map the full API:
- Base URL
- Auth mechanism
- Available endpoints
- Request/response schemas
- Pagination patterns
- Rate limits (check x-ratelimit-* headers)

## Common pitfalls

1. **HAR missing main JS bundle** — Always ask user for the main bundle; chunk files don't contain crypto logic. Ask user to run: `performance.getEntriesByType('resource').filter(r=>r.name.includes('.js')).map(r=>r.name)` in console
2. **Source map literal != runtime value** — Source maps contain the ORIGINAL source code (pre-build), NOT the final substituted values. `api_key` values shown in source map may be variable names (e.g., `api_key`) not actual runtime values. A value that looks like `api_key:"iukofkIJIgeghh££3k..."` extracted from minified JS analysis is often corrupted/garbage from the minifier. Always verify by intercepting live network calls in the browser.
3. **Non-ASCII characters in API keys get mangled by Python** — When an `api_key` or auth token contains non-ASCII characters (e.g., `££` in `iukofkIJIgeghh££3kofgrgergergel5ger44ggee`), Python `requests` with default UTF-8 encoding may silently strip or replace them, causing server-side validation to fail. The server may respond with the attempted key in the error message (information leakage). **Always capture keys via live browser network interception** (`window.fetch` override in console) where the browser's native Unicode handling preserves the exact bytes. Never rely on source map extraction or terminal copy-paste for keys with special characters.
4. **Session cookies are fingerprinted to browser context** — Some PHP backends (Kepithor pattern) bind sessions to TLS fingerprint, IP, and browser context. Cookie replay from Python/terminal returns `{"authenticated":false}` even with full cookie string. **Workaround:** Use browser-based automation (Playwright/CloakBrowser) and make API calls via `page.evaluate('fetch(...)')` where the session is valid. For Python-based automation, look for alternative auth mechanisms (JWT in localStorage, API keys, bearer tokens).
5. **AES-GCM vs AES-CBC** — GCM uses 12-byte nonce (not 16). Wrong IV size = silent garbage decryption. Check: if ciphertext length is NOT a multiple of 16 after removing IV, it's likely GCM (remaining = ct + 16-byte tag)
3. **Site blocks non-local IPs** — Indonesian gov sites often block foreign IPs. When VPS can't reach the API, deliver a browser console script to the user instead of trying to fetch from server. The user runs it locally while logged in.
4. **Two different encryption formats** — Same API may use Laravel format for `/master/` endpoints and AES-GCM for `/siks/` `/dtsen/` endpoints
5. **APP_KEY in main bundle** — Search for `APP_KEY:"..."` pattern (base64 value), NOT `base64:` prefix. The key is typically injected from env at build time
6. **Kong API gateway** — Indonesian gov sites often use Kong; check `x-kong-*` headers for gateway info
7. **Rate limiting** — `x-ratelimit-remaining` header shows remaining requests
8. **CORS** — API may require specific Origin/Referer headers
9. **Entity field is encrypted input** — Both requests AND responses may be encrypted
10. **`forge` and `CryptoJS` are NOT browser globals** — They're bundled inside the app's webpack modules, NOT exposed to `window`. You CANNOT use `forge.cipher.*` or `CryptoJS.*` in a console script. Use **Web Crypto API** (`crypto.subtle.*`) instead — it's native to all modern browsers and works identically for AES-GCM.
11. **Wasm + composeApp.js linked analysis** — Kotlin/Wasm (Compose Multiplatform) apps: the `composeApp.js` is the Wasm loader, NOT the application logic. Download BOTH files: the composeApp.js to find the Wasm file hash (`grep -oP 'exports\\.r\\+p\\+\"[a-f0-9]+\\.wasm\"' composeApp.js`), and the Wasm binary for the actual API endpoints. The Wasm binary is 10-15MB and contains ALL API endpoints, base URLs, and feature flags as plain strings. Use `strings app.wasm | grep -E 'api/v|https?://'` to extract them.
11. **Auth token storage key varies** — Check multiple localStorage keys: `"token"`, `"@secure.s.token"`, and any key containing "token". The app may use a custom storage wrapper (e.g., `f.Z.getItem("token")` in code). Always add a debug step that enumerates localStorage keys before fetching.
12. **Output file accumulation across runs** — When running batch registration scripts that append to a shared output file (e.g., `accounts.txt`), old entries accumulate across runs. Always `rm -f accounts.txt` (or `Path('accounts.txt').unlink(missing_ok=True)`) before starting a fresh batch so the final file only contains the current session's accounts.
13. **401 Unauthorized debugging** — First script should be a DEBUG script that: (a) enumerates all localStorage keys with "token", (b) tries each as authorization header, (c) tries without auth header but with `credentials:"include"` (cookie-based). Get the result before building the full fetch script.
14. **Next.js chunks are NOT in HAR** — `_next/static/chunks/*.js` are loaded via `<script defer>` tags, not fetch. HAR capture misses them. Always `curl` the HTML page directly and extract chunk IDs from `<script src>` tags.
15. **Turbopack vs Webpack chunk naming** — Next.js 13+ may use Turbopack (turbopack-*.js files). These are different from webpack chunks and may contain the actual API logic. Download both.
16. **Multi-brand platform API domain pattern** — When JS contains `{host:"web.X.com", suffix:"X.com"}`, the API is typically `user.X.com`, `property.X.com`, `vg.X.com` (subdomain-per-service). Test all permutations.
18. **Referral system exploitation** — Public endpoints like `/api/invite/homepage/info?user_id=` and `/api/invite/rank` often leak user stats without auth. Use these to enumerate targets and measure referral farming potential before attempting auth bypass.
19. **Vite SPA bundle analysis** — Vite-bundled apps use `assets/index-{hash}_{TIMESTAMP}.js` naming (vs webpack's `main.[hash].js`). Find the main bundle from `<script src>` tags. All API endpoints, Zod schemas, and auth logic live in this single file. Use `grep -oP '"api/[^"]*"' bundle.js` for endpoints, `grep -oP 'Schema = object\('` for auth schemas. Lazy-loaded route chunks are separate files but contain only UI, not core logic.
20. **Python requests SSL EOF on VPS** — Some VPS (esp. behind Cloudflare) get `SSL: UNEXPECTED_EOF_WHILE_READING` with Python `requests` even with `verify=False`. Workaround: use `curl` subprocess (`subprocess.run(['curl', '-sk', ...])`) for all HTTP calls. This is a TLS fingerprinting issue, not a cert issue. **Kanghermes proxy specific:** The proxy causes SSL EOF on Google App Engine — use proxy ONLY for the geographic check endpoint, then make remaining calls without proxy to avoid the SSL error.
18. **APK download for hybrid apps** — When web recon shows JSBridge auth flow (native app creates users), download the APK to find the actual registration API. Use `d.apkpure.net/b/APK/{package}?version=latest` for direct download. Find package name from `market://details?id=` in AppsFlyer/OneLink redirects.
19. **Split APK (AAB) handling** — Modern APKs from APKPure may be split bundles. The outer ZIP contains `com.app.name.apk` (main), `config.*.apk` (splits). Extract the main APK first, then unzip DEX files from it: `unzip -o main.apk classes*.dex`.
20. **Express + Vite SPA full recon** — When target is an Express/Node.js backend serving a Vite-bundled React SPA: (a) all routes return the same HTML (SPA catch-all), (b) lazy-loaded chunks named `{Component}-{hash}.js` contain page-specific logic, (c) admin routes may use obfuscated paths (e.g., `/admintnq/*` instead of `/admin`), (d) download ALL chunks and grep for `/api/*` endpoints, (e) localStorage key names are minified — find via `localStorage.getItem("...")` patterns. See `references/express-vite-spa-recon.md` for full workflow.
21. **React Native APK bundle extraction** — When a mobile app is React Native, the JS bundle is at `assets/index.android.bundle`. Extract with: `unzip -o APK.apk "assets/*.bundle"`. Then search for API endpoints: `strings bundle | grep -oP '/v1/[a-z/-]+'`. For minified bundles, search for concatenated endpoint strings (they appear as long chains like `/v1/consumer/auth/email-otp/v1/consumer/auth/verify-otp`). Use `strings bundle | tr ',' '\n' | grep '/v1/'` to split. Key files to look for in web companion apps: look for `assets/index-{hash}.js` (Vite SPA) with files like `client-*.js` (API client), `*-dkg-client*.js` (wallet crypto), `*-auth-client*.js` (auth logic).
22. **MPC wallet circular dependency detection** — Non-custodial MPC wallets (WhatPay, Fireblocks) have a registration pattern where `otp-login` returns 404 "account doesn't exist, create wallet first" but wallet DKG endpoints return 401 "login expired" with the tempToken. This means: wallet creation = account creation, but DKG requires JWT auth that only exists after account creation. The DKLS23/FROST/MuSig protocols require specialized multi-round crypto. Detection: error 40401 on login + 40102 on DKG with tempToken. See `references/whatpay-registration.md` for WhatPay case study.
23. **Client-trust exploit in gamified platforms** — Token games (clicker, harvest, earn-to-play) often have `/api/earn` endpoints that accept `amount` and `clicks` from the client without server-side validation. Always check if earn/reward endpoints trust client-supplied values. Related endpoints: `/golden-chest/claim`, `/companions/claim`, `/welcome-reward/seen`.
22. **curl_cffi + Django REST framework returns HTML** — When using `curl_cffi` with `impersonate="chrome"`, Django REST framework returns HTML (browsable API renderer) instead of JSON. The impersonated Chrome Accept header triggers Django's HTML renderer. **Fix:** Always set `Accept: application/json` explicitly in headers when using curl_cffi with Django backends. Standard `requests` library works fine because its default Accept doesn't match Django's HTML renderer.

**User preference for curl-cffi** — When the user says "lanjut coba pake curl cffi", they expect you to use `curl_cffi` library (`from curl_cffi import requests as curl_requests`) instead of standard `requests` or `httpx`. This bypasses Cloudflare anti-bot detection and supports TLS fingerprint impersonation.

**GrabPoints API Patterns Discovered 2026-07-20:**

### Region/IP Specific Flow Pattern
- Different IPs (especially different countries) get different survey content and API endpoints
- Always test with **region-specific proxy** (e.g., Indonesian proxy for GrabPoints)
- Response patterns: `curl_cffi` with proxy: `http://Kanghermes-zone-custom-region-ID:Hermes123@<host>`

### Custom Auth Headers (Non-Standard Bearer Pattern)
```python
headers = {
    'x-gp-access-token': 'access_token_from_login',           # NOT Authorization: Bearer
    'x-device-application': 'Grabpoints',                      # Device info headers
    'x-device-language': 'en',
    'x-device-os-id': 'static_device_id_from_har',            # Static from HAR analysis
    'x-device-time-zone': 'Asia/Bangkok',                      # Region-specific
    'Content-Type': 'application/vnd-v4.0+json',               # API versioning in Content-Type
    'Origin': 'https://grabpoints.com',
    'Referer': 'https://grabpoints.com/'
}
```

### Registration Flow Patterns
```python
from curl_cffi import requests as curl_requests

session = curl_requests.Session(impersonate="chrome110")
session.proxies = {'http': proxy, 'https': proxy}  # Region-specific proxy

# 1. Get homepage cookies first (critical)
session.get("https://grabpoints.com/")

# 2. Registration payload
payload = {
    "email": "<email>",        # Yahoo/Hotmail/Outlook work best
    "password": "Password123",
    "passwordVerification": "Password123",
    "referrer": None                     # Optional referral
}
resp = session.post("https://api.grabpoints.com/signup", json=payload)
```

### Domain Selection Strategy
- ✅ `yahoo.com` - Most reliable (gmail.com often returns "email already exists" even for random addresses)
- ✅ `outlook.com` - Works well  
- ✅ `hotmail.com` - Acceptable
- ❌ Temporary/disposable domains - Usually blocked
- ❌ `gmail.com` - Often rate limited or returns false positives

### Points System Analysis
1. **Registration bonus**: 750 points (not from surveys)
2. **Withdrawal minimum**: Check `rewardPriceOptions` in API response, not top-level `points` field
3. **WD calculation**: 
```python
# Analyze rewardPriceOptions for actual points requirements
for reward in rewards:
    for opt in reward.get('rewardPriceOptions', []):
        points = opt.get('points')
        if points and points > 0:
            min_points = min(min_points, points)
```

### Survey Completion vs WD Readiness
- **Survey endpoints**: PUT endpoints may return 404 "Survey question not found" - need browser automation
- **WD target calculation**: Always provide "kelarin survey sampe saldonya sampe wd" plan:
  1. Current points check
  2. Minimum WD points calculation
  3. Points needed calculation
  4. Surveys needed estimate (e.g., 49 surveys @ 50 points each)
  5. Time estimate (e.g., 4 hours @ 5min/survey)

### Complete Automation Package Creation
When user asks for "auto regis + complete survey":
1. **Create working package** with all components
2. **Deliver as downloadable files** not just inline code
3. **Include**:
   - Main automation script
   - Config file with auth tokens
   - Working accounts list
   - WD completion plan
   - README with complete documentation
21. **HAR analysis for Turnstile-protected APIs** — When reverse-engineering APIs protected by Cloudflare Turnstile: (a) check if `x-turnstile-token` header is the ONLY auth (no Authorization/cookies), (b) check body format — `content-length: 0` means truly empty body (not `{}`), (c) extract token length and format for solver comparison, (d) note `origin` and `referer` headers as they may be validated server-side.
22. **tRPC framework detection** — When JS bundle contains `trpc`, `ge.XXX.query`, `ge.XXX.mutate` patterns: (a) input format is ALWAYS `{"json": {...}}` wrapper, (b) queries = GET with `?input=url_encoded_json`, mutations = POST with body, (c) find `tenantId` header requirement, (d) `auth.token` endpoint generates session data (x-token-data, x-auth-tag, x-tag headers), (e) session data in response BODY vs `x-token-data` response HEADER may have DIFFERENT `tokenData` values — frontend uses body value, (f) enumerate all endpoints from `ge.XXX.query|mutate` patterns in bundle.

### 0m. GrabPoints API Reverse Engineering Pattern (2026-07-20)

**User preference**: When user says "lanjut coba pake curl cffi" → Always use `curl_cffi` for modern web API reverse engineering instead of standard `requests` or `httpx`. This bypasses anti-bot detection.

**GrabPoints API patterns discovered:**
1. **Region/IP affects flow** → Different countries get different survey content and API endpoints. Use region-specific proxies for accurate HAR analysis.
2. **Header-based auth** → Uses `x-gp-access-token` instead of standard `Authorization: Bearer`
3. **Content-Type versioning** → Requires `application/vnd-v4.0+json` not standard `application/json`
4. **Device headers** → Critical headers from HAR analysis:
   ```python
   headers = {
       'x-gp-access-token': 'access_token_from_login',
       'x-device-application': 'Grabpoints',
       'x-device-language': 'en',
       'x-device-os-id': 'static_device_id_from_har',
       'x-device-time-zone': 'Asia/Bangkok',
       'Content-Type': 'application/vnd-v4.0+json',
       'Origin': 'https://grabpoints.com',
       'Referer': 'https://grabpoints.com/'
   }
   ```

**Complete registration/login flow:**
```python
from curl_cffi import requests as curl_requests

session = curl_requests.Session(impersonate="chrome110")
session.proxies = {'http': 'proxy', 'https': 'proxy'}  # Region-specific proxy
session.headers.update(headers)

# 1. Get homepage cookies first
session.get("https://grabpoints.com/")

# 2. Registration
payload = {
    "email": "<email>",  # Yahoo/Hotmail/Outlook work best
    "password": "Password123",
    "passwordVerification": "Password123",
    "referrer": None
}
resp = session.post("https://api.grabpoints.com/signup", json=payload)

# 3. Login (extract accessToken from principal)
login_resp = session.post("https://api.grabpoints.com/login", json={
    "userName": email,
    "password": password
})
access_token = login_resp.json()['principal']['accessToken']
session.headers['x-gp-access-token'] = access_token
```

**Domain selection strategy:**
- ✅ `yahoo.com` - Most reliable (gmail.com often returns "email already exists" even for random addresses)
- ✅ `outlook.com` - Works well
- ✅ `hotmail.com` - Acceptable
- ❌ Temporary/disposable domains - Usually blocked

**Points system:**
- Registration bonus: **750 points** (not from survey)
- Survey completion flow needs browser automation (web UI at `/offers/complete_surveys`)
- PUT endpoints for survey questions return 404 "Survey question not found" - need different approach

**HAR analysis shortcuts:**
```python
# Find auth headers in HAR
for h in entry['request']['headers']:
    if any(keyword in h['name'].lower() for keyword in ['token', 'auth', 'x-', 'device']):
        print(f"{h['name']}: {h['value'][:50]}...")

# Extract device-specific headers
device_headers = ['x-device-application', 'x-device-language', 'x-device-os-id', 'x-device-time-zone']
```

**Indonesian proxy pattern:**
```python
# User provides proxy format: 
proxy = "http://Kanghermes-zone-custom-region-ID:Hermes123@<host>"
# Always use for region-specific flow testing
```

**Critical insight**: Always check HAR for **non-standard auth headers** - many modern APIs don't use `Authorization: Bearer`.
23. **Rotating proxy breaks session-bound auth** — When using residential/rotating proxies, each request may exit from a different IP. If the server binds sessions to IP (common in tRPC/Cloudflare setups), auth fails silently. Fix: use `sessid-` prefix in proxy username (e.g., `user-zone-sessid-abc123:pass@proxy:port`). Verify by calling `api.ipify.org` 3x — all should return same IP. Test: `http://user-sessid-test:pass@proxy:port` → 3 identical IPs confirms sticky session.
24. **Rate limit is IP-based, not path-based** — Express `express-rate-limit` middleware tracks source IP, NOT request path. Path traversal (`/api/admin/users/../../auth/login`) and query param variation (`/api/auth/login?_v=123`) do NOT bypass rate limits. Only proxy rotation (different exit IPs) or cron-based slow brute force works. See `references/admin-panel-takeover.md`.
25. **Admin username leak via browser autofill** — Navigating to an admin login page in a browser (Browserbase, Playwright) that previously authenticated may autofill the username field from the password manager. Check snapshot output for pre-filled text. Zero auth required.
26. **Health endpoint info leak** — Express/Node backends often expose `/api/health` returning storage type (`local-sqlite`), build version/date, and uptime. Critical for: identifying DB type (SQLite = single-file, potentially downloadable), build recency, and informing SQL injection strategy.

### 0k. Gamified Web3 Quest Platform Recon (Kepithor model)

Platforms combining game quests + crypto sponsorship + NFT-like assets share common patterns:

**Stack detection:**
```bash
# PHP backend (NOT Node.js/SPA) — look for .php extensions
curl -sL "https://target.com/" | grep -oP '/\w+\.php' | sort -u
# Signature: `/web_api/*.php`, `/api/games/*.php`
```

**Auth flow:**
1. Standard email/password login → returns `api_key` in JSON body
2. `api_key` may contain special characters (`£`, `€`, `¥`) — see encoding trap below
3. Session cookie set by PHP
4. Some endpoints need cookie-only, others need cookie + `api_key` in body
5. Hybrid auth = session transfer to Python often fails (client-fingerprinted)

**KYC investigation:**
```bash
# Check KYC status in login response
curl -s -X POST "https://target.com/web_api/login.php" \
  -H "Content-Type: application/json" \
  -d '{"email":"<email>","password":"pass","api_key":"placeholder"}' \
  | python3 -c "import sys,json; d=json.load(sys.stdin); print('KYC:',d.get('kyc_status','none')); print('KYC URL:',d.get('kyc_url','none'))"
```
- If `kyc_url` points to external provider (didit.me, sumsub.com, onfido.com) → zero on-platform bypass surface
- If KYC is internal → test for direct status update (`/api/kyc/approve`, `/api/admin/kyc/verify`)

**Wallet locking pattern:**
Many platforms lock the wallet address permanently after first submission (even if empty). Test:
```bash
# 1. Try link wallet
curl -s -X POST "https://target.com/web_api/link_wallet.php" \
  -H "Content-Type: application/json" \
  -H "Cookie: session=..." \
  -d '{"api_key":"...","wallet":"0xValidAddress"}'
# Response: "wallet already exists" + empty wallet = locked state, no update path
```
- Empty wallet in DB = cannot update without admin/KYC bypass
- If wallet = empty string AND "already exists" → backend accepted empty string as valid

**Web3 surface enumeration:**
Common paths to probe (logged-in):
```
/withdraw    → MetaMask/WalletConnect gate
/deposit     → Contract address exposure
/dragons     → NFT info, $X mint fee
/logs        → Transaction history (may need KYC)
/pools       → Staking/liquidity info
/content     → CMS content (unprotected?)
```
- Contract address leak = on-chain analysis possible (token transfers, holder distribution)
- `/withdraw` without wallet linked = may still leak token contract address

### 0l. Special Character Encoding Trap (JS ↔ Python api_key transfer)

When an API key or token contains non-ASCII characters (e.g., `£` U+00A3, `€` U+20AC), JSON round-trip between JavaScript and Python silently corrupts them:

**The problem:**
```javascript
// Browser JS returns:
{"api_key":"iukofkIJIgeghh££3kofgrgergergel5ger44ggee"}

// Python json.dumps() may produce:
"iukofkIJIgeghh3kofgrgergergel5ger44ggee"  // £ silently removed!
```

**Why it happens:**
- Python `json.dumps()` default encoding handles some extended-ASCII differently than JavaScript `JSON.stringify()`
- `requests.json()` → `json.loads()` pipeline may drop non-UTF8 characters
- The `£` character, while valid in UTF-8, is often mangled by intermediate encodings (latin-1, cp1252)
- Result: `json.dumps(data)` in Python produces a DIFFERENT string than the original

**Detection:**
```python
import requests, json, re

# Method 1: Compare lengths
resp = requests.post(url, json=payload)
data = resp.json()
raw_body = resp.text

api_key_from_json = data.get('api_key', '')
api_key_from_regex = re.search(r'"api_key":"([^"]+)"', raw_body)
if api_key_from_regex:
    api_key_raw = api_key_from_regex.group(1)
    if len(api_key_from_json) != len(api_key_raw):
        print(f"ENCODING CORRUPTION: json={len(api_key_from_json)} raw={len(api_key_raw)}")
        api_key = api_key_raw  # Use raw, not JSON-parsed
```

**Prevention:**
- Always extract sensitive string values via regex from the RAW HTTP body, not from parsed JSON
- When the value goes from browser JS → Python, transfer the RAW string, not round-tripped through JSON
- For `requests`: `resp.text` + regex > `resp.json()` for tokens/keys with non-ASCII chars
- When writing tokens to files: use UTF-8 encoding explicitly: `open('tokens.txt','w',encoding='utf-8')`

- `references/kepithor-recon.md` for full case study on encoding trap, wallet lock pattern, and gamified Web3 recon workflow.
- `references/grabpoints-api-reverse.md` for GrabPoints API reverse engineering case study: region-specific flows, custom auth headers, `curl_cffi` preference, and registration/login patterns.

## Indonesian Government Site Patterns

- **API domain**: Often `api.[domain]` separate from frontend `[domain]`
- **Gateway**: Kong API gateway (check `x-kong-request-id`)
- **App version**: `x-app-version` header (e.g., `2.8.0`, `13.1.1`)
- **Encryption**: Laravel AES-256-CBC with HMAC verification
- **Auth**: OTP-based matching, no standard Bearer tokens
- **Data format**: `entity` field in POST body = encrypted form data
- **IP blocking**: Most .go.id sites block non-Indonesian IPs

## Scripts
- `scripts/analyze_har.py` — Automated HAR analysis: lists endpoints, detects encryption formats, saves JS bundles, identifies auth patterns. Run: `python3 scripts/analyze_har.py file.har`
- `scripts/analyze_har_grabpoints.py` — Specialized HAR analysis for GrabPoints-style APIs
- `scripts/analyze_react_web3_bundle.py` — Automated single-bundle Web3 dApp recon: extracts API base URL, endpoints, contract addresses, auth flow, and WAF status from create-react-app monolithic JS bundles. Run: `python3 scripts/analyze_react_web3_bundle.py --url https://target.com`

### 0f. Nuxt.js 3 SPA Recon (Vue.js + Phaser Game Engine)

Nuxt.js 3 SPAs compile to a `_nuxt/` directory with multiple JS chunks. Each page/component is a separate file. Key patterns:

**Stack detection:**
```bash
# Check HTML for Nuxt.js markers
curl -sL "https://target.com/page" | grep -oP '__NUXT__|__nuxt|nuxt-app|_nuxt/'
# Nuxt.js 3 uses `_nuxt/` directory and `__NUXT_DATA__` JSON script tag
```

**Find all JS chunks:**
```bash
# From HTML page source
curl -sL "https://target.com/page" | grep -oP '/_nuxt/[a-zA-Z0-9._-]+\.js' | sort -u
# All chunks are loaded as modulepreload or module scripts
```

**Identify page-level chunks:**
Nuxt 3 auto-generates components per route:
- `Cu5SmRpu.js` — page component (e.g., `/try` API tester page)
- `CDc83dwK.js` — Pinia stores (auth, game, config stores)
- `BftwGfSL.js` — lazily-loaded game engine (Phaser scene)
- `WnsrjmK-.js` — main vendor bundle (Phaser, Nuxt runtime, etc.)
- `BlwSmPrT.js` — layout component
- `CgFIOLjA.js` — NuxtLink/router component

**Extract API endpoints from page chunks:**
```javascript
// Page chunks contain direct API endpoint strings
// Look for: POST /api/kick-n-win/auth/request-otp
// Pattern: method \"POST /api/...\" in string literals
grep -oP 'method:\s*"[A-Z]+\s+/api/[^"]+"' *.js
```

**Extract Pinia store API calls:**
Pinia stores (Nuxt state management) contain the actual API client methods:
```javascript
// authStore: s.auth.send(e), s.auth.verify(e), s.auth.user(), s.auth.captchaVerify(e)
// gameStore: s.game.kickAttempt(o), s.game.claim(o), s.game.periodCheck(), s.game.attemptCheck(o)
// configStore: s.config.config()
```
The `$api` plugin methods map to endpoints. Extract the mapping from the store file.

**Find the `/try` API tester page:**
Nuxt 3 dev-mode often leaves a `/try` route that shows all API endpoints with input fields:
```bash
curl -sL "https://target.com/try" | grep -oP 'POST /api/[^"<]+'
```
This page reveals: endpoint methods, required parameters, description text, and auth status.

**Phaser game engine chunk analysis:**
When the game uses Phaser, the game logic is in a separate lazy-loaded chunk:
```bash
# Find the game chunk import in the main bundle
grep -oP 'import\("[^"]*\.js"\)' main.js
```
Game chunks contain:
- API call patterns: `this.gameStore.claim()`, `this.gameStore.kickAttempt()`
- Scene names: `super("game")`, `super("mainmenu")`, `super("formotp")`
- Pre-determined result logic: `this.isWillBeGoal = this.gameData.data.goal_status[this.points.shootingAttemps]`
- OTP timer bypass: `this.resendTimeValue = 60` (client-side only)
- Prize code extraction: `this.gameData.data.prize_code`

**Key patterns to search for in game chunks:**
```bash
# API endpoints used by game
grep -oP '(gameStore|authStore|configStore)\.\w+' game_chunk.js

# Scene names
grep -oP 'super\("\w+"\)' game_chunk.js

# Prize/claim data
grep -oP 'prize_code|goal_status|shoot_attempts|is_general_code' game_chunk.js

# Auth flow
grep -oP 'authStore\.(send|verify|captchaVerify|user)' game_chunk.js
```

**Nuxt config extraction:**
```bash
# From __NUXT__.config in HTML
curl -sL "https://target.com/page" | grep -oP '__NUXT__\.config\s*=\s*\{[^}]*\}'
# Reveals: apiUrl, recaptchaSiteKey, buildId, app.baseURL
```

**Cookie-based auth in Nuxt:**
Nuxt apps often use cookie-based auth (not localStorage):
```javascript
// Pattern: useCookie("auth_token", {maxAge: ..., sameSite: "lax", secure: true})
// The auth token is stored in browser cookies, not localStorage
// To test API: curl -H 'Cookie: auth_token=...'
```

**Pitfalls:**
1. **Nuxt 3 chunks are NOT in HTML** — They're loaded dynamically via module script tags. Must `curl` the HTML and extract from `<script type="module">` src attributes.
2. **Phaser game logic is in separate lazy chunk** — The main vendor bundle (1MB+) is mostly Phaser engine. Game-specific logic is in a small (~50KB) lazy-loaded chunk.
3. **`$api` plugin methods are abstracted** — The actual API URL construction is in the Nuxt plugin file, not in the stores. Look for `$fetch.create({ baseURL: ... })` or `Ne.create()` (Axios) patterns.
4. **`/try` page may be accessible in production** — It's a development/debug artifact that lists all API endpoints with descriptions and test buttons.
5. **Client-side game results are pre-determined** — In gamified apps, the server returns the result array (`goal_status`) before the game starts. The game is purely cosmetic.
6. **OTP resend timer is client-side only** — `this.resendTimeValue = 60` in the game scene means the 60s wait is enforced client-side only. Direct API calls bypass it.
7. **Nuxt dynamic route slug != backend slug** — The Nuxt route `/KicknWin/{slug}` captures the FULL path (e.g., `POP1/artdf7i`), but the actual valid backend slug may be only a segment (e.g., `artdf7i`). Always test all path segments individually as slug values.
8. **`game_mode` values are minified-specific strings** — The game mode for claiming is `"kick_and_win"`, not `"kick"` or `"win"`. Extract exact values from the JS bundle rather than guessing. Search for `game_mode` in the plugin/store files.
9. **Claim endpoint validates body before auth** — Returns 422 (validation error) before 401 (unauthorized). Use this to distinguish: 422 = category/game_mode wrong, 401 = needs auth token. Only 401 confirms the endpoint is valid and ready to use.
10. **Server-side duplicate claim tracking** — If OTP request returns `"Kamu sudah mendapatkan hadiah"`, the phone number has already claimed under that category slug. Each phone = 1 claim per campaign category.

11. **OTP rate limiting is 60-minute cooldown** — Excessive OTP requests trigger `"Terlalu banyak permintaan OTP. Silakan coba lagi dalam 60 menit."` (422). The limit is per phone number, not per IP. Once hit, the entire phone number is locked for 60 minutes regardless of the client IP.

12. **OTP verify response uses `expires_in` not `expires_at`** — The actual response field is `expires_in: 5184000` (60 days), not `expires_at`. The `expires_at` field is only present in the OTP send response, not the verify response. The code handles both: `A(e)` function checks `expires_at` first (as epoch), falls back to `expires_in`, then to the hardcoded 7-day default.

13. **OTP session is single-use AND killed after 1 wrong attempt** — After successful verify, the same OTP/code + reference_id combination cannot be reused. Returns `"Sesi OTP kamu tidak ditemukan atau sudah kadaluarsa."` even if the reference_id is still within its expiry window. **Critically, even 1 wrong OTP code attempt kills the session immediately** — the FIRST wrong code returns `"OTP yang kamu masukkan salah."` but the SECOND attempt (even with the correct code) returns `"Sesi OTP tidak ditemukan"`. This makes bruteforce impossible: you get exactly 1 attempt per OTP send. Always generate a fresh OTP for each verify attempt.

14. **Claim endpoint validates body before auth (422 vs 401 distinction)** — The `POST /api/campaign/claim-prize` endpoint validates in this order: (1) body format (422 if missing `game_mode`/`category_slug`), (2) category existence (422 if not found), (3) auth (401 if no token). Use this to distinguish: 422 = category/game_mode wrong, 401 = needs auth token. Only 401 confirms the endpoint is valid and ready to use. Testing with a valid category slug but no auth will return 401, confirming the endpoint works.

15. **JWT token truncation in terminal output** — When capturing auth tokens from API responses via curl, JWT tokens are 500-2000+ characters and get truncated in terminal display (shown as `eyJ0eX...jK-Q`). Always save the raw response to a file (`-o /tmp/out.json`) and parse with Python, or use the token immediately in the same command. The token is never actually shortened by the server — it's only a display artifact.

16. **Server-side duplicate claim blocks OTP send** — When a phone number has already claimed a voucher under a campaign category, the OTP SEND endpoint itself returns "Kamu sudah mendapatkan hadiah Voucher dari Treasury: Kick & Win." for that slug. You can't even initiate the OTP flow for a number that's already claimed. This is a stronger gate than just blocking the claim endpoint — it prevents all auth attempts for that phone+category combination.

### 0h. Wasm Binary Analysis (Kotlin/Wasm, Blazor, etc.)

Modern web apps increasingly use WebAssembly (Wasm) for their core application logic. Kotlin Multiplatform apps compile to `.wasm` binaries with a JavaScript glue layer (`composeApp.js`). The API endpoints, base URLs, and feature flags are embedded in the Wasm binary, NOT in the JavaScript.

**Detection:**
```bash
# Check HTML for Wasm file references
curl -sL "https://target.com" | grep -oP '"[a-f0-9]+\.wasm"'
# Or check composeApp.js for wasm module references
grep -oP 'exports\.r\+p\+"[a-f0-9]+\.wasm"' composeApp.js
```

**Extract API endpoints from Wasm binary:**
```bash
# Download the Wasm file
curl -sL "https://target.com/[hash].wasm" -o app.wasm

# Extract all strings (API endpoints, URLs, feature flags)
strings app.wasm | grep -E 'api/v|/api/' | sort -u

# Find base URLs
strings app.wasm | grep -E 'https?://[a-z]' | sort -u

# Extract feature flags and config values
strings app.wasm | grep -E 'ft_|panelKey|featureKey' | sort -u

# Find Kotlin class names (reveals app architecture)
strings app.wasm | grep -E 'com\.\w+\.app\.features\.' | sort -u | head -30
```

**What to look for:**
- **API base URL**: `https://affirm-app.appspot.com/` (full URL with protocol)
- **All API endpoints**: `api/v2/user/balance`, `api/v3/user/projects`, etc.
- **Feature flags**: `ft_survey_v3`, `ft_onboarding_v2`, `panelKey`, etc.
- **Kotlin class names**: Reveal app architecture — `com.attapoll.app.features.onboard.initial_survey`, `com.attapoll.app.features.home.projects`
- **URLs**: Staging URLs, payment URLs, terms URLs, referral URLs
- **Version strings**: `6.4.5` (the app version)
- **Error messages**: `"No balance found"`, `"Please update the app to the latest version"`
- **Survey provider URLs**: `http://surveys.attapoll.com/profilingterminate.html`, `nosurveys.html`
- **Analytics endpoints**: `https://stats.earn.attapoll.app/web/v<version>/<apiKey>/loader_v<loaderVersion>.js`

**Pitfalls:**
1. Wasm binaries are large (10-15MB) — `strings` is fast but binary search may be slow
2. API URLs are full strings (`https://affirm-app.appspot.com/`) — NOT split/encoded
3. Some endpoints may be constructed dynamically in Kotlin (concatenation) — these won't appear as plain strings
4. The Wasm binary may contain staging URLs alongside production URLs — test both
5. `strings` output is noisy — filter aggressively with `grep -E`
6. Wasm is a binary format — you CANNOT decompile it to get the full source; `strings` is the only feasible extraction method
7. Kotlin class names use `$` for lambda/inner class names (e.g., `ProjectsViewModel$onCashoutClick$lambda`)
8. Some apps have multiple Wasm files for different features (main app + game engine)

### 0i. Telegram Mini App Authentication Recon (React SPA + Telegram Bot Token)

When target is a Telegram Mini App (React SPA hosted at TLD with Telegram WebApp integration):

**Detection pattern:**
```bash
# Check for Telegram Mini App markers
curl -sL "https://target.com" | grep -oP 'tgWebAppData|tgWebAppInitData|Telegram\.WebApp'
# Look for Vite env variables with Telegram-related keys
grep -oP 'VITE_[A-Z_]+:\"[^\"]+\"' bundle.js | grep -i telegram
```

**Common env variables in Telegram Mini Apps:**
```javascript
VITE_PUBLIC_API_URL: "https://target.com"
VITE_TOKEN_SECRET: "hex_hash_for_jwt_signing"
VITE_BOT_NAME: "BotName_bot"  // Telegram bot username
VITE_SUPPORT_LINK: "SupportBot_bot"
VITE_TELEGRAM_BOT_TOKEN: "bot_token"  // Sometimes exposed!
```

**API endpoint pattern:**
- `/api/v1/auth/telegram` - Main auth endpoint expecting `init_data` parameter
- Expects: `{"init_data": "tgWebAppData_string_with_valid_signature"}`
- Error responses: `"sign is invalid"` (format correct, signature wrong), `"sign is missing"` (format wrong)

**tgWebAppData structure:**
```
query_id=AAHdF6IQAAAAAN0XohCplDTS&user={"id":8948274574,"first_name":"Deasy","last_name":"Ariasandi","username":"deasyariasandi","language_code":"en","allows_write_to_pm":true}&auth_date=1784542260&hash=valid_signature
```

**Signature generation requires Telegram bot token:**
```python
import hmac, hashlib, json, time

bot_token = "1234567890:***"  # Bot token format: user_id:35_char_random_string
user_data = {"id": 8948274574, "first_name": "Deasy", "last_name": "Ariasandi", 
             "username": "deasyariasandi", "language_code": "en", "allows_write_to_pm": True}

# Data check string format (newline-separated)
data_check_string = f"auth_date={current_timestamp}\nquery_id={query_id}\nuser={json.dumps(user_data, separators=(',', ':'))}"

# Generate HMAC-SHA256 signature
signature = hmac.new(
    bot_token.encode(),
    data_check_string.encode(),
    hashlib.sha256
).hexdigest()
```

**Finding bot token strategies:**
1. **Source code analysis**: Search JS bundles for `VITE_TELEGRAM_BOT_TOKEN` or similar patterns
2. **GitHub/GitLab reconnaissance**: Search for exposed bot tokens in repositories
3. **.env file exposure**: Check for misconfigured `.env` files at `/.env`, `/config.js`, etc.
4. **Bot username inference**: From `VITE_BOT_NAME` extract bot username, try common token patterns

**CloudFlare bypass patterns for Telegram Mini Apps:**
- Subdomains (`admin.*`, `dashboard.*`, `control.*`) may return **525 SSL Handshake Failed** (CloudFlare error)
- Try bypass with headers: `X-Forwarded-For: <host>`, `X-Real-IP: <host>`
- Direct IP access may work if CloudFlare origin IP discovered

**React SPA false positive recognition:**
When ALL endpoints return same HTML (React SPA routing):
```python
# Test if endpoint is real API or React routing
resp = requests.get(f"{base_url}/some/endpoint")
if resp.status_code == 200 and len(resp.text) == constant_size:  # e.g., 6454 bytes
    # Likely React SPA routing - all paths return same HTML
    # Check for React markers
    if '<!doctype html>' in resp.text.lower() or '<div id="root">' in resp.text:
        print("React SPA routing detected - endpoint is fake")
```

**JWT token generation with discovered secrets:**
```python
import jwt, time

# Token secret from VITE_TOKEN_SECRET
secret_key = "575b740b1625206a682bc3d5ae1cc61b7ff66c82cef3fb8f3df9d05d9ffd2dab"

payload = {
    "sub": str(user_id),
    "userId": user_id,
    "username": username,
    "iat": int(time.time()),
    "exp": int(time.time()) + 3600 * 24 * 7,
    "roles": ["user", "admin"],  # Try admin role
    "isAdmin": True
}

token = jwt.encode(payload, secret_key, algorithm="HS256")
```

**Pitfalls:**
1. **Missing bot token** - Cannot generate valid `tgWebAppData` signature without Telegram bot token
2. **React SPA routing** - All paths return same HTML, making endpoint discovery challenging
3. **CloudFlare protection** - 525 SSL errors on subdomains, IP-based restrictions
4. **JWT tokens may not work** - Even with correct secret, may need valid session from Telegram auth
5. **Telegram Mini Apps use WebApp initData** - Not standard JWT/Bearer auth

### 0j. False Positive Recognition Pattern (React SPA Catch-All Routing)

When investigating a React SPA, many "endpoints" are actually just the React app's catch-all routing. Pattern to distinguish:

**Detection method:**
```python
def is_react_spa_endpoint(url, constant_size=6454):
    """
    Returns True if endpoint is React SPA routing (same HTML for all paths).
    constant_size: Size in bytes of the React bundle HTML response.
    """
    try:
        resp = requests.get(url, timeout=3, verify=False)
        if resp.status_code == 200:
            # Check for React markers
            html = resp.text.lower()
            is_react = any(marker in html for marker in [
                '<!doctype html>',
                '<div id="root">',
                'react-root',
                'react-app',
                'single-page application'
            ])
            
            # Check if size matches other "endpoints"
            if is_react and abs(len(resp.text) - constant_size) < 100:
                return True
    except:
        pass
    return False
```

**Common false positive patterns in React SPAs:**
1. **Same HTML size**: All paths return same ~6454 byte HTML (exact React bundle)
2. **Same headers**: No variation in response headers
3. **No JSON responses**: Everything returns HTML, not JSON
4. **WebSocket endpoints return HTML**: `/ws`, `/socket.io`, `/wss` all return React HTML
5. **Upload endpoints return HTML**: `/upload`, `/admin/upload` return HTML, not 405

**Finding real API endpoints in React SPA:**
1. **Check JavaScript bundles**: Extract API endpoints from `assets/index-*.js` or `main.*.js`
2. **Network interception**: Use browser DevTools Network tab to capture real API calls
3. **Environment variables**: Extract `VITE_*` variables from JS bundles
4. **Source maps**: Download source maps for original TypeScript/JavaScript source

### 0k. Vite Env Variable Extraction Pattern

Modern React/Vue SPAs built with Vite expose environment variables in production bundles:

**Extraction method:**
```python
import re, base64

def extract_vite_envs(js_content):
    """Extract VITE_* environment variables from Vite bundle"""
    envs = {}
    
    # Pattern 1: Direct assignment in JS
    patterns = [
        r'VITE_([A-Z_]+):\"([^\"]+)\"',  # VITE_KEY:"value"
        r'VITE_([A-Z_]+):\'([^\']+)\'',  # VITE_KEY:'value'
        r'window\.__VITE_ENVS\s*=\s*({[^}]+})',  # window.__VITE_ENVS = {...}
        r'__VITE_ENVS\s*:\s*({[^}]+})',  # __VITE_ENVS: {...}
    ]
    
    for pattern in patterns:
        matches = re.findall(pattern, js_content, re.DOTALL)
        for match in matches:
            if isinstance(match, tuple) and len(match) == 2:
                key, value = match
                envs[f"VITE_{key}"] = value
            elif isinstance(match, str):
                # Try to parse as JSON
                try:
                    import json
                    data = json.loads(match)
                    envs.update(data)
                except:
                    pass
    
    return envs
```

**Critical VITE variables for recon:**
- `VITE_PUBLIC_API_URL` - API base URL
- `VITE_TOKEN_SECRET` - JWT signing secret
- `VITE_BOT_NAME` - Telegram bot username
- `VITE_SUPPORT_LINK` - Support bot/contact
- `VITE_TELEGRAM_BOT_TOKEN` - Bot token (if exposed)
- `VITE_SUPABASE_URL` - Supabase backend URL
- `VITE_SUPABASE_ANON_KEY` - Supabase anonymous key

**Base64 decoding pattern:**
Some Vite envs are base64-encoded (especially token secrets):
```python
import base64

# Check if value looks like base64
def decode_if_base64(value):
    try:
        # Add padding if needed
        value = value.strip()
        if len(value) % 4 != 0:
            value += '=' * (4 - len(value) % 4)
        decoded = base64.b64decode(value)
        return decoded.hex()  # Return hex representation
    except:
        return value
```

### 0i. Wasm Binary Analysis (Kotlin Ktor HTTP Client)

When the Wasm app uses Kotlin's Ktor HTTP client, the API calls are made from the Wasm binary via JavaScript interop. The Ktor client sends headers that may differ from standard browser fetch:

**Ktor-specific considerations:**
- Ktor uses `org.w3c.xhr.XMLHttpRequest` for HTTP calls (not `fetch`)
- Headers are constructed programmatically in Kotlin — header names and values may be different from what you'd expect
- The `x-attapoll-*` headers (installkey, locale, platform, version) are set in Kotlin code, not in JS
- Header values like `x-attapoll-installkey` are generated as UUIDs via `str(uuid.uuid4())` in Python

**Debugging blocked endpoints (409 errors):**
When the server returns 409 "Please update the app to the latest version" for ALL version/header combinations:
1. The block is server-side (App Engine or application-level)
2. It's NOT a version check — versions 1.0.0 through 99.99.99 all return the same error
3. It's NOT a platform check — wasm, web, android, ios all return the same error
4. It's NOT a header check — Origin, Referer, User-Agent, X-Requested-With don't change behavior
5. The web/wasm platform may have been deprecated server-side
6. The endpoint may have been moved to a different URL or API version

### 0j. SMS Activation Service Integration (FastBit, 5sim, etc.)

When a target app requires phone number verification (OTP) and you don't have access to a real SIM, use SMS activation services to rent a virtual number for receiving SMS. See `references/fastbit-sms-activation.md` for full API reference (FastBit specific).

**Workflow:**
1. Check balance on the activation service
2. Find the cheapest available Indonesian number (operator, price, delivery rate)
3. Order a virtual number — get the phone number
4. Register that number on the target app's OTP endpoint
5. Poll the activation service for incoming SMS
6. Extract the OTP code from the SMS
7. Verify on the target and get the auth token

**Key limitation:** Delivery rates for general-purpose virtual numbers ("APLIKASI LAINNYA" category) are typically 20-24% for Indonesian operators. OTP from many services never arrives. Dedicated service entries (WhatsApp, Gojek, Shopee) have better rates but are app-specific.

**Pitfalls:**
- Numbers expire after ~20 minutes — OTP must arrive within that window
- The API returns masked numbers (e.g., `+628****7935`) — infer full number from `formatted_number`
- `references/kepithor-recon.md` for full case study on encoding trap, wallet lock pattern, and gamified Web3 recon workflow.
- `references/grabpoints-api-reverse.md` for GrabPoints API reverse engineering case study: region-specific flows, custom auth headers, `curl_cffi` preference, and registration/login patterns.

**25. Vite SPA + Wallet Auth Recon Pattern**
When target is a Vite-bundled SPA with wallet authentication (MetaMask, WalletConnect, SIWE): (a) single monolithic `index-{hash}.js` bundle contains all endpoints, auth, and chain config, (b) auth flow is challenge-response: GET challenge message → `personal_sign` → POST verify, (c) chain config (chainId, rpcUrl, explorer) is hardcoded in JS, (d) single-bundle recon is fast but auth may require real browser wallet for chain-specific signatures, (e) "Invalid signature format" (401) often means chain-specific validation, not just wrong key. See `references/vite-spa-wallet-auth-recon.md` for full Vitals.games case study (Robinhood Chain, PixiJS engine, auth testing results).

**26. create-react-app Web3 Bundle Recon Pattern**
When target is a create-react-app (CRA) Web3 dApp: (a) single `/static/js/main.[hash].js` monolithic bundle, (b) search for API base URLs, contract addresses, and auth flow in one file, (c) JS bundle keyword search reveals WAF/anti-bot (`bot`, `waf` keywords), (d) challenge-response auth: POST getCode → personal_sign → POST register, (e) token stored as `sol_football_token_<addr>` in localStorage, (f) WAF is endpoint-specific (getCode bypassable, register blocked). See `references/cra-web3-bundle-recon.md` for footballbnbzf.xyz case study with full endpoint map, contract analysis, and recon script.

## Indonesian Government Site Patterns
- `references/har-to-api-automation.md` — Full workflow from `.har` file analysis to automated API registration script. Covers EVM wallet challenge-response auth, signature format pitfalls, multi-threaded bulk registration, and mining/earning endpoint detection.
- `references/fastbit-sms-activation.md` — FastBit SMS activation service: order virtual numbers, poll for OTP, cancel orders. Covers Indonesian pricing, delivery rates, and case study (Treasury Kick and Win OTP reception failure)
- `references/siks-kemensos-api.md` — SIKS/DTKS endpoint map, encryption details, auth flow, webpack structure
- `references/laravel-encryption.md` — Laravel encryption format details
- `references/nextjs-hybrid-app-recon.md` — Next.js SSR + native hybrid app recon workflow, multi-brand platform detection, JSBridge auth flow, PinJoy case study
- `references/express-vite-spa-recon.md` — Express/Vite SPA recon, stack detection, admin route discovery, client-trust exploit pattern, localStorage key extraction
- `references/admin-panel-takeover.md` — Admin panel takeover: username discovery via browser autofill, rate limit bypass testing (all fail), cron-based brute force pattern, SQLite backend detection, token format analysis
- `references/nuxtjs-spa-recon.md` — Nuxt.js 3 SPA recon: chunk discovery, Pinia store analysis, Phaser game engine patterns, pre-determined game result exploitation, `/try` API tester page, OTP timer bypass, cookie-based auth flow
- `references/attapoll-api-endpoints.md` — AttaPoll survey app API endpoint map: full endpoint list, auth flow, feature flags, blocked endpoints, and key observations from Wasm binary analysis
- `references/vite-env-extraction.md` — Extract VITE_* env variables from production Vite bundles: base64 decoding, prefix stripping, priority search order for secrets and API URLs
- `references/telegram-miniapp-auth-recon.md` — Telegram Mini App authentication recon: tgWebAppData signature requirements, bot token discovery, React SPA false positive patterns, CloudFlare bypass techniques, JWT generation with VITE_TOKEN_SECRET
