# Reparto de modelos (Anexo G)

## Decisión
| Paso | Modelo |
|---|---|
| Director de Crecimiento (domingo) | **Opus** |
| Guionista, guionista de historias, publicista, director de vídeo | Sonnet |
| Revisor ("¿parece en serie?") | Sonnet + **Opus en sombra** (3 vídeos de prueba) |
| Jefe (la tarea) | Sonnet, sin cambio |
| Publicador, analista de métricas, scripts | Haiku |

## Por qué
- El Director decide la estrategia, las ideas y los ganchos. Corre una vez por semana (≈ +1 USD eq.) y es el paso de más palanca.
- Los demás pasos siguen un manual y un esquema: pesan más las reglas que el modelo.
- El revisor es el único paso donde Opus podría cambiar el resultado. Por eso se prueba, sin riesgo, en sombra.

## Datos medidos (aproximados)
- El 29-nov el límite de 5 h saltó tras ≈ 37 USD equivalentes por ventana. Lo causó la sesión de construcción, no la tarea diaria.
- Un vídeo diario ≈ 1 USD eq. ≈ 3 % de la ventana.
- Opus ≈ 1,7 veces el costo de Sonnet a precios de referencia.
- Es una medida aproximada. El límite semanal de Pro no se conoce: se medirá con los datos de `registro/ejecuciones.jsonl`.

## Cómo se elige el modelo por paso
`config/presupuesto.yaml` → `plan.modelos` (lo arma `scripts/inicio.mjs`) → cada subagente se lanza con su modelo. La tarea programada solo fija el modelo del jefe y NO se cambia.

## Prueba en sombra
- Fechas: lunes 30-nov, miércoles 2-dic y viernes 4-dic (se apaga sola después del 5-dic).
- El revisor Opus escribe `revision-opus.json`; no cambia el flujo. Tú ves su veredicto en la tarjeta del vídeo.
- `scripts/comparar-revisiones.mjs` anota cada comparación en `registro/experimento-modelos.jsonl`.
- **Regla:** si en al menos 1 de los 3 vídeos Opus ve un problema que Sonnet no vio (pide cambios o rechaza, o responde "sí" a "¿parece en serie?") y tu decisión en la página coincide con la de Opus, el revisor pasa a Opus. Si no, se queda en Sonnet. En ambos casos se apaga la sombra.
- Quién decide: Gerardo, aprobando el informe del domingo 6-dic que propone el Director.

## Separación del límite
Opus solo corre dentro de la ejecución de las 3:17 (unos 20 s de revisión) y el domingo. La laptop (mar/vie 10:17) y la publicación (18:23, Haiku) quedan a horas de distancia. Ninguna ejecución pesada va pegada a otra.
