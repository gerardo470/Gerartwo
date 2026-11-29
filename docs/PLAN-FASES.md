# Plan de fases

## Estado (29-nov-2026)
| Fase | Qué | Estado |
|---|---|---|
| 1 | Equipo diario, plantilla, página de aprobación, registro y consumo | ✅ Probado en la nube |
| 1.5 | Formatos lista / comparativa / "¿qué pasaría si…?", diagramas animados, Pexels y voz Azure | ✅ Hecho. Pexels y Azure esperan tus claves |
| 2 | Historias por capítulos (4 estilos), calendario semanal, anuncios de ESTRATO y Chains, vídeos largos (plan en la nube, montaje en la laptop) | ✅ Hecho y probado en local |
| 2 | Publicación oficial gratis en Instagram y Facebook (API de Meta) + tarea de las 6:23 p. m. | ✅ Hecho (simulado). Espera tu token: `docs/PROMPTS-COMPUTADORA.md` paso 2 |
| 2 | Laptop: tendencias + YouTube/TikTok + montaje de largos | ✅ Rutina y recetas listas. Falta preparar la laptop: paso 3 |
| 3 | Oficina animada (pestaña "Oficina" de la página) | ✅ Publicada |

**Calendario** (`config/sistema.yaml` → `calendario`): lun/mié/vie/sáb curiosidad · mar parte de historia · jue anuncio (alterna ESTRATO y Chains; si no hay fotos de productos, hace curiosidad) · dom estrategia. Sigue siendo 1 vídeo al día.

## Fase 1 — v1 (hecha)
- Equipo: jefe (tarea diaria, Sonnet) + guionista + revisor (Sonnet, esfuerzo bajo); director de vídeo solo para arreglos; Director de Crecimiento (Sonnet, esfuerzo alto, solo los domingos o si la cola se vacía).
- Producción sin tokens: voz (edge-tts, con respaldo Kokoro), imágenes NASA de dominio público, plantilla HyperFrames vertical con 4 estilos que rotan, portadas por red y textos por red.
- Página privada de aprobación (vídeo, textos por red, fuentes, lote, caducidad de 48 h, pausa, subida de métricas).
- Registro de gasto real por ejecución, archivo de estado por agente, presupuesto en un solo archivo.

## Fase 1.5 — próximas 2 semanas (sin costo)
1. **Medir 7 ejecuciones** y proponerte 2 o 3 vídeos al día con datos (costo equivalente por vídeo en `registro/ejecuciones.md`).
2. **Probar Haiku como jefe** en 2 ejecuciones; nos quedamos con el más barato que no falle.
3. **Voz con licencia clara.** edge-tts funciona, pero es un servicio de Microsoft sin contrato: es zona gris para un canal monetizado y puede dejar de funcionar. Opciones: (a) **Azure Speech nivel gratis F0**, oficial, con las mismas voces Álvaro y Rodrigo y 500 mil caracteres al mes (unos 600 vídeos); pide crear una cuenta de Azure. (b) **Kokoro**, de código abierto y ya instalado, se cambia con una línea. Tú decides después de escuchar las muestras.
4. **Más temas con imágenes reales:** clave gratis de **Pexels** (fotos y vídeos libres para uso comercial). Así "Esto funciona así" cubre cualquier tema (motores, apps, dinero, oficios), no solo los que tienen fotos de NASA.
5. **Nuevos formatos de plantilla:** lista/top, comparativa lado a lado y "¿qué pasaría si…?", con diagramas animados hechos en HyperFrames para temas sin fotos.
6. **Experimento E1:** voz de España contra voz latina con Reels de prueba de Instagram.

## Fase 2 — Equipo completo y publicación
1. **Publicación oficial gratis:**
   - **Instagram y Facebook por la API oficial de Meta** (gratis en tus propias cuentas profesionales): script `scripts/publicar-meta.mjs`, cero tokens, token como secreto del entorno y renovación cada 60 días. Antes hay que comprobarlo con una subida de prueba.
   - **YouTube y TikTok desde tu laptop**, con una tarea local en la app de Claude que usa tu navegador (`rutinas/laptop.md`, recetas en `docs/recetas/`). Programa en lote 2 o 3 veces por semana con el calendario de cada red. Arranca con Sonnet; cuando la receta funcione, se prueba Haiku en una sola red.
   - Alternativas oficiales: la API de YouTube es gratis (unas 6 subidas al día, y quizá pida una auditoría gratuita). TikTok solo publica en privado sin auditoría, por eso va por navegador.
2. **Explorador de tendencias en la laptop** (Anexo F): en la misma sesión local, antes de publicar. 1–2 veces por semana entre 7:00 y 17:00. Máximo 20 vídeos analizados, solo mirar. Fichas en `marketing/referencias/`. Se mide la primera ejecución para fijar la frecuencia. Guía: `docs/GUIA-LAPTOP.md`.
3. **Publicista:** anuncios UGC de ESTRATO y catálogo/stock rezagado de Chains SV, con el embudo "comentario a mensaje" (`marketing/embudo.md`). La configuración de Meta Business Suite la haces tú o la tarea del navegador con tu confirmación.
4. **Historias por capítulos:** plantilla nueva (primera persona, intriga, estilo de animación que cambia entre historias), sistema de series y medición de si suman o restan en las cuentas actuales.
5. **Vídeos largos para YouTube** (clave para monetizar): recopilaciones con narración, estructura y capítulos nuevos, y capítulos de historias unidos en episodios.
6. **Métricas sin pagar:** las APIs de Instagram, Facebook y YouTube con tus llaves (gratis). Mientras tanto, 5 minutos a la semana de capturas en la página, y el analista (Haiku) saca los números.
7. **Aporte humano:** las ideas de `marketing/aporte-humano.md` (por ejemplo, grabar tú la voz de los vídeos clave).

## Fase 3 — Oficina animada (Anexo C)
- Una pestaña **"Oficina"** en la misma página privada de aprobación. Es una casa-oficina isométrica estilo simulación de vida, con diseño propio (sin personajes ni gráficos de ningún juego) y dibujada en canvas. Cero tokens: solo muestra datos.
- Cada agente tiene su personaje, su nombre y su cuarto: estudio de guion, sala de edición, oficina de estrategia, mesa de revisión, cabina del publicador. Zonas comunes: cocina con cafetera, sala con sofá y tele, y patio.
- Encima de cada personaje, un rombo de color (trabajando, esperando, descansando) y barras de energía y ánimo, calculadas con el trabajo del día del registro.
- Animaciones: caminar, teclear, tomar café, sentarse en el sofá, dormir con "zzz", celebrar cuando apruebas un vídeo y pasarse documentos entre cuartos. Ciclo de día y noche con la hora real de El Salvador.
- **Datos en vivo:** el jefe ya escribe `estado/estado.json`. Para verlo en vivo, cada cambio de estado se copia también a un documento de la página (`control/estado`), con un costo mínimo de tokens. Sin ejecución en marcha, los personajes hacen vida de descanso.
- Personajes y decoración en un archivo de configuración (`oficina/personajes.json` y sprites), fáciles de cambiar.
