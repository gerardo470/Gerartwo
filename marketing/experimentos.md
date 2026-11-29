# Registro de experimentos

## Plantilla
```
### EXX — título
- Fecha:
- Hipótesis (una variable):
- Qué se publicó (enlaces, hora, formato, estilo):
- Métrica que decide:
- Resultado (números reales):
- Decisión (adoptar / descartar / repetir con más muestra):
```
Reglas: una sola variable por experimento; mismo guion, mismas imágenes, misma hora cuando se pueda; se decide solo con números reales. Si la muestra es pequeña, la decisión es "repetir".

## Cómo funcionan hoy los Reels de prueba de Instagram (verificado en búsqueda 2026-11-29)
Lanzados el 10-dic-2024: al activar el interruptor "Prueba" antes de compartir, el Reel se muestra **solo a no seguidores**, no sale en la cuadrícula ni la pestaña de Reels, y puede verse "Resultados de la prueba" para compartirlo con todos o configurar el compartir automático. Desde julio 2025 se abrió a más creadores; una fuente indica que desde abril 2026 se pueden **programar**. Las ventanas de 24/72 h **no están confirmadas oficialmente**: usar 72 h como criterio propio. Fuentes: https://about.fb.com/news/2024/12/trial-reels-try-content-non-followers-first/ · https://creators.instagram.com/blog/instagram-trial-reels · https://betanews.com/2025/07/14/instagram-opens-up-trial-reels-feature-to-more-creators/

## E1 — Voz de España vs. voz latina
- **Hipótesis [HIPÓTESIS]:** la audiencia latina retiene más con voz latina (es-SV-RodrigoNeural o, si suena mal, es-MX-JorgeNeural) que con voz de España (es-ES-AlvaroNeural).
- **Diseño:** mismo guion/vídeo, solo cambia la voz. Cada idea se publica dos veces como Reel de prueba (una con cada voz), con separación de 24 h y orden alternado. Ideas marcadas `E1-voz` en cola.json.
- **Métrica que decide:** % de retención a los 3 s y tiempo medio de reproducción (resultados de la prueba), leído a las 72 h.
- **Muestra mínima honesta:** **10 pares** (20 Reels) y cada Reel con **≥300 vistas**; si no se alcanzan, repetir. Regla: la voz gana si supera en ≥8 de 10 pares (señal) o ≥9 de 10 (fuerte). Con menos pares, solo es anécdota.
- **Estado:** pendiente (ver cola.json c-001 y c-005).

## E2 — Gancho: pregunta vs. afirmación
- **Hipótesis [HIPÓTESIS]:** un gancho en forma de afirmación contraintuitiva ("El pulpo tiene 3 corazones") retiene más a los 3 s que el mismo dato en forma de pregunta ("¿Sabías que el pulpo tiene 3 corazones?").
- **Diseño:** mismo vídeo, solo cambia la frase del primer segundo (texto y voz); misma voz (la ganadora de E1 cuando exista, antes la latina). Reels de prueba, alternando orden.
- **Métrica:** retención a los 3 s; desempate: tiempo medio.
- **Muestra mínima:** 10 pares, ≥300 vistas cada uno; decisión con ≥8/10.
- **Estado:** pendiente; arrancar después de producir los 4 primeros vídeos.
