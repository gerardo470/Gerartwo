# GERARTWO

Equipo de agentes de contenido de Gerardo (El Salvador). Corre solo en la nube de madrugada; Gerardo aprueba desde el celular en una página privada.

- **Tarea programada diaria:** sigue `rutinas/diaria.md` (el domingo, `rutinas/semanal.md`). No improvises otro flujo.
- **Reglas que no se rompen:** `manual/reglas.md`. Nada se publica sin aprobación. Presupuesto de herramientas $0.
- **Presupuesto de Claude:** `config/presupuesto.yaml` (único lugar). Pausa: `config/sistema.yaml` o el botón de la página.
- **Agentes:** `.claude/agents/`. Cada uno lee solo lo que su archivo indica. Los agentes se pasan trabajo en archivos pequeños dentro de `trabajo/<id>/`.
- **Scripts primero:** todo lo mecánico es un script en `scripts/` (cero tokens). No lo hagas a mano.
- **Español sencillo** en todo lo que llegue a Gerardo. Si algo falla o falta una llave: detente, deja todo limpio y explica qué debe hacer.
- Este archivo es corto y estable: no lo edites en las ejecuciones diarias.
