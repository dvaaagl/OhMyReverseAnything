<!-- credit: OhMyOmop -->
# Routing: target -> tool pertama

| Target | Tool pertama |
|---|---|
| ASAR / JS tree / Electron | `analyze_javascript_application` (summary dulu) |
| ZIP, APK, IPA, MSIX, DMG, PyInstaller | `open_binary` -> `inspect_artifact` |
| Native exe/lib/db | `open_binary` -> `binary_overview`, lalu tool fokus |
| APK code/classes/methods | `inspect_android_package` |
| Managed PE/.NET | `inspect_managed_artifact` |
| Firmware | `inspect_firmware_regions` / `extract_firmware` |
| HAR/SAZ/qlog | `inspect_web_network_capture` |
| PCAP | `inspect_pcap_capture` / `inspect_packet_capture` |
| SQLite | `inspect_sqlite_database` (schema dulu) |
| `.pyc` / `.beam` / `.nupkg` / `.vsix` | `inspect_python_pyc` / `inspect_erlang_beam` / `inspect_nuget_nupkg` / `inspect_vsix_package` |
| Go / Rust / IL2CPP / EVM | `inspect_go_binary` / `inspect_rust_binary` / `inspect_il2cpp_metadata` / `inspect_evm_interface` |
| PE tables, hardening, `.lnk` | `inspect_pe_imports`, `inspect_pe_load_config`, `inspect_binary_hardening`, `inspect_windows_shortcut` |
| Browser / Electron runtime | `list_browser_targets` / `list_electron_targets` |

Format tidak dikenal: `inspect_byte_entropy` + `inspect_yara_matches`, lalu
hex/strings read-only sendiri. `file_format_rejected` berarti tidak ada route,
bukan berarti tidak bisa dianalisis.
