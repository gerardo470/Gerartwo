# Anuncios orgánicos de Chains SV y ESTRATO ($0)

Plantilla: `plantillas/producto-vertical/` (looks `chains` y `estrato`). Duración 15–25 s, 1080×1920. Voz: `scripts/voz.py` (misma que los demás vídeos). Sin presentador IA de pago.
Fotos: las sube Gerardo a `assets/productos/*.jpg` (fondo limpio, pieza centrada, luz pareja). Si no hay foto del producto, no hay anuncio: pídela.

## Esquema de `trabajo/<id>/guion.json`
```json
{
  "id": "<video_id>", "tipo": "anuncio", "marca": "estrato | chains",
  "titulo": "interno", "tema": "una línea",
  "productos": [
    { "nombre": "Noche Dorada", "precio": "50 ml $15 · 100 ml $20", "inspirado_en": "perfume X (obligatorio en ESTRATO)", "foto": "assets/productos/noche-dorada.jpg" }
  ],
  "escenas": [
    { "narracion": "1 frase corta que dice la voz", "texto_pantalla": "2–5 palabras o vacío", "producto": 0 }
  ],
  "cta": "Comenta *CATÁLOGO*",
  "palabra_clave": "CATALOGO",
  "dm_texto": "mensaje automático (ver marketing/embudo.md)",
  "aviso": "solo Chains y opcional; en ESTRATO el aviso legal es automático",
  "redes": { "instagram": { "texto": "…" }, "facebook": { "texto": "…" }, "tiktok": {"texto": "…"} }
}
```
- 4–6 escenas, 1 frase de ≤ 12 palabras cada una (≈ 3–4 s). La última escena dice el CTA; no lleva `texto_pantalla` (ahí sale la tarjeta de CTA).
- `producto` = índice en `productos` (si se omite se reparte parejo). Varios productos = "catálogo"; uno = pieza de la semana.
- Precios: ESTRATO 50 ml $15 / 100 ml $20 (nunca el precio F&F). Chains: precio por pieza que dé Gerardo; no inventar.
- CTA permitido: "Comenta CATÁLOGO" (u OFERTA/NOTAS) o "Escríbenos por DM". La palabra clave debe existir en `marketing/embudo.md`.
- Texto de cada red: 2–3 líneas; ESTRATO incluye "Perfumes inspirados en fragancias conocidas (notas similares). No son originales ni de esas marcas."; hashtags 3–5; en la descripción: "Narración con voz sintética (IA)".

## Reglas (no se rompen; `generar.mjs` rechaza lo evidente)
1. Nada de "original", "réplica", "1:1", "igual a" (solo se permite negarlo: "no es el perfume original").
2. ESTRATO: insignia "Inspirado en <perfume>" en cada producto + aviso legal permanente "No es el perfume original ni está afiliado a la marca". Sin ella no se genera.
3. Nada de logos, cajas, frascos ni imágenes oficiales de marcas de diseñador; el frasco es el de ESTRATO. Nombres de marca ajenas solo como texto en "Inspirado en".
4. Nada de testimonios, reseñas ni clientes inventados. Solo un cliente real con su permiso (lo dice Gerardo).
5. Sin promesas medidas que no existan ("dura 24 h"); describe notas, no milagros. Chains: no afirmar materiales o garantía sin dato de Gerardo.
6. Si algún día hay presentador IA: se declara como IA, habla como la marca y nunca finge ser un cliente ni da opiniones "personales" falsas.
7. Todo pasa por aprobación de Gerardo como los demás vídeos; etiqueta de IA según `manual/reglas.md`.

## Flujo
publicista escribe guion → `python3 scripts/voz.py trabajo/<id> --motor edge --voz es-MX-JorgeNeural --velocidad=-4%` → `node plantillas/producto-vertical/generar.mjs trabajo/<id>` → `npx hyperframes check --json` → render → aprobación. (El jefe decide cómo se engancha a `producir.mjs`; hoy `producir.mjs` solo conoce la plantilla de curiosidades.)
