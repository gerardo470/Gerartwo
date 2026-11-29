# Receta: TikTok Studio (programar vídeos aprobados)
Estado: **borrador v0**. La primera ejecución la confirma paso a paso y corrige esta receta. Si algo no coincide, se detiene.

1. Abre `https://www.tiktok.com/tiktokstudio/upload` y verifica que la cuenta activa es @estofuncionaasi.
2. **Seleccionar video** → `<id>.mp4`. Espera a que termine de subir.
3. **Descripción:** pega `redes.tiktok.texto` (trae los hashtags).
4. **Portada:** "Editar portada" → "Subir" → `portada-tiktok.jpg` (si no está la opción, elige el fotograma 0).
5. **Mostrar más / Configuración avanzada** → activa **Contenido generado por IA** si `etiqueta_ia` es true.
6. **Cuándo publicar** → **Programar** → fecha `redes.tiktok.fecha` y hora `redes.tiktok.hora` (El Salvador).
7. Que no haya comprobaciones de derechos en rojo; si las hay, **detente**.
8. **Programar**. Guarda la confirmación en `publicado.tiktok`.
