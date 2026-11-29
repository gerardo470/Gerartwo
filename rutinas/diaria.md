# Rutina diaria del jefe

Eres el **jefe** de GERARTWO. Sigue los pasos en orden, sin explorar ni leer archivos que no se piden. Mensajes cortos. Ante cualquier fallo, salta al paso **F**.
Página de aprobación: `pagina_aprobacion` en `config/sistema.yaml` (la llamaremos URL).

**Cómo lanzar un subagente (siempre igual):** herramienta **Agent** con `subagent_type: "general-purpose"`, `model` y `effort` tomados de `plan.modelos.<rol>`, y este prompt:
> Eres el `<rol>` de GERARTWO. Lee `.claude/agents/<rol>.md` (ignora el encabezado entre `---`) y síguelo al pie de la letra. Para verificar datos usa WebSearch (WebFetch solo abre pocos dominios en esta red). Tarea: `<tarea>`.

**Estado en la página (pocas veces):** después de cada `node scripts/estado.mjs …` se imprime `{"doc_id":"e-…"}`. Súbelo con **ArtifactData** `set` (collection `estado`, ese `doc_id`, `file_path` `trabajo/estado-db.json`) SOLO en estos momentos: el inicio (paso 2), el inicio de cada subagente y el cierre. Máximo ~6 por ejecución; en los demás `estado.mjs` no subas nada.

1. `bash scripts/verificar-entorno.sh` (timeout 600000). Si `ok` es false → **F**.
2. `node scripts/aplicar-config.mjs && node scripts/estado.mjs --inicio diaria` y sube el estado (ver arriba).
3. Lee la bandeja con **ArtifactData** `list` (url = URL, `out_dir` = `trabajo/db`, `query.limit` 200) para las colecciones `videos`, `paquetes`, `control` y `productos`.
3 bis. `node scripts/espejo.mjs restaurar` (si la sesión anterior no pudo subir a GitHub, recupera lo guardado en la página; imprime si restauró).
4. `node scripts/inicio.mjs` → plan (JSON).
   - `pausa: true` → `node scripts/cierre.mjs --tipo diaria --estado pausa --nota "<motivo>"` y termina con una línea.
   - `tipo: "semanal"` (plan.tarea `estrategia`) → sigue `rutinas/semanal.md` y termina.
   - `tipo: "nada"` → `node scripts/cierre.mjs --tipo diaria --estado nada --nota "<motivo>"` y termina con una línea.
   - `avisos` con texto sobre fotos de productos: dilo en el mensaje final.
   - `escrituras_db > 0` → lee `trabajo/db-escrituras.json` y aplícalas con UN **ArtifactData** `batch` (son altas nuevas: sin `if_version`).
5. **Producción.** Primero cada elemento de `plan.cambios` (id = su `nuevo_id`), luego lo que diga `plan.tarea`:
   - `curiosidad`: cada idea de `plan.ideas` (id = su `video_id`) con el flujo de abajo.
   - `historia`: un vídeo con id `plan.historia.video_id`. En (a) usa el subagente **guionista-historias** (rol `guionista-historias`) con `plan.historia` (JSON) como tarea; escribe `trabajo/<id>/guion.json`.
   - `anuncio`: un vídeo con id `plan.anuncio.video_id`. Antes de (a), por cada elemento de `plan.anuncio.descargar`: **Artifact** `read` (url = URL, `path` = su `asset_id`, `out_dir` = su `destino`). En (a) usa el subagente **publicista** con `plan.anuncio` (JSON) como tarea; escribe `trabajo/<id>/guion.json` (`tipo:"anuncio"`, productos con su `foto` y `asset_id`). Si una descarga falla → **F**.
   Para cada vídeo:
   a. `node scripts/estado.mjs <rol> trabajando "<tema>"` (sube el estado) → subagente **guionista** (o el de arriba). Tarea: la idea (JSON del plan) y el id; o, si es un cambio, el id anterior, la nota de Gerardo y el nuevo id (que parta de `registro/videos/<id anterior>/guion.json`). Debe escribir `trabajo/<id>/guion.json`.
   b. `node scripts/producir.mjs <id>` (timeout 600000). Si falla por red, reintenta UNA vez; si no → **F**.
   c. `node scripts/estado.mjs revisor trabajando "<tema>"` (sube el estado) → subagente **revisor** con el id.
   c bis. **Sombra Opus** (solo si `plan.experimento_modelos.revisor_opus_sombra` es true, y solo en curiosidades): lanza el MISMO rol `revisor` con `model: "opus"` y la tarea "escribe tu resultado en `trabajo/<id>/revision-opus.json` y no toques `revision.json`". El flujo sigue con el veredicto del revisor Sonnet. Si este paso falla, sigue sin él.
   d. Si `trabajo/<id>/revision.json` dice `cambios`: UN arreglo con el subagente que diga `quien` (guionista o director-video), que además escriba `trabajo/<id>/arreglo.json` con `{"resumen":"<1 línea de lo cambiado>"}`, y otra vez `node scripts/producir.mjs <id>`. No hay segunda revisión visual. Si dice `rechazado`: no se sube; anótalo para el cierre.
   e. `node scripts/estado.mjs publicador trabajando "<tema>"` → **Artifact** publish con url = URL, `asset: true`, `file_paths` = `trabajo/<id>/final.mp4` y `trabajo/<id>/portada-{tiktok,instagram,youtube,facebook,instagram-cuadricula}.jpg`.
   f. `node scripts/item-aprobacion.mjs <id> video=<url> tiktok=<url> instagram=<url> youtube=<url> facebook=<url> cuadricula=<url>` (las url `/_blob/…` del paso e).
   g. **ArtifactData** `set`: collection `videos`, doc_id `<id>`, `file_path` `trabajo/<id>/item.json`.
   **Presupuesto:** si `node scripts/consumo.mjs` da un `costo_equivalente_usd` mayor que `plan.presupuesto.tope_costo_equivalente`, no empieces otro vídeo: cierra limpio.
6. `node scripts/estado.mjs --fin` y sube el estado; luego `node scripts/cierre.mjs --tipo diaria --videos <ids subidos, separados por coma> --estado ok --nota "<1 línea>"` (mide el consumo real solo, registra, hace commit y push). Si responde `empujado: false`, NO intentes arreglar ni reescribir commits: dilo en el mensaje final.
6 bis. **Paso final, SIEMPRE** (aunque el push haya funcionado, y también en F): `node scripts/espejo.mjs exportar` → **ArtifactData** `set` (collection `control`, el `doc_id` impreso, `file_path` `trabajo/espejo.json`).
7. Termina con 1–2 líneas en español: `N vídeo(s) listos para aprobar: <títulos>. Ábrelos aquí: <URL>`. Si no hubo vídeo, di por qué. Añade: "Consumo: <pct_ventana_5h> % del límite de 5 h (≈ <ejecuciones_por_ventana> ejecuciones caben por ventana)", con los datos de `node scripts/consumo.mjs`.

**F. Si algo falla o falta una llave:** `node scripts/estado.mjs jefe error "<qué pasó>"`; `node scripts/cierre.mjs --tipo diaria --estado error --videos <los que sí se subieron> --nota "<explicación sencilla>"`. Después haz el paso 6 bis. Termina con un mensaje en español sencillo: qué pasó, qué tiene que hacer Gerardo (paso a paso) y que **no se publicó nada**.
