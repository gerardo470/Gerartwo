# Esquema de `trabajo/<video_id>/guion.json`

Escríbelo EXACTO (JSON válido, UTF-8). Los scripts dependen de estos nombres.

```json
{
  "id": "<video_id que te dio el jefe>",
  "idea_id": "c-001",
  "titulo": "Título interno claro",
  "tema": "Tema en una línea",
  "angulo": "El dato o comparación propia de este vídeo",
  "formato": "pregunta | mito | escala | proceso",
  "estilo": "noir | documental | laboratorio | cosmos   (el que trae la idea)",
  "voz": "solo si la idea trae voz de experimento, si no omítelo",
  "experimento": "E1-voz o null",
  "prueba_ig": false,
  "gancho_pantalla": "Texto del fotograma 0, ≤ 6 palabras, una *palabra* en azul",
  "escenas": [
    {
      "narracion": "Lo que dice la voz en esta escena (1–2 frases).",
      "texto_pantalla": "2–5 palabras (o vacío)",
      "tipo_recuadro": "dato | numero | paso | mito | realidad",
      "paso": 1,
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
