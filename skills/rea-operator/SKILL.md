---
name: rea-operator
description: Use when driving REA (morluto/rea) on a local artifact.
---
<!-- credit: OhMyOmop -->
<!-- credit: OhMyOmop -->

# REA operator (morluto/rea)

REA = `rea-agents` package: one CLI + one MCP server. Every answer comes back as
**Evidence**: an id, a coverage status, limitations and explicit unknowns.

Use it when the answer depends on a shipped artifact or on runtime evidence —
decompile, version compare, feature tracing, package inventory.
Do **not** use it on a source repository you already have; plain repo tools are
cheaper and REA adds nothing there.

Covered targets: native binaries and archives, managed/.NET, Android APK,
Electron/ASAR/JS trees, firmware, HAR/SAZ/PCAP/qlog captures, SQLite, `.pyc`,
`.beam`, NuGet/VSIX, WASM, Go/Rust/IL2CPP metadata, EVM bytecode, PE tables.

## Files in this skill

| File | Isi |
|---|---|
| `references/connect.md` | memasang & menyalakan MCP/CLI |
| `references/routing.md` | tabel target → tool pertama |
| `references/evidence.md` | skema Evidence + aturan baca |
| `references/tool-families.md` | 274 tool per famili |
| `references/pitfalls.md` | jebakan yang sudah terbukti |
| `references/probe.md` | skrip probe siap pakai |

## Aturan inti

1. Route dulu, jangan langsung tembak: pilih tool dari jenis target.
2. Summary-first. `detail: "summary"`, lalu `inspect_analysis_view` untuk
   halaman tertentu. Jangan ulangi analisis hanya untuk memperkecil output.
3. Setiap klaim menyebut `evidence_id`; pisahkan **observed / derived /
   inferred / unknown**.
4. `coverage.status` selalu berskopel ("complete-within-view"), bukan "lengkap".
5. `limitations` wajib dibaca sebelum menyimpulkan; `hypotheses` dan
   `next_probes` adalah petunjuk, bukan temuan.
6. Selesai dengan `close_binary` untuk sesi native, `reset_investigation`
   (opsional `save_path`) untuk menutup investigasi.
