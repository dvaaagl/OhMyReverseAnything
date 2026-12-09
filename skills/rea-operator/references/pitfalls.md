<!-- credit: OhMyOmop -->
# Pitfalls (semua terbukti di lapangan)

1. **Translasi path MSYS mematikan node.** Path absolut bergaya POSIX yang
   dikirim ke `node` ditulis ulang jadi path drive palsu, modul tidak ketemu.
   Kirim path native dengan forward slash.
2. **Field client Python `mcp` snake_case.** `init.server_info` dan
   `init.protocol_version`. camelCase melempar AttributeError *setelah* server
   hidup, jadi terlihat seperti gagal connect padahal bukan.
3. `npx --no-install <pkg>@X` bisa gagal "missing packages" walau versi itu
   sudah ter-cache di kunci cache lain. Resolve salinan cache dan panggil
   launcher script-nya langsung, atau pakai `npx -y`.
4. Doctor bisa menandai registrasi client `stale`, `config_drift` atau
   `foreign` bila launcher-nya lebih tua dari paket yang ter-cache. Tidak
   memblokir koneksi stdio manual; informasional kecuali tool benar-benar hilang.
5. Engine native tidak terpasang != REA mati. JS statis, inventory ZIP, `.pyc`,
   tabel PE, EVM dan metadata IL2CPP tetap jalan tanpa engine.
6. Timeout host tanpa hasil REA = deadline client. Jangan ulangi panggilan.
   `provider_timeout` dari REA adalah budget server dan menyebut remediasinya
   sendiri.
