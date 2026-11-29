// Mide el consumo REAL de Claude de la ejecución actual (cero tokens): suma el uso que Claude Code
// guarda en la transcripción local de la sesión y de cada subagente.
// Uso: node scripts/consumo.mjs   → {"total":{...},"por_modelo":{...},"agentes":{"guionista":tokens,...},"costo_equivalente_usd":n}
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { config } from "./lib/comun.mjs";

const base = path.join(os.homedir(), ".claude/projects");
const todos = fs.existsSync(base) ? fs.readdirSync(base).flatMap((p) => fs.readdirSync(path.join(base, p)).filter((f) => f.endsWith(".jsonl")).map((f) => path.join(base, p, f))) : [];
const principal = todos.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
if (!principal) { console.log(JSON.stringify({ ok: false, error: "no encontré la transcripción de la sesión" })); process.exit(0); }
const subDir = principal.replace(/\.jsonl$/, "/subagents");
const subs = fs.existsSync(subDir) ? fs.readdirSync(subDir).filter((f) => f.endsWith(".jsonl")).map((f) => path.join(subDir, f)) : [];

const ROLES = ["director-crecimiento", "guionista", "director-video", "revisor", "publicista", "publicador", "analista-metricas"];
function leer(f) {
  const vistos = new Set(); const porModelo = {}; let rol = null; let modeloPrimero = null;
  for (const linea of fs.readFileSync(f, "utf8").split("\n")) {
    let d; try { d = JSON.parse(linea); } catch { continue; }
    if (!rol && d.type === "user") { const txt = JSON.stringify(d.message?.content || "").toLowerCase(); rol = ROLES.find((r) => txt.includes(`.claude/agents/${r}.md`) || txt.includes(`eres el ${r.replace("-", " ")}`)) || null; }
    const m = d.message || {}; const u = m.usage;
    if (d.type !== "assistant" || !u || vistos.has(m.id)) continue;
    vistos.add(m.id);
    if (!modeloPrimero && m.model) modeloPrimero = m.model;
    const t = (porModelo[m.model || "?"] ||= { entrada: 0, salida: 0, cache_lectura: 0, cache_escritura: 0 });
    t.entrada += u.input_tokens || 0; t.salida += u.output_tokens || 0;
    t.cache_lectura += u.cache_read_input_tokens || 0; t.cache_escritura += u.cache_creation_input_tokens || 0;
  }
  return { porModelo, rol, modeloPrimero };
}
const { presupuesto } = config();
const precios = presupuesto.precios_referencia || {};
const familia = (m) => (/haiku/.test(m) ? "haiku" : /opus/.test(m) ? "opus" : /sonnet/.test(m) ? "sonnet" : "sonnet");
const costo = (porModelo) => Object.entries(porModelo).reduce((a, [m, t]) => {
  const p = precios[familia(m)] || {};
  return a + (t.entrada * (p.entrada || 0) + t.salida * (p.salida || 0) + t.cache_lectura * (p.cache_lectura || 0) + t.cache_escritura * (p.cache_escritura || 0)) / 1e6;
}, 0);
const tokens = (porModelo) => Object.values(porModelo).reduce((a, t) => a + t.entrada + t.salida + t.cache_escritura, 0);

const total = {}; const agentes = {};
const sumar = (pm) => { for (const [m, t] of Object.entries(pm)) { const x = (total[m] ||= { entrada: 0, salida: 0, cache_lectura: 0, cache_escritura: 0 }); for (const k in t) x[k] += t[k]; } };
const jefe = leer(principal); sumar(jefe.porModelo); agentes.jefe = tokens(jefe.porModelo);
for (const s of subs) { const r = leer(s); sumar(r.porModelo); const k = r.rol || "otro"; const tk = tokens(r.porModelo); agentes[k] = (agentes[k] || 0) + tk; if (r.rol && r.modeloPrimero) { const kk = `${k}@${familia(r.modeloPrimero)}`; agentes[kk] = (agentes[kk] || 0) + tk; } }
const costoEq = Math.round(costo(total) * 100) / 100;
const cap = Number(presupuesto.capacidad_ventana_5h_usd_eq) || 0;
const extra = cap > 0 ? { pct_ventana_5h: Math.round((costoEq / cap) * 1000) / 10, ...(costoEq > 0 ? { ejecuciones_por_ventana: Math.floor(cap / costoEq) } : {}) } : {};
console.log(JSON.stringify({ ok: true, sesion: path.basename(principal, ".jsonl"), por_modelo: total, agentes, tokens_sin_cache: tokens(total), costo_equivalente_usd: costoEq, ...extra }));
