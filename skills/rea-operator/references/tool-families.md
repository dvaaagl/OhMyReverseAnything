<!-- credit: OhMyOmop -->
# REA tool families (274 tools, v7.0.0)

Grouped by what the target is. Call the routed tool first; only expand a family
when the first answer leaves a specific gap.

## Inventory / artifact graph
`inspect_artifact` (ZIP/APK/IPA/MSIX/DMG/PyInstaller/ESP/UEFI/resource sets),
`extract_artifact`, `inspect_analysis_view`, `inspect_byte_entropy`,
`inspect_yara_matches`, `inspect_oci_image_layout`, `inspect_deb_package`,
`inspect_maven_gradle_metadata`.

## JavaScript / Electron
`analyze_javascript_application`, `trace_application_feature`,
`compare_versions`, `inspect_electron_fuses`, `list_electron_targets`.
ASAR path: `open_binary` → `inspect_artifact` (summary) → analyze selected
`source_paths`.

## Native
`open_binary`, `binary_session`, `binary_overview`, `analyze_function`,
`search_functions`, `search_strings`, `trace_native_values`,
`compare_functions`, `match_native_functions`, `build_call_path`, `xrefs`,
`annotate_native_function`, `define_native_data_types`, `close_binary`.
Providers: ghidra (GHIDRA_INSTALL_DIR), ida (REA_IDA_MCP_CONFIG), hopper
(HOPPER_LAUNCHER_PATH), kuna (REA_KUNA_COMMAND).

## Portable file inspectors (no engine needed)
`inspect_binary_hardening`, `inspect_pe_imports`, `inspect_pe_exports`,
`inspect_pe_resources`, `inspect_pe_certificates`, `inspect_pe_load_config`,
`inspect_native_exports`, `inspect_elf_notes`, `inspect_elf_dependencies`,
`inspect_elf_debug_link`, `inspect_elf_unwind_ranges`, `inspect_dwarf_units`,
`inspect_native_initializers`, `inspect_binary_layout`,
`inspect_recorded_crash`, `inspect_apple_ips`, `inspect_windows_shortcut`,
`inspect_kernel_module`, `inspect_kernel_build_config`,
`inspect_python_pyc`, `inspect_erlang_beam`, `inspect_nuget_nupkg`,
`inspect_vsix_package`, `inspect_il2cpp_metadata`, `inspect_go_binary`,
`inspect_rust_binary`, `inspect_uniffi_library`, `inspect_gpu_code_objects`,
`inspect_model_artifact` (GGUF/safetensors), `inspect_wasm_artifact`,
`inspect_jvm_class`, `inspect_signature`, `inspect_sqlite_database`.

## Android
`inspect_android_package`, `inspect_apk_signature`, plus JADX-backed tools when
`REA_JADX_MCP_JAR` is set (classes, methods, incoming references).

## Web / captures
`inspect_web_network_capture` (HAR/SAZ/mitmproxy/aioquic qlog),
`inspect_pcap_capture` (address/DNS/SNI/protocol summaries; needs tshark +
capinfos), `inspect_packet_capture` (field-level, TShark 4.x + prlimit),
`inspect_packet_fields`, `list_browser_targets`, `capture_browser_scenario`,
`export_environment_bundle`, `export_evidence_bundle`.

## Firmware / signals / chain
`inspect_firmware_regions`, `extract_firmware` (Binwalk/Unblob, Linux),
`inspect_signal_decoders`, `decode_signal_recording` (sigrok-cli 0.7.2),
`inspect_evm_interface` (raw/hex bytecode carriers).

## Session / settings
`inspect_analysis_settings`, `update_analysis_settings`,
`get_evidence_bundle`, `reset_investigation` (supports `save_path`).

## Runtime
Native instrumentation runs the target: debugger/process-capture tools,
Frida/GDB/GDB-MI providers. They have real side effects — declare the exact
target and lifecycle, and never widen the action beyond the request.
