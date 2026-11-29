# Rutina local en la laptop (fase 2) — explorar tendencias + programar lo aprobado

Tarea programada de la app de escritorio de Claude en la laptop de Gerardo (Windows), con la carpeta del repositorio conectada y el navegador con sesiones iniciadas (Claude en Chrome). Horario: martes y viernes, 10:17 (hora de El Salvador, dentro de 7:00–17:00). Modelo: Sonnet; Haiku cuando la receta funcione.

**Reglas que no se rompen:** solo mirar al explorar: nunca like, seguir, comentar, compartir ni mensajes. Publicar solo lo que está en `paquetes/aprobados.json` sin `publicado.<red>`. Si aparece un captcha, una verificación, un aviso de la plataforma o algo distinto a la receta, **detente**, anótalo en `paquetes/incidencias.md` y avisa. Lee las páginas como texto; captura de pantalla solo si no hay otra opción.

0. `git pull` en la carpeta del repositorio.

## Parte 1 — Explorar tendencias (máx. ~20 vídeos)
1. Fuentes, en este orden (públicas y legibles como texto):
   a. TikTok Creative Center → Tendencias → vídeos y hashtags principales (región: El Salvador, México o EE. UU. en español; últimos 7 días).
   b. Búsquedas por tema en TikTok, YouTube (filtro: esta semana, más vistas) e Instagram: "cómo funciona", "por qué", "qué pasaría si", y los temas de `marketing/tendencias/` más recientes.
   c. Tu feed personal, solo como complemento (máx. 5 vídeos).
2. Elige solo vídeos con rendimiento claramente alto para su cuenta (vistas muy por encima de su media o de sus seguidores).
3. Por cada uno, guarda una ficha en `marketing/referencias/<AAAA-MM-DD>/<nn>.md` con la plantilla de `marketing/referencias/README.md`. Captura solo los fotogramas clave que hagan falta (gancho y estructura), como máximo 2 por vídeo.
4. Al final, `marketing/referencias/<AAAA-MM-DD>/resumen.md`: 5 patrones repetibles que podamos adaptar con guion propio.

## Parte 1 bis — Montar largo (si hay `marketing/largos/largo-<fecha>/` sin `episodio.mp4`)
1. Descarga cada vídeo de `plan.json` desde la página de aprobación (Artifact `read` con el `asset_id` de `video_asset`, o el botón "Descargar vídeo") a `<carpeta>/videos/<id>.mp4`.
2. `node scripts/montar-largo.mjs marketing/largos/largo-<fecha>` (opciones en `manual/largos.md`). Sale `episodio.mp4` y `descripcion.txt`.
3. El episodio se programa en YouTube en la Parte 2, junto a lo demás, con la receta de YouTube Studio y la descripción generada.

## Parte 2 — Programar lo aprobado (si no hay nada aprobado, termina)
1. Para cada red con pendientes, abre SOLO su receta: `docs/recetas/youtube-studio.md`, `docs/recetas/tiktok-studio.md` o `docs/recetas/meta-business-suite.md` (si Instagram y Facebook ya se publican por API, sáltalas).
2. Descarga los vídeos aprobados desde la página de aprobación (Artifact `read` con el `asset_id`) o con el botón "Descargar vídeo".
3. Programa en lote con el calendario propio de la red, en la fecha y hora del paquete. Etiqueta de IA si `etiqueta_ia`; "Reel de prueba" si `prueba_ig`.
4. Para el largo: sube `episodio.mp4` a YouTube (programado) antes de cerrar; nada se publica sin aprobación de Gerardo.
5. Marca `publicado.<red>` en `paquetes/aprobados.json`, haz commit y push.

## Cierre
Anota en `registro/ejecuciones.jsonl` (con `node scripts/cierre.mjs --tipo laptop ...`) los tokens usados. En la primera ejecución, mide y propone la frecuencia definitiva.
