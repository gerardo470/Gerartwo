# Decisiones de arquitectura (y por qué)

| Decisión | Por qué |
|---|---|
| **Una tarea programada en la nube** ("jefe", Sonnet) que lanza subagentes cortos | Corre con la laptop apagada. Cada subagente arranca con poco contexto y entrega un archivo pequeño, así el jefe no carga todo el trabajo. |
| Subagentes lanzados como `general-purpose` + su archivo de rol | La sesión programada clona el repositorio después de arrancar y no carga `.claude/agents`. Así funcionan igual, con el modelo y el esfuerzo de `presupuesto.yaml`. |
| **Scripts primero** (voz, imágenes, render, portadas, textos, registro, consumo) | No gastan tokens. Un vídeo completo se produce en unos 4 minutos de CPU. |
| Una plantilla HyperFrames con **4 estilos y 4 formatos que rotan** | Ahorra diseño sin que los vídeos se vean iguales (riesgo de "contenido no auténtico" en YouTube). El revisor responde "¿parece producido en serie?". |
| **Una sola revisión visual** por vídeo, con una hoja de contacto de 8 fotogramas | Revisar el vídeo entero cuesta muchos tokens; la hoja basta para detectar errores de imagen y de texto. |
| **Página privada de aprobación** (artifact de claude.ai con base de datos) | Se ve y se aprueba desde el celular, solo tú tienes acceso, guarda el vídeo y aprueba en lote. No requiere servidor ni pagos. |
| El jefe **solo crea documentos** en la base de la página | Nunca pisa lo que tú decidiste y no necesita llevar versiones. |
| **Consumo medido** de las transcripciones locales (`scripts/consumo.mjs`) | Las sesiones programadas no tienen la herramienta `get_session`. La transcripción trae los tokens exactos por modelo y por agente. |
| **Voz:** edge-tts (Álvaro) con respaldo Kokoro | Gratis y de buena calidad. **Riesgo:** edge-tts no tiene contrato de uso; para un canal monetizado se recomienda pasar a Azure F0 (oficial y gratis) o a Kokoro (Apache 2.0). Se cambia con una línea. |
| **Imágenes NASA** (dominio público) | Wikimedia y Wikipedia bloquean la nube compartida (error 429). Pexels (gratis con clave) en la fase 1.5 para cubrir más temas. |
| **Publicación manual** desde la página por ahora | Upload-Post gratis no alcanza. Fase 2: API oficial de Meta (gratis) para Instagram y Facebook, y navegador en tu laptop para YouTube y TikTok. |
| **Música** desde la biblioteca de cada app al subir | Licencia de la plataforma, $0 y sin reclamos de copyright. El vídeo sale solo con voz. |
| Domingo = estrategia (sin vídeo) | Investigar tendencias una vez por semana y usarlas toda la semana. |

| La tarea llama **directo** a `add_repo` antes de clonar | La sesión programada no trae el repositorio autorizado; sin `add_repo` no puede guardar el registro (push 403). Probado: llamado directo funciona. |
| Commits con autor `noreply@anthropic.com` y nunca reescribir historia | Lo exige el entorno de Claude Code; reescribir commits gastaba tokens. |
| Fondo ambiental (la misma foto desenfocada con FFmpeg) | Llena la pantalla completa sin filtros CSS sobre fotos; lo pidió el revisor en la prueba. |

## Riesgos conocidos
- edge-tts puede dejar de funcionar sin aviso: el respaldo Kokoro entra solo.
- La página de aprobación guarda los vídeos como archivos de la propia página. Con el tiempo conviene borrar los ya publicados (fase 2, con tu permiso).
- Los temas sin fotos de NASA reutilizan imágenes o fondos animados. Hace falta Pexels o diagramas animados (fase 1.5).
