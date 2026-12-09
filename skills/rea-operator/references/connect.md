<!-- credit: OhMyOmop -->
# Connect

REA = satu launcher script + satu subcommand MCP. Tidak perlu path absolut.

```bash
rea --version
rea doctor --json
```

Kalau `rea` belum ada di PATH, pakai runner paketnya sekali untuk memanggil
perintah yang sama. Yang dibutuhkan hanya dua hal: satu launcher yang bisa
dijalankan, dan subcommand `mcp` untuk mode server.

MCP lewat stdio (client Python `mcp`):

```python
params = StdioServerParameters(command="rea", args=["mcp"], env=clean_env())
```

Hasil verifikasi: server `rea`, protocol `2025-11-25`, 274 tool.
`env` sebaiknya membuang kredensial cloud yang tidak terkait
(AWS_/OPENAI_/ANTHROPIC_) agar server tidak mewarisinya.

Pin satu versi di launcher, registrasi MCP dan dokumentasi. Jangan pakai
`@latest` selama ada client plugin yang mem-pin versi lain.
