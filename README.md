<!-- credit: OhMyOmop -->
# OhMyReverseAnything

Kumpulan skill reverse engineering dan web/API recon. Dikurasi, digabung dan
ditulis ulang oleh **OhMyOmop**.

## Isi

```
skills/
  rea-operator/                 skill inti: koneksi, routing, Evidence, jebakan
  reverse-engineer-anything/    alur panjang: native, APK, Electron, firmware, capture
  web-api-recon/                membongkar API dari bundle JS / HAR / traffic
  js-rendered-data-extraction/  data yang hanya hidup di payload JS
  encrypted-api-scraping/       respons terenkripsi AES-GCM / AES-CBC
  api-gateway-recon/            memetakan gateway, auth, endpoint
  api-recon-and-docs/           recon API + review dokumentasi
tools/
  probe_rea.py                  probe MCP: list tool + jalankan analisis
  tools_list.txt                daftar tool yang tersedia
```

## Alur gabungan

1. Ambil bundle JS atau traffic dengan `web-api-recon`.
2. Bedah bundle dengan `analyze_javascript_application` (REA).
3. Petakan gateway dan endpoint dengan `api-gateway-recon`.
4. Buka respons terenkripsi dengan `encrypted-api-scraping`.
5. Kalau data hanya hidup di payload JS: `js-rendered-data-extraction`.
6. Untuk alur panjang native/APK/firmware: `reverse-engineer-anything`.

## Pakai

```bash
rea --version
rea doctor --json

python tools/probe_rea.py --tools
python tools/probe_rea.py --zip <file.zip>
python tools/probe_rea.py --js  <app.asar atau direktori>
python tools/probe_rea.py --pyc <module.pyc>
```

Probe mencari sendiri salinan paket yang ter-cache dan menulis Evidence ke
`probe_out/`.

## Status terverifikasi

| Item | Nilai |
|---|---|
| Transport | stdio (`rea mcp`) |
| Protocol | 2025-11-25 |
| Jumlah tool | 274 |
| Engine native | ghidra / hopper / ida / jadx / kuna — opsional |
| Jalan tanpa engine | JS/ASAR, ZIP/APK inventory, `.pyc`, tabel PE, EVM, IL2CPP, SQLite, hardening |

## Jebakan yang sudah dipastikan

1. Translasi path MSYS mematikan node — kirim path native forward-slash.
2. Client Python `mcp` memakai field snake_case (`server_info`,
   `protocol_version`); camelCase melempar AttributeError setelah server hidup.
3. `npx --no-install` bisa gagal walau versi sudah ter-cache.
4. Doctor bisa menandai registrasi client `stale` atau `foreign` — tidak
   memblokir koneksi stdio manual.
5. Engine native tidak ada bukan berarti REA mati.
6. Timeout host tanpa hasil = deadline client; `provider_timeout` = budget server.

## Lisensi

MIT. Lihat `LICENSE`.

---

Credit: **OhMyOmop**
