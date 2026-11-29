# Manual de estilo — "Esto funciona así"

Cada agente lee SOLO las secciones que su archivo le indica. El Director de Crecimiento lo mejora cada semana con datos reales (con aprobación de Gerardo).

## Identidad
- Curiosidades originales y verificadas, explicadas con claridad y asombro. Nunca temas repetidos.
- Reconocible en 1 segundo: fondo oscuro, objeto o foto central, subtítulos blancos palabra por palabra con **resaltado azul** (#2e9bff), recuadros con **borde dorado** (#d4af37), barra de progreso dorada, cierre "Esto funciona así".
- Estética: realista y fluida (fotos reales de dominio público con movimiento de cámara lento, luz y profundidad). Nada de generación de pago.

## Voz y ritmo
- Voz IA tipo documental: calmada, segura, con intriga. Motor y voz en `config/sistema.yaml`.
- Fórmula de 3 pasos: **gancho visual** (la escena 1 ya es la pregunta o la imagen sorprendente; sin "hola", sin introducción) → **sincronía total** (lo que se dice = lo que se ve = lo que se lee) → **resolución al final** (el dato que paga la curiosidad; luego "Esto funciona así.").
- 35–55 s, 5–7 escenas, frases de 8–18 palabras. Una idea por escena. Nuevo estímulo cada 3–5 s.
- Español neutro latino, cercano. Cifras redondas y comparaciones con cosas conocidas (canchas de fútbol, volcanes de El Salvador, etc. cuando aplique).

## Formatos
Rotan: nunca el mismo formato dos vídeos seguidos.
- `pregunta`: abre con una pregunta intrigante; responde paso a paso; recuadros `dato` y `numero`.
- `mito`: "Te han dicho que…" → escena con recuadro `mito` → pruebas → recuadro `realidad`.
- `escala`: compara tamaños, tiempos o cifras enormes/diminutas; recuadros `numero` (cuenta animada).
- `proceso`: cómo funciona algo en 3–4 pasos; recuadros `paso` (con `paso: 1, 2, 3`).
- `lista`: top de 3–5 (cuenta atrás, el #1 al final); recuadros `top` con `puesto`.
- `comparativa`: una escena con dos imágenes (`busqueda_imagen` y `busqueda_imagen_b`) y franja VS; recuadro `vs`.
- `que-pasaria`: "¿Qué pasaría si…?"; recuadro `hipotesis` (etiqueta "SI…"), explica la consecuencia paso a paso.
- Sin fotos buenas: escena con `diagrama` (`barras`, `ciclo`, `escala`, `icono`); ver `manual/guion-formato.md`.

## Estilos visuales
Rotan: nunca el mismo estilo dos vídeos seguidos (lo impone `scripts/inicio.mjs`).
- `noir`: marco central con borde dorado y foco de luz. El clásico.
- `documental`: foto a pantalla completa, movimiento lento, tipografía serif, degradado de cine.
- `laboratorio`: rejilla técnica, marcas de esquina, línea de escaneo, fichas "FIG. 01".
- `cosmos`: estrellas en profundidad, objeto circular brillante, dorado cálido.

## Plantillas sí, apariencia de plantilla no
- La plantilla ahorra trabajo técnico; cada vídeo debe sentirse único: ángulo propio, comparación propia, orden de escenas distinto, estilo y formato rotando, portadas distintas por red.
- El revisor siempre responde "¿esto parece producido en serie?". Si es "sí", no pasa.

## Prohibido
- Datos sin fuente o exagerados. Política, religión, tragedias recientes, consejos médicos o financieros.
- Resubir contenido ajeno, usar clips/música/imágenes sin licencia, marcas de agua de otras apps.
- Frases plantilla repetidas ("No vas a creer…", "El dato número 3 te sorprenderá…").
- Clickbait que el vídeo no cumple.
