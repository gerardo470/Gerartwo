# Oficina: cómo cambiarla

Todo está en el objeto `OFICINA`, al inicio de `pagina/aprobaciones.html` (primer bloque `<script>`). El dibujo es código en `<canvas>`; no hay imágenes ni llamadas externas. La página solo muestra datos: no usa Claude.

## Piezas del objeto

- `mundo`: tamaño del terreno en casillas (`cols` x `filas`), tamaño de casilla `tile`, `pasilloY` (línea por donde caminan) y `banda` (franja de pasillo y zonas comunes).
- `cuartos`: los ocho cuartos de trabajo. Campos: `id`, `nombre`, `agente` (id del agente), `caja: [x, y, ancho, alto]`, `lado` de la puerta (`"s"` sur, `"n"` norte), `puerta` (posición en x), `silla` (dónde se sienta), `ruta` (puntos para ir de la silla a la puerta), `suelo` (dos colores en tablero), `pared` (altura `n` norte y `w` oeste; 0 = sin pared) y `muebles`.
- `comunes`: cocina, sala y patio. Igual que un cuarto, pero con `sitios` (`cafe`, `sofa`, `patio`): puntos donde los agentes descansan.
- `personajes`: por id de agente: `nombre`, `piel`, `pelo`, `ropa`, `pantalon`, `acento` y `accesorio` (`corbata`, `gafas`, `boina`, `auriculares`, `lupa`, `gorra`, `visera`, `gorro`).
- `estados`: color del rombo por estado (trabajando azul, esperando dorado, descansando gris verdoso, error rojo).
- `luz`: pares `[hora, color]` del ciclo de día y noche (hora de El Salvador, UTC-6). `cielo`: fondo.
- `rutina`: minutos por bloque de descanso, velocidad, horas de sueño `[22, 6]`, horas tras las que un estado se considera viejo.
- `energia` y `animo`: números que controlan cuánto bajan o suben.
- `horaForzada`: pon un número (por ejemplo 23) para ver la noche; `null` usa la hora real.

## Coordenadas

Las posiciones de muebles, silla, ruta y sitios son **relativas a la esquina `caja` de su cuarto**, en casillas. Si mueves un cuarto, cambia solo su `caja`. Las puertas de los cuartos de arriba dan al sur y las de abajo al norte; deja libre el pasillo entre la puerta y la silla.

## Muebles disponibles (`t`)

`escritorio` (`c` color, `monitores: 2`), `estante`, `planta`, `sofa`, `tele`, `cafetera`, `nevera`, `mesa`, `lampara` (brilla de noche), `alfombra` (`w`, `d`, `c`), `pizarra`, `servidor`, `buzon`, `trofeo` y `caja` (`w`, `d`, `h`, `c`: una caja cualquiera).

Ejemplo: añadir una planta al estudio de guion:
`{ t: "planta", x: 3.3, y: 0.3 }` dentro de `muebles` del cuarto `guion`.

## Cambiar un personaje o añadir un agente

1. Cambia colores o accesorio en `personajes["id-del-agente"]`.
2. Para un agente nuevo: agrégalo en `scripts/estado.mjs` (lista `AGENTES`), crea su cuarto en `cuartos` con `agente: "id"` y su entrada en `personajes`.

## De dónde salen los datos

- Colección `estado`: documentos `{ agentes: { <id>: { estado, tarea, desde } }, ejecucion, actualizado }`. Se usa el más reciente. Sin ejecución, o con más de 2 horas, todos descansan (rutina con semilla por bloque de tiempo).
- Colección `videos` (últimas 24 h): sube el ánimo cuando se aprueba y lo baja con cambios, descartes y caducados. Cuando un vídeo pasa a `aprobado`, todos celebran.
- Cuando un agente pasa de `trabajando` a otro estado y otro agente empieza a `trabajar`, el primero lleva un documento al cuarto del segundo.
- `scripts/estado-db.mjs` prepara el documento de `estado` (`trabajo/estado-db.json`) e imprime su id; el jefe lo sube con ArtifactData `set` (solo altas nuevas).
