<!-- credit: OhMyOmop -->
# Probe siap pakai

Skrip: `probe_rea.py` (di root paket REA-STUDY).

```bash
python probe_rea.py --tools
python probe_rea.py --zip <file.zip>
python probe_rea.py --js  <app.asar|dir>
python probe_rea.py --pyc <module.pyc>
```

Yang dilakukannya:

1. menyalakan MCP server lewat node + stdio,
2. mencetak nama server, versi, protocol, jumlah tool,
3. memanggil tool yang dirutekan sesuai flag,
4. menulis Evidence lengkap ke `probe_out/<tag>.json`.

Tidak butuh engine native untuk `--tools`, `--zip`, `--js`, `--pyc`.
