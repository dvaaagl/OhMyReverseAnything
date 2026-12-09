<!-- credit: OhMyOmop -->
# Evidence: skema dan aturan baca

## Top-level

```
evidence_id        ev_<hash>
evidence_format
subject            {identity:{kind,sha256,format,architecture}, name, local_path}
provider           {id, name, version}
predicate_type / operation / parameters
raw_result / normalized_result
confidence / authority / environment
limitations        [str]
relationship_coverage / locations / evidence_links
```

## normalized_result (hasil inspeksi)

```
inspection_id      ai_<hash>
subject            {manifest_id, root_artifact_id, root_sha256, root_format}
substeps / observations / hypotheses / contradictions
unexplored_branches / next_probes
coverage           {status, substeps_completed,
                    observations_retained, observations_omitted,
                    hypotheses_retained/omitted,
                    unexplored_branches_retained/omitted,
                    next_probes_retained/omitted}
limitations / evidence_links
```

## Aturan

- `coverage.status` berskopel: `complete-within-view`,
  `complete-within-substeps`. Kutip bersama skopnya.
- `*_omitted > 0` = terpotong. Lanjutkan dengan `inspect_analysis_view`
  memakai `parent_evidence_id`, bukan mengulang produsen.
- `limitations` wajib dibaca. Contoh: "does not execute the artifact",
  "ZIP inventory lists central-directory entries only".
- `hypotheses` / `next_probes` adalah petunjuk, bukan temuan.
- Hasil `inspect_analysis_view` punya `evidence_id` sendiri; pakai
  `normalized_result.parent_evidence_id` bila butuh sumber penuh.
- Output CLI adalah record lengkap dan bisa sangat besar: redirect ke file,
  baca per halaman.
