# Rutina semanal del jefe (domingo)

El domingo no se producen vídeos: se dedica a estrategia, métricas y el resumen. Pasos 1–4 de `rutinas/diaria.md` ya hechos (incluido el 3 bis: `node scripts/espejo.mjs restaurar`).

1. `node scripts/tendencias.mjs` (descarga tendencias gratis, cero tokens → `marketing/tendencias/AAAA-MM-DD.json`).
2. **Métricas** (solo si hay archivos en `trabajo/db/metricas/` con `procesado: false`): descarga cada archivo con **Artifact** `read` (url = URL, `path` = su `asset_id`, `out_dir` = `metricas/entrada`) → subagente **analista-metricas** (como en la rutina diaria) → luego marca cada documento `procesado: true` con **ArtifactData** `update` (usa la versión que mostró el `list`).
3. `node scripts/estado.mjs director-crecimiento trabajando "estrategia semanal"` → subagente **director-crecimiento** en modo *semanal*: que lea `marketing/tendencias/` (lo más reciente), `registro/ejecuciones.jsonl` (últimos 7 días), `registro/videos.json`, `metricas/` (lo nuevo) y su registro de `marketing/`; que aplique solo lo que Gerardo aprobó del informe anterior (`trabajo/db/videos/informe-*.json` con `estado: aprobado`); que llene `marketing/cola.json` con las ideas de la semana y escriba `marketing/informes/<fecha>.md`.
4. `node scripts/resumen-semanal.mjs` → crea `trabajo/informe.json` (gasto, producción, resultados + informe del director).
5. **ArtifactData** `set`: collection `videos`, doc_id = el `id` que imprimió el paso 4, `file_path` `trabajo/informe.json`.
6. **Largo para YouTube** (solo si `node scripts/plan-largo.mjs --contar` da `disponibles` ≥ 6): `node scripts/plan-largo.mjs --n 6` → subagente **guionista** (lanzado como siempre) que escribe `trabajo/largo-<fecha>/guion-largo.json` según `manual/largos.md` → `node scripts/plan-largo.mjs --validar largo-<fecha>` (si hay errores, UN arreglo con el guionista) → `mkdir -p marketing/largos && cp -r trabajo/largo-<fecha> marketing/largos/` (para que llegue a GitHub y a la laptop). El montaje lo hace la laptop (`rutinas/laptop.md`); no se monta aquí.
7. Pasos 6 (con `--tipo semanal`) y 6 bis de la rutina diaria (cierre y espejo exportar + **ArtifactData** `set` en `control`).
8. Termina con: `Informe semanal listo para aprobar: <URL>` + la acción nº 1 del director. Si armaste un largo, añade: `Largo listo para montar en la laptop: largo-<fecha>.`
