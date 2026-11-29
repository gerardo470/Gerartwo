# Receta: YouTube Studio (programar Shorts aprobados)
Estado: **borrador v0**. La primera ejecución la confirma paso a paso y corrige esta receta. Si algo no coincide, se detiene.

1. Abre `https://studio.youtube.com` y verifica que el canal activo es "esto funciona así".
2. Botón **Crear** (arriba a la derecha) → **Subir videos** → selecciona `<id>.mp4`.
3. **Detalles:** Título = `redes.youtube.titulo`. Descripción = `redes.youtube.descripcion` (ya trae los hashtags y los créditos). Miniatura: en Shorts se elige un fotograma; si la opción de subir miniatura está disponible, usa `portada-youtube.jpg`.
4. **Público:** "No, no es contenido creado para niños".
5. **Mostrar más** → **Contenido alterado o sintético**: "Sí" si `etiqueta_ia` es true.
6. **Siguiente** dos veces (Elementos del video y Comprobaciones: espera a que termine la comprobación; si aparece un aviso de derechos de autor, **detente**).
7. **Visibilidad** → **Programar** → fecha `redes.youtube.fecha` y hora `redes.youtube.hora` (zona horaria El Salvador) → **Programar**.
8. Copia el enlace del vídeo y guárdalo en `publicado.youtube`.
