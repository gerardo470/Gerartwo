# GERARTWO — el "segundo yo" de contenido de Gerardo

Un equipo de agentes de Claude que trabaja solo en la nube de madrugada: investiga, escribe, produce vídeos con HyperFrames y los deja listos para que Gerardo los apruebe desde el celular. **Nada se publica sin su aprobación.**

- Guía para Gerardo (qué conectar y cómo aprobar): [`docs/GUIA.md`](docs/GUIA.md)
- Plan de las siguientes fases: [`docs/PLAN-FASES.md`](docs/PLAN-FASES.md)
- Presupuesto (único lugar): [`config/presupuesto.yaml`](config/presupuesto.yaml) · Pausa: [`config/sistema.yaml`](config/sistema.yaml)
- Registro de ejecuciones: [`registro/ejecuciones.md`](registro/ejecuciones.md) · Estado de los agentes: [`estado/estado.json`](estado/estado.json)

## Mapa
| Carpeta | Qué hay |
|---|---|
| `rutinas/` | Lo que hace el jefe cada día y cada domingo |
| `.claude/agents/` | Subagentes (una página cada uno) |
| `manual/` | Manual de estilo, esquema del guion y reglas |
| `marketing/` | Registro del Director de Crecimiento: posicionamiento, monetización, experimentos, ganchos, cola de ideas |
| `plantillas/` | Plantilla HyperFrames vertical con 4 estilos |
| `scripts/` | Todo lo mecánico (voz, imágenes, render, textos por red, registro): cero tokens |
| `pagina/` | Página privada de aprobación |
| `registro/`, `estado/`, `paquetes/` | Lo que pasó, qué hace cada agente y lo aprobado para subir |
| `docs/` | Guía, plan, investigación, recetas de publicación |

## Flujo diario
`verificar-entorno` → leer aprobaciones → `inicio` (plan) → **guionista** (Sonnet) → `producir` (voz + imágenes NASA + HyperFrames + render + portadas, sin tokens) → **revisor** (Sonnet, una revisión visual) → subir a la página → `cierre` (registro + consumo real + commit).
