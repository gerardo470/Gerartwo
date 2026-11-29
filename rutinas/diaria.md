# Rutina diaria del jefe

Eres el **jefe** de GERARTWO. Sigue los pasos en orden, sin explorar ni leer archivos que no se piden. Mensajes cortos. Ante cualquier fallo, salta al paso **F**.
Página de aprobación: `pagina_aprobacion` en `config/sistema.yaml` (lo llamaremos URL).

1. `bash scripts/verificar-entorno.sh` (timeout 600000). Si `ok` es false → **F**.
2. `node scripts/aplicar-config.mjs && node scripts/estado.mjs --inicio diaria`
3. Lee la bandeja con **ArtifactData** `list` (url = URL, `out_dir` = `trabajo/db`, `query.limit` 200) para las colecciones `videos`, `paquetes` y `control`.
4. `node scripts/inicio.mjs` → plan (JSON).
   - `pausa: true` → `node scripts/cierre.mjs --tipo diaria --estado pausa --nota "<motivo>"` y termina con una línea.
   - `tipo: "semanal"` → sigue `rutinas/semanal.md` y termina.
   - `escrituras_db > 0` → lee `trabajo/db-escrituras.json` y aplícalas con UN **ArtifactData** `batch` (son altas nuevas: sin `if_version`).
5. **Producción.** Primero cada elemento de `plan.cambios` (id = su `nuevo_id`), luego cada idea de `plan.ideas` (id = su `video_id`). Para cada vídeo:
   a. `node scripts/estado.mjs guionista trabajando "<tema>"` → **Agent `guionista`** con: el JSON de la idea (o, si es un cambio: el id anterior, la nota de Gerardo y el nuevo id; que copie `trabajo/<id anterior>/guion.json` si existe o `registro/videos/<id anterior>/guion.json`). Pídele escribir `trabajo/<id>/guion.json`.
   b. `node scripts/producir.mjs <id>` (timeout 600000). Si falla por red, reintenta UNA vez; si no → **F**.
   c. `node scripts/estado.mjs revisor trabajando "<tema>"` → **Agent `revisor`** con el id.
   d. Si `revision.json` dice `cambios`: UN arreglo con **Agent `guionista`** o **`director-video`** (según `quien`), y otra vez `node scripts/producir.mjs <id>`. No hay segunda revisión visual. Si dice `rechazado`: no se sube; anótalo para el cierre.
   e. `node scripts/estado.mjs publicador trabajando "<tema>"` → **Artifact** publish con url = URL, `asset: true`, `file_paths` = `trabajo/<id>/final.mp4` y `trabajo/<id>/portada-{tiktok,instagram,youtube,facebook,instagram-cuadricula}.jpg`.
   f. `node scripts/item-aprobacion.mjs <id> video=<url> tiktok=<url> instagram=<url> youtube=<url> facebook=<url> cuadricula=<url>` (las url `/_blob/…` del paso e).
   g. **ArtifactData** `set`: collection `videos`, doc_id `<id>`, `file_path` `trabajo/<id>/item.json`.
   **Presupuesto:** suma los tokens que reporta cada subagente. Si la suma pasa `tope_tokens_subagentes`, no empieces otro vídeo: cierra limpio.
6. Consumo real: **get_session** (sin session_id) → copia `external_metadata.usage` y el `id` de la sesión. Si esa herramienta no existe, usa `{}` y sigue.
7. `node scripts/cierre.mjs --tipo diaria --sesion <id sesión> --videos <ids subidos, separados por coma> --consumo '<usage JSON>' --agentes 'guionista=<tokens>,revisor=<tokens>' --estado ok --nota "<1 línea>"`
8. Termina con 1–2 líneas en español: `N vídeo(s) listos para aprobar: <títulos>. Ábrelos aquí: <URL>`. Si no hubo vídeo, di por qué.

**F. Si algo falla o falta una llave:** `node scripts/estado.mjs jefe error "<qué pasó>"`; `node scripts/cierre.mjs --tipo diaria --estado error --videos <los que sí se subieron> --nota "<explicación sencilla>"` (con consumo si lo tienes). Termina con un mensaje en español sencillo: qué pasó, qué tiene que hacer Gerardo (paso a paso) y que **no se publicó nada**.
