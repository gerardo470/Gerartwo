// Archivo de estado: qué hace cada agente en cada momento (base de la futura oficina pixel).
// Uso: node scripts/estado.mjs <agente> <trabajando|esperando|libre|error|pausado> "<tarea>"
//      node scripts/estado.mjs --inicio <tipo>    (abre una ejecución)   |   --fin   (todos a libre)
import { ruta, leerJSON, escribirJSON } from "./lib/comun.mjs";

const F = ruta("estado/estado.json");
const AGENTES = {
  jefe: { nombre: "Jefe", rol: "coordina la ejecución" },
  "director-crecimiento": { nombre: "Director de Crecimiento", rol: "estrategia, tendencias y métricas" },
  guionista: { nombre: "Guionista", rol: "guion, datos verificados y textos por red" },
  "director-video": { nombre: "Director de vídeo", rol: "voz, imágenes, HyperFrames y render" },
  revisor: { nombre: "Revisor", rol: "originalidad, marca, datos y etiqueta IA" },
  publicista: { nombre: "Publicista", rol: "anuncios de Chains SV y ESTRATO (fase 2)" },
  publicador: { nombre: "Publicador", rol: "página de aprobación y paquetes de subida" },
  "analista-metricas": { nombre: "Analista de métricas", rol: "lee capturas y exportaciones (fase 2)" },
};
const ahora = new Date().toISOString();
const e = leerJSON(F, null) || { version: 1, ejecucion: null, agentes: {} };
for (const [k, v] of Object.entries(AGENTES)) e.agentes[k] = { ...v, estado: "libre", tarea: "", desde: ahora, ...(e.agentes[k] || {}) };

const [a, b, ...resto] = process.argv.slice(2);
if (a === "--inicio") {
  e.ejecucion = { tipo: b || "diaria", inicio: ahora, fin: null };
  e.agentes.jefe = { ...e.agentes.jefe, estado: "trabajando", tarea: `ejecución ${b || "diaria"}`, desde: ahora };
} else if (a === "--fin") {
  for (const k of Object.keys(e.agentes)) if (e.agentes[k].estado !== "error") e.agentes[k] = { ...e.agentes[k], estado: "libre", tarea: "", desde: ahora };
  if (e.ejecucion) e.ejecucion.fin = ahora;
} else if (a && AGENTES[a]) {
  e.agentes[a] = { ...e.agentes[a], estado: b || "trabajando", tarea: resto.join(" "), desde: ahora };
} else {
  console.error("uso: estado.mjs <agente> <estado> <tarea> | --inicio <tipo> | --fin");
  process.exit(1);
}
e.actualizado = ahora;
escribirJSON(F, e);
