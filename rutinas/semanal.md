# Rutina semanal del jefe (domingo)

El domingo no se producen vídeos: se dedica a estrategia, métricas y el resumen. Pasos 1–4 de `rutinas/diaria.md` ya hechos.

1. `node scripts/tendencias.mjs` (descarga tendencias gratis, cero tokens → `marketing/tendencias/AAAA-MM-DD.json`).
2. **Métricas** (solo si hay archivos en `trabajo/db/metricas/` con `procesado: false`): descarga cada archivo con **Artifact** `read` (url = URL, `path` = su `asset_id`, `out_dir` = `metricas/entrada`) → subagente **analista-metricas** (como en la rutina diaria) → luego marca cada documento `procesado: true` con **ArtifactData** `update` (usa la versión que mostró el `list`).
3. `node scripts/estado.mjs director-crecimiento trabajando "estrategia semanal"` → subagente **director-crecimiento** en modo *semanal*: que lea `marketing/tendencias/` (lo más reciente), `registro/ejecuciones.jsonl` (últimos 7 días), `registro/videos.json`, `metricas/` (lo nuevo) y su registro de `marketing/`; que aplique solo lo que Gerardo aprobó del informe anterior (`trabajo/db/videos/informe-*.json` con `estado: aprobado`); que llene `marketing/cola.json` con las ideas de la semana y escriba `marketing/informes/<fecha>.md`.
4. `node scripts/resumen-semanal.mjs` → crea `trabajo/informe.json` (gasto, producción, resultados + informe del director).
5. **ArtifactData** `set`: collection `videos`, doc_id = el `id` que imprimió el paso 4, `file_path` `trabajo/informe.json`.
6. Pasos 6–7 de la rutina diaria con `--tipo semanal`.
7. Termina con: `Informe semanal listo para aprobar: <URL>` + la acción nº 1 del director.
