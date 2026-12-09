<!-- credit: OhMyOmop -->
# Credit

**Credit: OhMyOmop**

Paket ini dikurasi, digabung dan ditulis ulang oleh **OhMyOmop**.

## Komponen

| Komponen | Isi |
|---|---|
| `rea-operator` | skill inti: koneksi, routing target, aturan Evidence, jebakan |
| `reverse-engineer-anything` | alur panjang native / APK / Electron / firmware / capture |
| `web-api-recon` | membongkar API dari bundle JS, HAR, traffic |
| `js-rendered-data-extraction` | data yang hanya hidup di payload JS |
| `encrypted-api-scraping` | respons terenkripsi AES-GCM / AES-CBC |
| `api-gateway-recon` | memetakan gateway, auth, endpoint |
| `api-recon-and-docs` | recon API + review dokumentasi |
| `probe_rea.py` | probe MCP: list tool, jalankan analisis, simpan Evidence |

## Yang dikerjakan

1. `rea-operator` ditulis ulang jadi index ringkas + referensi terpisah:
   koneksi, routing, evidence, jebakan, probe, famili tool.
2. Skema Evidence didokumentasikan dari hasil run nyata, termasuk arti
   `coverage.status` dan `*_omitted`.
3. Enam jebakan lapangan dicatat: translasi path, field snake_case pada client
   Python, kegagalan `npx --no-install`, tanda `stale`/`foreign` dari doctor,
   engine native opsional, dan beda deadline client vs server.
4. Probe mencari sendiri salinan paketnya; tidak ada path yang ditulis.
5. Skill web/API recon digabung sebagai jalur pelengkap.
6. Semua dokumen dibersihkan: tanpa kredensial, tanpa path, tanpa URL target.

## Lisensi

MIT — lihat `LICENSE`.

---

Credit: **OhMyOmop**
