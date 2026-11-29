# Entorno en la nube "gerartwo"

- **Red limitada** (regla 9). Dominios permitidos y para qué:
  - `speech.platform.bing.com`: voz (edge-tts).
  - `images-api.nasa.gov`, `images-assets.nasa.gov`: imágenes de dominio público.
  - `trends.google.com`: tendencias (RSS público, solo el domingo).
  - `github.com`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com`: descarga del modelo de voz Kokoro.
  - Gestores de paquetes (npm, PyPI) permitidos por defecto.
- Wikimedia y Wikipedia bloquean a los servidores de la nube compartidos (error 429), por eso no están en la lista.
- **Script de instalación** (corre al crear cada contenedor): dependencias de Node (HyperFrames, GSAP y fuentes libres), edge-tts, Kokoro y su modelo (unos 120 MB en caché).
- **Sin secretos guardados.** En fases futuras, las llaves (Pexels, Meta, Azure) se añaden con el formulario seguro como **secretos de red**: nunca en el repositorio ni en variables de entorno.
- La tarea programada "GERARTWO jefe diario" corre a las 2:11 (hora de El Salvador) en este entorno, con Sonnet y notificación al celular.
