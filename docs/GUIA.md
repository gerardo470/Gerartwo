# Guía para Gerardo (corta)

## 1. Cómo funciona
Cada madrugada, a las **3:17 a. m.**, una tarea en la nube de Claude despierta al equipo. El jefe lee tus aprobaciones, el guionista escribe con datos verificados, los scripts hacen la voz, las imágenes y el vídeo (HyperFrames), y el revisor lo revisa. El vídeo te queda en tu **página privada de aprobación**. Te llega una notificación al celular. **Nada se publica sin tu aprobación.** Los domingos no hay vídeo: el Director de Crecimiento hace la estrategia y te deja un informe.

## 2. Lo que tienes que hacer tú (una sola vez)
1. **Hacer privado el repositorio** (recomendado): hazlo SOLO después de que el equipo confirme que una ejecución de las 3:17 (con el repositorio ya añadido a las tareas) clonó y guardó bien en GitHub. Entonces: GitHub → `gerardo470/Gerartwo` → Settings → abajo del todo, *Change visibility* → *Private*.
2. **Notificaciones:** en el celular, app de Claude → Ajustes → Notificaciones → actívalas. Así te llega el aviso cuando el equipo termina.
3. **Guarda la página de aprobación** en favoritos o fíjala en Claude: https://claude.ai/artifact/4XkPj23KNNwnMxaDDKgKWy (solo tú puedes abrirla).
4. **Elige la voz principal:** escucha las 4 muestras de `muestras/voces/` y dime cuál. Mientras tanto se usa Álvaro (España) y, en el experimento E1, Rodrigo (El Salvador).
5. **Datos de monetización** (para el Director de Crecimiento): sube capturas del panel de monetización de cada red en la sección **Métricas** de la página (5 minutos).

No necesitas pagar nada ni darme contraseñas. Si algún día hace falta una llave (por ejemplo, la de Pexels, gratis), Claude te muestra un formulario seguro. **Nunca la pegues en el chat.**

## 3. Cómo aprobar desde el celular
1. Toca la notificación o abre la página.
2. En **Por aprobar**, mira el vídeo. Debajo están el texto de cada red (TikTok, Instagram, YouTube, Facebook), la hora sugerida y las fuentes de los datos.
3. Elige un botón:
   - **Aprobar** (o marca varios y usa **Aprobar seleccionados**, para aprobar en lote la tanda de la semana).
   - **Pedir cambios**: escribe qué cambiar; el equipo lo rehace en la siguiente ejecución.
   - **Descartar**.
4. Lo que no apruebes en **48 horas** caduca y no se publica.

## 4. Qué se publica solo y qué va a mano
**Solo:** Instagram y Facebook de "Esto funciona así" (curiosidades e historias ya aprobadas), a las 6:23 p. m. (publica lo programado para 6:30 y 7:00 p. m.). **A mano:** TikTok, YouTube, los anuncios de ESTRATO y Chains (sus cuentas aún no están conectadas; el sistema te deja el aviso en `paquetes/incidencias.md`) y la etiqueta de IA en Meta. Detalles en `docs/GUIA-META.md`.

Para lo que va a mano (3 minutos por vídeo):
En la pestaña **Aprobados**:
1. **Descargar vídeo**: un solo archivo limpio, sin marcas de agua, que sirve para las 4 redes.
2. En cada red, toca **Copiar texto**, pega el texto en la app y usa la **portada** de esa red ("Ver portada").
3. Activa la etiqueta de **contenido de IA / contenido alterado** (la encuentras en las opciones avanzadas de cada app).
4. Si dice **Reel de prueba IG**, en Instagram activa "Reel de prueba" (se muestra primero a gente que no te sigue).
5. **Música:** si quieres, añade música de la biblioteca de la propia app a volumen bajo. Esa música ya tiene licencia de la plataforma.
6. Programa a la **hora sugerida** y no publiques todo de golpe.

## 5. Controles
- **Pausar todo:** botón *Pausar sistema* en la página, o `pausa: "si"` en `config/sistema.yaml`.
- **Más o menos vídeos y gasto:** `config/presupuesto.yaml` (`videos_por_dia`). El registro `registro/ejecuciones.md` muestra cuánto gastó cada ejecución. **Dato real de la prueba:** 1 vídeo ≈ 1 USD "equivalente" de uso de Claude (medida de comparación, no un cobro). Con una semana de datos te propongo si subir a 2 o 3.
- Evita sesiones largas de chat con Opus entre 10 p. m. y 3 a. m.: comparten el límite de 5 h con la tarea de las 3:17.
- **Cambiar la voz:** `config/sistema.yaml` → `voz:` (`motor: kokoro` cambia al respaldo de código abierto con una línea).

## 6. Lo nuevo de la página
- **Productos:** sube aquí las fotos de las piezas de Chains y de los perfumes de ESTRATO (nombre, precio y "inspirado en"). Los jueves el publicista hace un anuncio con ellas.
- **Oficina:** ves a cada agente en su cuarto: trabajando, esperando o descansando, con su energía y su ánimo.
- **Informes:** el domingo llega la estrategia de la semana para que la apruebes.
- **Cosas que necesitan tu computadora:** en `docs/PROMPTS-COMPUTADORA.md` hay prompts listos para pegar en Claude de escritorio con Chrome: acceso al repositorio, conexión con Meta y preparación de la laptop.

## 7. Si algo falla
El último mensaje de la ejecución (el de la notificación) te dice en español sencillo qué pasó y qué hacer. Mientras tanto no se publica nada. También puedes ver qué hace cada agente en `estado/estado.json`.
