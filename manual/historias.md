# Historias por capítulos ("página de historias")

Relatos de ficción en primera persona, en series de 3 a 5 partes, con voz IA. Se producen con `node scripts/producir.mjs <id>` igual que los demás vídeos (el guion lleva `"tipo": "historia"`).

## Esquema de `trabajo/<id>/guion.json`
```json
{
  "id": "<id>", "tipo": "historia",
  "serie_id": "s-001", "parte": 1, "total_partes": 3,
  "titulo_serie": "Título de la serie",
  "titulo": "opcional; si falta: «<titulo_serie> · Parte N»",
  "estilo": "tipografia | siluetas | papel | neon",
  "final": false,
  "gancho_pantalla": "≤ 7 palabras, una *palabra* en azul (tarjeta del fotograma 0)",
  "escenas": [
    { "narracion": "1–3 frases en primera persona", "texto_pantalla": "2–4 palabras, *clave* en azul (opcional; en tipografia es obligatorio)", "ambiente": "ciudad | bosque | habitacion | carretera" }
  ],
  "cliffhanger": "La frase final que deja la intriga (la última escena la dice)",
  "redes": {
    "tiktok": { "texto": "", "hashtags": [], "portada": "" },
    "instagram": { "texto": "", "hashtags": [], "portada": "" },
    "youtube": { "titulo": "", "descripcion": "", "hashtags": [], "portada": "" },
    "facebook": { "texto": "", "hashtags": [], "portada": "" }
  }
}
```
`final: true` (o `parte == total_partes`) cambia la tarjeta final de "Continuará… Parte N+1" a "Fin".

## Reglas
- Ficción claramente marcada: el script añade "Historia de ficción narrada con voz IA." a todos los textos; en la descripción de YouTube también. Nunca se presenta como hecho real, noticia o testimonio.
- Sin violencia gráfica ni contenido sexual; el miedo se sugiere, no se muestra. Sin personas reales ni marcas reales; sin política ni consejos médicos.
- Cada parte dura 45–75 s de voz (unas 120–170 palabras; `producir.mjs` rechaza fuera de 43–76 s). 4–7 escenas.
- Cada parte cierra con cliffhanger; la parte 1 empieza sin introducción. Las partes de una serie comparten `serie_id`, `titulo_serie` y `estilo`.
- Cada serie usa un estilo; el estilo ROTA entre series (no repetir el de la serie anterior). Registro en `marketing/series.json`.
- Originalidad total: guion propio, sin copiar relatos existentes.
- `ambiente` elige el escenario (en `siluetas`, `papel` y `neon` se dibuja; en `tipografia` solo cambia el fondo). Varía el ambiente entre escenas.

## Estilos
`tipografia` palabras enormes que entran con fuerza · `siluetas` escenas planas con paralaje · `papel` papel recortado con sombra · `neon` líneas con brillo sobre negro.

## Registro `marketing/series.json`
`{"series":[{"id","titulo","estilo","partes_total","partes_hechas","estado"}]}` con `estado`: `en_curso | terminada | pausada`. Quien cierra la parte aprobada sube `partes_hechas`.
