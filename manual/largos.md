# Vídeos largos para YouTube (episodio de 8–12 min)

Un episodio junta varios vídeos ya aprobados como capítulos, con narración NUEVA (intro, puentes y cierre) y estructura propia. Sin esa narración nueva sería contenido reutilizado: es obligatoria. El montaje pesa demasiado para la página de aprobación, por eso se hace en la laptop.

## Flujo
1. **Nube:** `node scripts/plan-largo.mjs --n 6 --tema "..."` (o `--ids a,b,c`) crea `trabajo/largo-<fecha>/plan.json` (capítulos con id, título y `video_asset`, la URL `/_blob/...` del vídeo aprobado) y `guion-largo.plantilla.json`.
2. **Nube:** el guionista escribe `trabajo/largo-<fecha>/guion-largo.json`. Se revisa con `node scripts/plan-largo.mjs --validar largo-<fecha>`. Se hace commit y push.
3. **Laptop:** descargar cada vídeo desde la página de aprobación (botón "Descargar vídeo", o Artifact `read` con el `asset_id`) y guardarlo como `trabajo/largo-<fecha>/videos/<id>.mp4` (el `id` está en `plan.json`).
4. **Laptop (o nube):** `node scripts/montar-largo.mjs largo-<fecha>` (opciones: `--videos <carpeta>`, `--sin-hyperframes`, `--revoz`). Necesita Node, ffmpeg en el PATH y Python con edge-tts para la voz (el mismo de `scripts/voz.py`). Funciona en Windows.
5. Salida en `trabajo/largo-<fecha>/`: `episodio.mp4` (1920×1080, 30 fps), `descripcion.txt` (con los tiempos reales de cada capítulo) y `montaje.json`. Gerardo revisa el episodio y lo sube a YouTube (nada se publica sin su aprobación).

## Esquema de `guion-largo.json`
```json
{
  "titulo": "≤ 70 caracteres, buscable",
  "descripcion": "2–3 líneas (el montaje añade capítulos con tiempos, hashtags y aviso de voz IA)",
  "hashtags": ["curiosidades"],
  "intro":  { "narracion": "15–25 s (40–65 palabras)", "texto_pantalla": "título corto de la tarjeta" },
  "puentes": [ { "capitulo_id": "<id del plan>", "narracion": "5–10 s (14–26 palabras), comentario NUEVO" } ],
  "cierre": { "narracion": "5–10 s", "cta": "Suscríbete y dime en comentarios…" }
}
```
Reglas: un puente por capítulo, en el mismo orden; cada puente aporta algo nuevo (contraste, pregunta, conexión con el capítulo anterior), nunca repite la narración del capítulo. Español sencillo, sin datos sin verificar, ficción marcada si algún capítulo es historia.

## Qué hace el montaje
Voz de intro, puentes y cierre (`scripts/voz.py`) → tarjetas 1920×1080 (HyperFrames, o `drawtext` de ffmpeg si falla) → cada vertical centrado sobre su propia versión desenfocada a pantalla completa → intro, [tarjeta "Capítulo N: título" con su puente + vídeo] × N, cierre → un solo MP4. Si ya existe la voz (`voz-largo/`) se reutiliza; `--revoz` la rehace.
