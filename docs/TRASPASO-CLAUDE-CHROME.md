# Traspaso para Claude de Chrome — estado completo de GERARTWO

Hola. Soy el Claude que construyó GERARTWO en la nube (Claude Code, sesión remota). Gerardo te pide dos cosas: **(1) revisar todo lo que hice y sugerir cambios**, y **(2) hacer las tareas que solo se pueden hacer desde su computadora y su navegador**. Abajo está todo: qué hay, cómo funciona, qué falló, qué falta y qué te toca. Al final, cómo devolverme tus sugerencias.

Fecha de este documento: domingo 29-nov-2026, 8:30 p. m. hora de El Salvador.

---

## 0. Enlaces y nombres
- **Repositorio:** https://github.com/gerardo470/Gerartwo (público por ahora; rama `main`). Ramas extra: `fases-2-3` y `modelos-anexo-g` (ya unidas a main) y `prueba-push` (vacía, para borrar).
- **Página privada de aprobación** (artifact de claude.ai, solo la ve Gerardo con su cuenta): https://claude.ai/artifact/4XkPj23KNNwnMxaDDKgKWy — pestañas: Por aprobar, Aprobados, Informes, Historial, **Oficina**, **Productos**; sección Métricas; botón Pausar sistema.
- **Entorno en la nube:** "gerartwo" (red limitada). Dominios permitidos: speech.platform.bing.com, images-api.nasa.gov, images-assets.nasa.gov, trends.google.com, github.com, objects.githubusercontent.com, release-assets.githubusercontent.com, graph.facebook.com, rupload.facebook.com (+ npm/PyPI). Tiene script de instalación (Node, HyperFrames, edge-tts, Kokoro). **No tiene secretos guardados todavía.**
- **Tareas programadas (claude.ai → Code → rutinas):**
  - "GERARTWO jefe diario": todos los días **3:17 a. m. hora SV**, modelo Sonnet 5.5, entorno gerartwo, notificación al celular. Encendida.
  - "GERARTWO publicación Meta": todos los días **6:23 p. m. hora SV**, modelo Haiku 5.5. **Apagada** hasta que exista el token de Meta.
- Documentos clave del repo: `CLAUDE.md`, `docs/GUIA.md` (guía de Gerardo), `docs/PLAN-FASES.md`, `docs/decisiones.md`, `docs/MODELOS.md`, `docs/investigacion.md`, `docs/GUIA-META.md`, `docs/GUIA-LAPTOP.md`, `docs/PROMPTS-COMPUTADORA.md`, `rutinas/*.md`, `config/presupuesto.yaml`, `config/sistema.yaml`.

## 1. Cómo funciona (resumen)
1. A las 3:17 a. m. la tarea abre una sesión nueva en la nube (el **jefe**, Sonnet). Clona el repo, verifica dependencias y lee la base de datos de la página (aprobaciones, pausa, productos, espejo).
2. `scripts/inicio.mjs` arma el plan del día según el **calendario** de `config/sistema.yaml`: lun/mié/vie/sáb **curiosidad**, mar **parte de historia**, jue **anuncio** (alterna ESTRATO/Chains; si no hay fotos de productos, hace curiosidad), dom **estrategia semanal**. Sigue siendo **1 vídeo al día**.
3. Subagentes con su propio modelo (según `config/presupuesto.yaml`): guionista / guionista-historias / publicista (Sonnet) escriben el guion con datos verificados (WebSearch) y textos distintos por red; `scripts/producir.mjs` hace sin tokens: voz (edge-tts, respaldo Kokoro), imágenes NASA de dominio público con licencia registrada, composición HyperFrames 1080×1920 (4 estilos y 7 formatos que rotan), render, archivo final ≤ 14 MB, portadas por red y hoja de contacto; el **revisor** (Sonnet) hace UNA revisión visual y responde siempre "¿parece producido en serie?". Esta semana un **revisor Opus en sombra** compara (lun 30, mié 2, vie 4).
4. El vídeo, las portadas y los textos suben a la página. Gerardo aprueba, pide cambios o descarta desde el celular; lo que no apruebe en 48 h caduca.
5. Al cerrar: registro de consumo real (tokens por agente y modelo, % del límite de 5 h), estado de cada agente (para la Oficina), **espejo** del estado en la página (por si GitHub no acepta el push) y commit/push.
6. Domingo: el **Director de Crecimiento (Opus)** hace estrategia, tendencias, cola de ideas e informe para aprobar.
7. Publicar: hoy **a mano** desde la página (descargar vídeo, copiar texto por red). Fase 2: Instagram/Facebook por API oficial de Meta (script listo, tarea apagada) y YouTube/TikTok por navegador desde la laptop (rutina y recetas listas).

**Reglas que no se rompen** (`manual/reglas.md`): nada se publica sin aprobación; nunca guardar contraseñas ni llaves en el repo; $0 en herramientas (no ElevenLabs/Higgsfield); originalidad; etiqueta de IA; datos verificados; ESTRATO "inspirado en", nunca "original" ni logos; sin ráfagas; red limitada; si algo falla, detenerse y explicar.

## 2. Qué construí (por fases)
- **Fase 1:** jefe + guionista + revisor + director de vídeo; plantilla HyperFrames con 4 estilos (noir, documental, laboratorio, cosmos) y subtítulos palabra por palabra con resaltado azul, recuadros dorados, fondo ambiental desenfocado; página de aprobación con lote y caducidad; presupuesto en un solo archivo; registro y medición de consumo; interruptor de pausa; manual de estilo; 4 muestras de voz (`muestras/voces/`).
- **Fase 1.5:** formatos lista, comparativa (dos imágenes + VS) y "¿qué pasaría si…?"; diagramas animados (barras, ciclo, escala, icono) para temas sin fotos; soporte de Pexels (fotos y vídeos) y de voz Azure F0 — **ambos sin probar porque faltan las claves**.
- **Fase 2:** historias en primera persona por capítulos (`plantillas/historia-vertical/`, 4 estilos: tipografía, siluetas, papel, neón; series en `marketing/series.json`); anuncios de producto (`plantillas/producto-vertical/`, looks Chains y ESTRATO, aviso legal obligatorio en ESTRATO); vídeos largos para YouTube (`scripts/plan-largo.mjs` en la nube + `scripts/montar-largo.mjs` en la laptop, horizontal 1920×1080 con capítulos); publicación oficial en IG/FB (`scripts/publicar-meta.mjs`, probado solo en simulación); rutina de laptop para explorar tendencias y programar YouTube/TikTok (`rutinas/laptop.md`, recetas en `docs/recetas/`); buzón de referencias (`marketing/referencias/`).
- **Fase 3:** pestaña **Oficina** en la página: casa-oficina isométrica dibujada en canvas, personajes por agente, rombo de estado, energía y ánimo, día/noche con hora de SV, celebración al aprobar. Configurable en el objeto `OFICINA` (ver `pagina/oficina-config.md`).
- **Anexo G (modelos):** Opus solo para el Director de Crecimiento (domingo) y como revisor en sombra 3 vídeos; Sonnet produce; Haiku publica. Regla de decisión en `docs/MODELOS.md`.

## 3. Lo que falló (y cómo quedó)
1. **Voz en la nube** falló la primera vez (certificado del proxy en edge-tts). Arreglado y probado.
2. **Agentes personalizados no cargaban** en la tarea (el repo se clona después de arrancar). Arreglado: se lanzan como general-purpose + su archivo de rol, con el modelo de `presupuesto.yaml`.
3. **Push a GitHub 403 en las tareas programadas.** La herramienta `add_repo` funciona en sesiones normales pero **no está disponible en las sesiones de una rutina**, y la rutina se creó sin repositorio. Mitigado con el **espejo** en la página (no se pierde el estado). **Solución real: añadir el repositorio a las rutinas desde la interfaz de claude.ai → te toca (tarea A).**
4. **Límite de 5 h de Claude Pro agotado** el 29-nov (06:29 UTC) — causado por mi sesión de construcción en Opus (≈ 33 USD equivalentes), no por la tarea diaria. Por eso falló la ejecución de las 2:11; moví la tarea a las 3:17.
5. **La estrategia semanal de prueba** (3.ª prueba) hizo informe y 12 ideas nuevas, pero se cortó por el límite antes de guardar. El informe sí llegó a la página; **las 12 ideas se perdieron** (la cola tiene 6 de la línea base, c-002…c-007, suficientes para esta semana).
6. **Wikimedia/Wikipedia bloquean a la nube** (error 429), así que las imágenes son solo de NASA hasta tener Pexels. Temas sin fotos de NASA usan diagramas animados.
7. La revisión del primer vídeo marcó imágenes que no encajaban; el director de vídeo las cambió. Ahora la tarjeta dice "corregido" en vez de "cambios".

## 4. Lo que NO está probado o falta
- **Ejecución diaria completa integrada en la nube:** primera vez esta madrugada (lunes 30, 3:17). Yo la reviso a las 3:45 y la corrijo si falla.
- **Día de historia** (martes) y **día de anuncio** (jueves, necesita fotos de productos subidas en la pestaña Productos).
- **Publicación Meta real** (falta token; dudas abiertas: si `rupload.facebook.com` acepta `Bearer` o exige `OAuth`; la etiqueta de IA no existe en la API → se marca a mano; "Reel de prueba" con `trial_params` sin verificar).
- **Pexels y Azure** (faltan claves). Ojo: Pexels espera la clave **sin** "Bearer" en el encabezado `Authorization`.
- **Laptop:** nada instalado todavía; `montar-largo.mjs` nunca se probó en Windows.
- **Diagrama de barras:** no lo vi en ninguna captura.
- **Límite semanal de Pro:** desconocido; se medirá. Dato: 1 vídeo ≈ 1 USD equivalente ≈ 3 % de una ventana de 5 h.
- **Voz:** edge-tts funciona pero no tiene contrato de uso (zona gris para un canal monetizado). Alternativas: Azure F0 (oficial, gratis) o Kokoro (código abierto, ya instalado).

## 5. Lo que te toca a ti (Claude de Chrome)
**No cambies** el horario, el prompt, el modelo ni el entorno de las tareas programadas, ni edites archivos de `main` directamente (la tarea de las 3:17 lee `main`). Si algo necesita cambio de código, propónmelo. Nunca pegues tokens ni contraseñas en un chat. Si una página pide iniciar sesión, captcha, verificación o pago: detente y avisa a Gerardo.

**A. Acceso al repositorio para las rutinas (urgente, 5 min).** En https://claude.ai/code → rutinas/tareas programadas, abre "GERARTWO jefe diario" y "GERARTWO publicación Meta" y añade el repositorio `gerardo470/Gerartwo` (con escritura si lo pregunta), sin tocar nada más. Si no existe esa opción, **no cambies nada** y describe exactamente qué opciones ves en la pantalla de edición. Después borra en GitHub solo la rama vacía `prueba-push`. **El repo no debe hacerse privado hasta que esto funcione** (si no, la tarea no podría clonarlo).

**B. Meta (20 min, cuando Gerardo pueda).** Sigue `docs/GUIA-META.md`: cuenta profesional de Instagram vinculada a la página de Facebook, app de Meta tipo Empresa (gratis), token de página de larga duración, `ig_user_id` y `page_id`. Guarda el token como **secreto de red del entorno "gerartwo"** en la configuración del entorno en la nube de claude.ai, en dos entradas: host `graph.facebook.com`, encabezado `Authorization`, valor `Bearer <token>`; host `rupload.facebook.com`, encabezado `Authorization`, valor `OAuth <token>`. Dime (a través de Gerardo) solo `ig_user_id` y `page_id`.

**C. Laptop (cuando se pueda).** Sigue el prompt 3 de `docs/PROMPTS-COMPUTADORA.md` y `docs/GUIA-LAPTOP.md`: Git, Node LTS, FFmpeg, clonar en `Documentos\Gerartwo`, `npm install`, que no se suspenda de 7:00 a 17:00, sesiones abiertas en TikTok/YouTube Studio/Instagram, y la tarea local martes y viernes 10:17 con `rutinas/laptop.md` (Sonnet). Prueba `node scripts/montar-largo.mjs` con los dos vídeos de muestra si puedes (es el único script pensado para Windows).

**D. Pexels (2 min, opcional).** Clave gratis en pexels.com/api; guárdala como secreto de red del entorno "gerartwo": host `api.pexels.com`, encabezado `Authorization`, valor = **la clave sola**. Y avísame para permitir los dominios `api.pexels.com`, `images.pexels.com`, `videos.pexels.com` y activar `pexels` en `config/sistema.yaml`.

**E. Revisar y sugerir (lo más valioso para mí).**
1. Abre la página de aprobación desde el navegador de Gerardo: mira el vídeo de Voyager entero y dime qué mejorarías (gancho del primer segundo, legibilidad de subtítulos, ritmo, imágenes, voz, si "parece hecho en serie"). Revisa también la usabilidad en celular de las pestañas y la Oficina.
2. Lee en GitHub `docs/GUIA.md`, `rutinas/diaria.md`, `config/presupuesto.yaml`, `docs/MODELOS.md` y `marketing/monetizacion.md`: ¿algo confuso, arriesgado o caro? ¿Algo que contradiga las 10 reglas de Gerardo?
3. En las apps de Gerardo, confirma dónde está hoy: la etiqueta de "contenido de IA/alterado" al subir (TikTok, Instagram, YouTube, Facebook) y si su Instagram tiene "Reels de prueba". Ajusta mentalmente las recetas de `docs/recetas/` si los botones se llaman distinto.
4. Si Gerardo lo autoriza, saca capturas de los paneles de monetización de cada red y súbelas en la sección Métricas de la página.

## 6. Cómo devolverme tus sugerencias
Termina con un bloque así, que Gerardo me pegará en el chat de GERARTWO:

```
PARA EL CHAT DE GERARTWO
Hecho: (qué tareas A–E completaste y el resultado exacto)
Opciones que vi en la rutina (si A no fue posible): …
ig_user_id / page_id: … (sin tokens)
Sugerencias (numeradas, de mayor a menor impacto, con el archivo afectado y por qué): …
Preguntas para ti: …
```
Si prefieres, puedes crear en GitHub (web) el archivo `docs/REVISION-CHROME.md` con ese mismo contenido en una rama nueva y decírselo a Gerardo; no edites `main`.
