// Copia el modelo y el esfuerzo de config/presupuesto.yaml a cada .claude/agents/*.md (cero tokens).
// Rige desde la siguiente ejecución (los agentes se cargan al iniciar la sesión).
import fs from "node:fs";
import { ruta, config } from "./lib/comun.mjs";

const { presupuesto } = config();
const cambios = [];
for (const [agente, modelo] of Object.entries(presupuesto.modelos || {})) {
  const f = ruta(".claude/agents", `${agente}.md`);
  if (!fs.existsSync(f)) continue;
  let s = fs.readFileSync(f, "utf8");
  const esfuerzo = presupuesto.esfuerzo?.[agente];
  const antes = s;
  s = s.replace(/^model: .*$/m, `model: ${modelo}`);
  if (esfuerzo) s = /^effort: /m.test(s) ? s.replace(/^effort: .*$/m, `effort: ${esfuerzo}`) : s.replace(/^model: .*$/m, `$&\neffort: ${esfuerzo}`);
  if (s !== antes) { fs.writeFileSync(f, s); cambios.push(agente); }
}
console.log(JSON.stringify({ ok: true, actualizados: cambios }));
