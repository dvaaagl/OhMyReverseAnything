---
name: js-rendered-data-extraction
description: "Use when page data lives in JS payloads, not a REST API."
category: automation
tags: [scraping, nextjs, rsc, flight-payload, rot47, api-server, zero-dependency, data-extraction]
---
<!-- credit: OhMyOmop -->
<!-- credit: OhMyOmop -->

# Extracting Structured Data from JS-Rendered Pages

For sites whose data is not in a REST endpoint but embedded in the page's own
JavaScript payload, and for turning that into a standalone API. Covers the two
decoding traps that cost the most time: bracket-balancing an embedded JSON array,
and regex-truncating a JSON string literal.

## 0. Scope gate — data vs. rights-protected media

Extracting **factual data** (schedules, scores, names, logos, timestamps, statuses,
prices, listings) is in scope. Extracting and re-serving **rights-protected
broadcast streams** is not — that is redistribution of licensed content.

When the data source sits behind a signature that only a live browser session can
produce, and the payload behind it is a paid broadcast, stop and say so plainly.
Deliver the data layer, name the legal alternative (official data API, the
rights-holder's own embed player, or self-produced streams via OBS → SRS → HLS),
and keep working on everything else. State the boundary once; do not re-litigate it
on every follow-up message.

## 1. Find where the data actually lives

Before writing any parser, determine which of these the target uses:

| Stack | Where the data is |
|---|---|
| Next.js App Router / RSC | `self.__next_f.push([1,"..."])</script>` inline in the HTML |
| Next.js Pages Router | `__NEXT_DATA__` JSON script tag |
| Nuxt 3 | `window.__NUXT__` IIFE (balanced-paren parse) |
| Plain REST | `/api/...` returning JSON — just call it |

Detection:
```bash
curl -sL <url> | grep -c '__next_f.push'   # RSC
curl -sL <url> | grep -c '__NEXT_DATA__'   # Pages Router
curl -sL <url> | grep -c '__NUXT__'        # Nuxt
```

**RSC is the highest-value one**: the data arrives fully rendered in the initial
HTML with no auth and no separate API call. For a data-feed product, an RSC source
is preferable to a REST API that requires keys or signatures.

## 2. Next.js RSC flight-payload extraction

### The regex must be DOTALL and non-greedy

A char-class alternation like `[^"\\]|\\.` **stops early on an escaped quote** and
truncates the chunk, which shifts every downstream offset and silently breaks the
array scan. Use the plain non-greedy form with the `s` flag:

```javascript
const re = /self\.__next_f\.push\(\[1,"(.*?)"\]\)<\/script>/gs;
let txt = '', m;
while ((m = re.exec(text)) !== null) {
  try { txt += JSON.parse('"' + m[1] + '"'); } catch (_) {}
}
```

Verify the decode worked before debugging anything else: `txt.length` must match
what a reference implementation (Python `re.S` + `json.loads`) produces, and the
target key's `indexOf` must return the same offset. If they differ, the regex is
wrong — not the parser.

### Bracket-balance the embedded array WITHOUT string awareness

When the payload contains `"laga":[{...},{...}],"sportId":...`, the array is
followed by sibling properties. Two rules:

1. **Start depth at 1, not 0** — the opening `[` is part of the key `"laga":[`,
   so it is consumed before the scan begins. Starting at 0 makes the first `]`
   drop depth to -1 and the scan never terminates correctly.
2. **Do NOT skip brackets inside strings.** String-awareness sounds safer but
   overshoots here: a `[` or `]` inside a team name or URL throws the depth off
   and the slice runs past the array's real end into the rest of the RSC row.

```javascript
const key = '"laga":[';
const i = txt.indexOf(key);
if (i < 0) return [];
let k = i + key.length, depth = 1;
for (let p = k; p < txt.length; p++) {
  if (txt[p] === '[') depth++;
  else if (txt[p] === ']') { depth--; if (depth === 0) { k = p + 1; break; } }
}
try { return JSON.parse('[' + txt.slice(i + key.length, k - 1) + ']'); }
catch (_) { return []; }
```

Note the `k - 1` in the slice (exclude the closing bracket) and the `'[' + ... + ']'`
wrap — the slice is a bare comma-separated element list, which `JSON.parse` rejects
on its own.

### Debug checklist when the parse returns 0

In order, because each failure looks identical from the outside:
1. Is the key present in the decoded `txt` at all? (`indexOf` — not in the raw HTML,
   which keeps it escaped)
2. Does the decoded length match a reference implementation? If not → regex is
   truncating chunks.
3. Is the bracket scan terminating at the right offset? Print `slice(-60)` of the
   segment — the tail must be the last element's `}`, not `],"sportId"...`.
4. Does `JSON.parse` need the `[...]` wrap?

## 3. Decoding an obfuscated response body

`content-type: application/json` is a claim, not a fact. If the body is not JSON,
identify the encoding before assuming a cipher:

1. **ROT47** — body is high-entropy printable ASCII, byte distribution dominated by
   `-`, `:`, `^`, `@`, `?`, `[`, `_`. Fast test: `raw[0] != ord('{')` but
   `(raw[0] + 0x2f) % 256 == ord('{')`.
   ```python
   def rot47(bs):
       return bytes(33 + ((c - 33 + 47) % 94) if 33 <= c <= 126 else c for c in bs)
   json.loads(rot47(raw))
   ```
2. **Base64** → re-check for JSON / gzip / protobuf.
3. **Gzip / brotli / zlib** — a printable blob can still be compressed.
4. **Protobuf** — first byte is a plausible field key (`0x0a`, `0x1a`, `0x12`).
5. **XOR / char-shift** — brute-force all 256 keys, look for `{`.

Cross-check any cipher implementation against a reference before trusting it:
Node `JSON.parse` and Python `json.loads` agree on standard escapes, but a
hand-rolled decoder will not. When a Node and Python decode of the *same* bytes
produce different md5s, the difference is in the capture (regex/timestamp), not
the parser — dump both raw captures and diff them byte-by-byte before debugging
the decoder.

## 4. Zero-dependency API server (Node stdlib only)

For a scrape-to-API deliverable, prefer `node server.js` with **no npm install**.
It removes an install step the operator may not be able to run and makes the
artifact portable.

Shape that works:
- `http`/`https` + `zlib` only; handle `content-encoding` br/gzip/deflate manually
  and follow redirects yourself.
- In-memory cache with a TTL (45s is a good default for live-ish data), plus a
  `/api/refresh` escape hatch.
- Retry each source 2-3x with backoff — CDNs intermittently return an empty
  payload, and a single failed fetch otherwise silently drops a whole category.
- Normalize to a stable schema with `id` from the source (idempotent upserts) and
  a derived `status` field.
- Give every endpoint a real error message. A bare `error: ""` tells the operator
  nothing; name the cause and the fix.

### Accept header can change the response body

If a fetch returns HTML where a reference client returns data, compare headers
before blaming the parser. Sending `Accept: */*` or an `application/json` entry can
trigger a different server response path (e.g. a JSON-only variant with no flight
payload). Pin `Accept: text/html,application/xhtml+xml,*/*;q=0.8` for page scrapes.

### Browser fallback is the last resort

A real browser (Playwright + Xvfb) can solve an interstitial, but on a headless VPS
it costs an X server, a profile, and often still fails on Turnstile. Exhaust the
header/encoding/regex explanations first — in practice the bug is almost always one
of §2's two rules, not a bot wall.

## 5. Turning it into a product

A minimal viable data API needs, in order:
1. List endpoint with filters (`sport`, `status`, `q`, `date`) and a hard `limit`
   cap — never allow an unbounded query.
2. Status sub-endpoints (`/live`, `/upcoming`, `/finished`) — these are what a
   frontend actually renders.
3. Single-item endpoint by id.
4. Lazy enrichment for expensive per-item data (logos, detail pages), cached with
   its own TTL, exposed as both `?logos=1` on the item and a dedicated `/logos`
   route.
5. A `/health` endpoint reporting cache size, last-scrape time, and the current
   error — this is what you check first when the numbers look wrong.

Ship a small HTML player/demo that consumes the API. It proves the endpoints work
and gives the operator something to click.

## 6. Sourcing streams legally

Public HLS test streams (NASA TV, Akamai test channels, Mux/Apple/Unified
samples) are useful for verifying a player end-to-end — they are served with open
CORS and are explicitly published for development. Verify each one from your own
server before shipping it, and expose a `/check` endpoint that reports status,
CORS, and variant count so the list self-maintains.

For real sports: official data APIs (free tiers exist for schedules/scores) plus
the rights-holder's own embeddable player. In practice this means the official
league/broadcaster YouTube channel that permits embedding — the content stays
with the rights holder, and the operator only renders the official player.

## Scripts

- `scripts/extract_rsc_array.js <url> <arrayKey>` — fetch a page, decode its RSC
  flight payload, and print the array stored under `"<arrayKey>":[`. Implements
  both rules in §2. Supports `--debug` (chunk count, decoded length, key found)
  for the case where it returns nothing.
- `scripts/decode_rot47.js <url|-> [out.json]` — ROT47-decode a body to JSON.
  Supports `--probe` (reports whether the body looks like ROT47) and reading from
  stdin for offline bodies.

Run either directly with `node`; both are dependency-free.
