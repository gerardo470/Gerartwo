# Esquema de `trabajo/<video_id>/guion.json`

Escríbelo EXACTO (JSON válido, UTF-8). Los scripts dependen de estos nombres.

```json
{
  "id": "<video_id que te dio el jefe>",
  "idea_id": "c-001",
  "titulo": "Título interno claro",
  "tema": "Tema en una línea",
  "angulo": "El dato o comparación propia de este vídeo",
  "formato": "pregunta | mito | escala | proceso | lista | comparativa | que-pasaria",
  "estilo": "noir | documental | laboratorio | cosmos   (el que trae la idea)",
  "voz": "solo si la idea trae voz de experimento, si no omítelo",
  "experimento": "E1-voz o null",
  "prueba_ig": false,
  "gancho_pantalla": "Texto del fotograma 0, ≤ 6 palabras, una *palabra* en azul",
  "escenas": [
    {
      "narracion": "Lo que dice la voz en esta escena (1–2 frases).",
      "texto_pantalla": "2–5 palabras (o vacío)",
      "tipo_recuadro": "dato | numero | paso | mito | realidad | top | vs | hipotesis",
      "paso": 1,
      "puesto": 1,
      "busqueda_imagen_b": ["solo en comparativa: la 2.ª imagen (en inglés)"],
      "etiqueta_b": "solo comparativa: rótulo de la imagen B (la A usa `etiqueta`)",
      "diagrama": {"tipo": "barras | ciclo | escala | icono"},
      "pexels_video": false,
      "etiqueta": "palabra para la ficha del estilo laboratorio",
      "busqueda_imagen": ["concrete english query", "broader english query"]
    }
  ],
  "busquedas_imagen": ["consulta general de respaldo para todo el vídeo"],
  "cierre_pantalla": "Sígueme para más",
  "datos": [
    { "afirmacion": "Cada dato que se dice", "fuente": "https://fuente-fiable", "fuente2": "https://segunda-fuente (dato central)" }
  ],
  "redes": {
    "tiktok":    { "texto": "1–2 líneas coloquiales", "hashtags": ["curiosidades", "…"], "portada": "≤ 5 palabras" },
    "instagram": { "texto": "2–3 líneas con valor para guardar", "hashtags": ["…"], "portada": "≤ 5 palabras" },
    "youtube":   { "titulo": "≤ 70 caracteres, buscable", "descripcion": "2 líneas", "hashtags": ["shorts", "…"], "portada": "≤ 5 palabras" },
    "facebook":  { "texto": "conversacional + pregunta para comentar", "hashtags": ["…"], "portada": "≤ 5 palabras" }
  }
}
```

Notas
- `numero`: el texto debe empezar o contener la cifra (ej. "40.000 años"); se anima contando.
- `mito`/`realidad`: el recuadro sale con la etiqueta MITO (rojo) o REALIDAD (dorado).
- Los créditos de imágenes y el aviso de voz IA los añade el script; no los escribas.
- `top` (formato `lista`, 3–5 escenas): `puesto` = 3, 2, 1 → insignia dorada "#N" junto al texto.
- `vs` (formato `comparativa`): la escena lleva `busqueda_imagen` + `busqueda_imagen_b`; salen apiladas con franja VS.
- `hipotesis` (formato `que-pasaria`): recuadro "SI…" de tono hipotético; el texto continúa la frase ("la Luna desapareciera").
- `diagrama` (solo si la escena no tiene foto; entonces no pongas `busqueda_imagen`): `{"tipo":"barras","unidad":"%","valores":[["A",30],["B",70]]}`, `{"tipo":"ciclo","pasos":["…","…","…"]}` (3–5), `{"tipo":"escala","valores":[["Tierra",1],["Sol",109]]}`, `{"tipo":"icono","texto":"⚙"}` (símbolo simple, sin emojis de colores).
- `pexels_video: true`: pide un clip corto de Pexels (solo si Pexels está activo en `config/sistema.yaml`).
