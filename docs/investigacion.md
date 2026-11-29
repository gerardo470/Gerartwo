# Investigación: publicar y automatizar vídeos cortos gratis (29-nov-2026)

**Aviso de método:** los hosts oficiales (developers.facebook.com, developers.google.com, developers.tiktok.com) no se pudieron abrir con WebFetch desde este contenedor (bloqueados por red). Todo viene de WebSearch (resúmenes de páginas oficiales y blogs). Lo que no se pudo confirmar va marcado **no verificado**. Hay que abrir las URLs oficiales antes de programar.

## 1. Publicación por API en cuentas propias

**Conclusión:** Instagram, Facebook y YouTube se pueden automatizar gratis. TikTok no se puede publicar en público sin auditoría; déjalo para tarea local o para borradores.

**a) Instagram (Reels)** — fuente: https://developers.facebook.com/docs/instagram-platform/content-publishing/ (consultada vía búsqueda, 29-nov-2026)
- Flujo en dos pasos: crear contenedor (`media_type=REELS`) y luego `media_publish`. Cuenta profesional (Business/Creator).
- Con `video_url` el MP4 debe estar en una URL HTTPS pública (H.264 + AAC, hasta 90 s por API, según una guía de terceros). También existe subida reanudable a `rupload.facebook.com/ig-api-upload` (https://developers.facebook.com/documentation/instagram-platform/content-publishing/resumable-uploads), así no hace falta alojar el archivo.
- Límite: 100 publicaciones por API en 24 h (doc actual; versiones antiguas decían 50). **No verificado** si aplica igual con Instagram Login.
- Token: se cambia el token corto (1 h) por uno largo de 60 días, en servidor; se renueva (mínimo 24 h de antigüedad, antes de que venza) y queda otros 60 días (https://developers.facebook.com/documentation/instagram-platform/reference/refresh_access_token). Hay que renovarlo automáticamente.
- App Review: Meta dice que el acceso avanzado hace falta para cuentas que no son tuyas. Los usuarios con rol en la app pueden dar permisos sin revisión. Que no necesites App Review para tus propias cuentas es probable pero solo confirmado por una guía de terceros: **no verificado**.
- Hosts probables: `graph.instagram.com` (login de Instagram) o `graph.facebook.com`, más `rupload.facebook.com`. Host exacto de cada ruta: **no verificado**.
- Reel de prueba ("trial reel") y etiqueta IA por API: no encontré nada: **no verificado**. Márcalo a mano al aprobar.

**b) Página de Facebook** — https://developers.facebook.com/docs/video-api/guides/reels-publishing
- Tres pasos con token de Página: `POST /{page-id}/video_reels` con `upload_phase=start`; subir el archivo a `rupload.facebook.com`; `upload_phase=finish` con `video_state=PUBLISHED` (o DRAFT/SCHEDULED).
- Límite: 30 publicaciones por API en 24 h. Hosts: `graph.facebook.com` + `rupload.facebook.com` (algunas copias dicen que el paso start usa rupload: **no verificado**). Permisos exactos (p. ej. `pages_manage_posts`): **no verificado**.

**c) YouTube Data API v3** — https://developers.google.com/youtube/v3/determine_quota_cost
- Cuota gratis por defecto 10 000 unidades/día (dato conocido, **no reconfirmado hoy**). `videos.insert` cuesta 1600 (calculadora actual). Salen unas 6 subidas/día.
- Restricción de "privado" para proyectos no verificados: fuentes contradictorias (página antigua dice privado desde jul-2020; página actual no lo menciona). **No verificado**: haz una subida de prueba. Si hace falta, la auditoría (https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits) es un formulario; no vi cobro.
- Campo `status.containsSyntheticMedia` aparece en la referencia de `videos.insert`; úsalo en `true` si el vídeo cuenta como sintético.
- OAuth: los refresh tokens de apps externas en estado "Testing" caducan a los 7 días (foros de Google). Solución: pasar la app a "In production" (pantalla de app no verificada, tope de 100 usuarios; sirve para uso propio). Hay reportes de revocaciones aun así: **no verificado**.

**d) TikTok Content Posting API** — https://developers.tiktok.com/doc/content-sharing-guidelines
- Cliente no auditado: solo `SELF_ONLY` (privado), hasta 5 usuarios en 24 h, y cuentas en privado. Para quitarlo hay auditoría de cumplimiento (costo: no vi cobro, **no verificado**).
- "Subir a borradores" (`/v2/post/publish/inbox/video/init/`, scope `video.upload`): el creador termina y publica desde la app; puede que no tenga la restricción de privado (**no verificado**, solo blogs). Límite de ~5 borradores pendientes por 24 h según blogs.

**e) Recomendación:** automatiza ya Instagram, Facebook y YouTube (con aprobación previa de cada vídeo). TikTok: subir a borrador por API (probar) o publicar manual/local con navegador. Hacer una prueba real de cada ruta antes de fiarse de este documento.

## 2. Métricas gratis (cuentas propias)

**Conclusión:** las tres APIs de Meta/Google dan lo importante gratis; TikTok es lo más pobre. Para empezar basta una revisión semanal desde el celular.
- Instagram Insights API: alcance, vistas, "me gusta", comentarios, guardados, compartidos y tiempo de reproducción de Reels. Permiso `instagram_business_manage_insights`. Lista exacta de métricas: **no verificado**.
- Facebook Page/Video Insights: vistas, alcance, interacción, retención por vídeo (permiso `read_insights`). **No verificado** en detalle.
- YouTube Analytics API (OAuth, gratis, cuota aparte): vistas, tiempo visto, retención media, % visto, suscriptores. Dato de conocimiento general, **no reconfirmado**.
- TikTok Display API: solo datos básicos (vistas, likes, comentarios, compartidos). **No verificado**.
- Sin API (5 min/semana, capturas): Instagram → Perfil → Panel profesional → Información (Insights) → contenido; TikTok → Perfil → menú ☰ → Herramientas del creador → Analíticas; Facebook → app Meta Business Suite → Información; YouTube → app YouTube Studio → Analíticas → Contenido. Los nombres de menú pueden cambiar.

## 3. Voz

**Conclusión:** usa Kokoro (local, licencia clara) como principal y Azure F0 si necesitas voces es-ES/es-SV de mejor calidad; edge-tts solo como respaldo.
- **edge-tts:** no hay contrato; es el servicio de lectura en voz alta de Edge usado sin permiso. No encontré términos aplicables: **no verificado**; trátalo como zona gris para canal monetizado. Cae con 403 por cambios de `Sec-MS-GEC` y por límites de frecuencia (https://github.com/rany2/edge-tts/issues/458). Riesgo: medio-alto de cortes.
- **Azure Speech F0:** 0,5 millones de caracteres neuronales gratis al mes (https://azure.microsoft.com/en-us/pricing/details/speech/). Al agotarse se limita, no se cobra (dato de Q&A de Microsoft, no oficial del Speech). Uso comercial del audio, tarjeta requerida, voces `es-ES-AlvaroNeural` / `es-SV-RodrigoNeural` y tiempos por palabra: **no verificado** (Azure suele dar eventos de límites de palabra; confirmar). Probable que pida tarjeta.
- **Kokoro-82M:** pesos con licencia Apache 2.0, uso comercial permitido (https://huggingface.co/hexgrad/Kokoro-82M). Voces: la tarjeta no las licencia aparte; hay atribución CC BY para datos de entrenamiento; la dependencia espeak-ng es GPLv3. Calidad en español: **no verificado**.

## 4. Políticas de monetización

**Conclusión:** guion, narración y edición propios con material de dominio público/CC no son "reutilizados"; el riesgo real es el "contenido no auténtico" (plantilla repetida a escala).
- YouTube (https://support.google.com/youtube/answer/1311392): desde 15-jul-2025 "repetitious" se llama "inauthentic content": contenido masivo/repetitivo con plantilla y poca variación, no apto para monetizar. La política de contenido reutilizado no cambió. Varía guion, estructura y visuales en cada vídeo y añade comentario propio.
- Meta (https://creators.facebook.com/blog/combating-unoriginal-content): castiga reposteo sin créditos o sin mejora (menos alcance, pierde monetización). Pide comentario, voz o edición significativa. Marcas de agua de otras apps: **no verificado** en la fuente, pero evítalas.
- TikTok Creator Rewards: exige originalidad; detalles **no verificados**.
- Etiquetado IA: YouTube obliga a declarar contenido realista alterado o sintético (https://support.google.com/youtube/answer/14328491); una voz IA narrando probablemente no obliga si no imita a una persona real (interpretación; **no verificado**). TikTok exige etiqueta en contenido realista generado/muy editado con IA (https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content). Meta: **no verificado**; marca "IA" cuando la plataforma lo permita. En caso de duda, etiqueta.
- Atribución CC BY (descripción): `Imagen: "Título" por Autor, Wikimedia Commons, CC BY 4.0 (URL de la licencia) – URL del archivo. Sin cambios / recortada.` NASA: `Crédito: NASA`.

## 5. Límites y anti-spam

**Conclusión:** los topes de API (IG 100/día, FB reels 30/día, YouTube ~6/día por cuota) están muy por encima de lo sano para una cuenta pequeña.
- Recomendación propia (sin fuente oficial, **no verificado**): 1–2 vídeos por día por red, separados 4–6 horas, textos y títulos distintos en cada red, no republicar el mismo archivo idéntico en el mismo minuto. Empieza con 3–5 por semana si la cuenta es nueva.

## 6. Imágenes/vídeo gratis por API

**Conclusión:** NASA y Wikimedia como base; Pexels como respaldo; Pixabay y Openverse con cautela.
- NASA Images API (images-api.nasa.gov): gratis; piden acreditar a NASA; imágenes de terceros alojadas por NASA pueden tener copyright (https://www.nasa.gov/nasa-brand-center/images-and-media/). Detalle de la API: **no verificado**.
- Wikimedia Commons (commons.wikimedia.org/w/api.php): filtra por licencia leyendo `extmetadata` (`LicenseShortName`, `Artist`) con `prop=imageinfo&iiprop=extmetadata`; descarta lo que no sea PD/CC0/CC BY/CC BY-SA. Mecanismo conocido, **no reconfirmado hoy**. Hosts: commons.wikimedia.org, upload.wikimedia.org.
- Openverse (api.openverse.org): gratis; filtra por `license_type=commercial`; hay que mostrar licencia por imagen. Clave/límites: **no verificado**.
- Pexels (api.pexels.com): clave gratis con límite; atribución recomendada, no obligatoria; prohíbe usar la API para entrenar IA (https://pexels.com/terms-of-service). Una página dice que las claves nuevas estaban pausadas: **no verificado**.
- Pixabay (pixabay.com/api): clave gratis; ya no es CC0, tiene licencia propia; términos de la API **no verificados** (https://pixabay.com/en/service/terms/).
