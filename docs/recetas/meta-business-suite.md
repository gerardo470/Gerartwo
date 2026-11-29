# Receta: Meta Business Suite (Instagram + Facebook)
Estado: **borrador v0**. Si `scripts/publicar-meta.mjs` ya funciona con la API oficial, NO uses esta receta.

1. Abre `https://business.facebook.com/latest/reels_composer` y verifica la cuenta "Esto funciona así".
2. **Publicar en:** marca la página de Facebook y la cuenta de Instagram @esofuncionaasi.
3. **Añadir video** → `<id>.mp4`.
4. **Texto:** pega `redes.instagram.texto`. Si hay opción de "Personalizar para cada plataforma", pon `redes.facebook.texto` en Facebook.
5. **Portada:** "Subir imagen" → `portada-instagram.jpg`.
6. **Etiqueta de IA** si `etiqueta_ia` es true (opciones avanzadas o "Información sobre IA").
7. **Reel de prueba:** si `prueba_ig` es true, en Instagram activa "Reel de prueba" (si Business Suite no lo ofrece, anótalo en `paquetes/incidencias.md` para hacerlo desde la app de Instagram).
8. **Programar** → fecha y hora de `redes.instagram` → **Programar**. Guarda en `publicado.instagram` y `publicado.facebook`.
