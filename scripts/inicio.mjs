// Arranque de cada ejecución (cero tokens): pausa, presupuesto, aprobaciones, caducados y plan del día.
// Antes: el jefe guarda la base de datos de la página con ArtifactData list (out_dir trabajo/db).
// Uso: node scripts/inicio.mjs            → imprime el plan en JSON y escribe trabajo/db-escrituras.json
import fs from "node:fs";
import path from "node:path";
import { ruta, leerJSON, escribirJSON, config, fechaSV, diaSemanaSV, isoDesdeSV, leerLineas } from "./lib/comun.mjs";

const { sistema, presupuesto } = config();
const ahora = new Date();
const hoy = fechaSV(ahora);
const forzar = process.argv.includes("--forzar") ? process.argv[process.argv.indexOf("--forzar") + 1] : null;
const plan = { ok: true, fecha: hoy, tipo: forzar || (diaSemanaSV(ahora) === 0 ? "semanal" : "diaria"), pausa: false, avisos: [] };

// ---------- Pausa (archivo de config o botón de la página) ----------
// Cada documento queda en trabajo/db/<colección>/<doc_id>.json (solo los datos)
const leerDocs = (col) => {
  const d = ruta("trabajo/db", col);
  return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith(".json")).map((f) => ({ ...leerJSON(path.join(d, f)), _id: f.slice(0, -5) })) : [];
};
const datosControl = leerDocs("control").find((d) => d._id === "sistema") || {};
if (String(sistema.pausa).toLowerCase() === "si" || String(sistema.pausa).toLowerCase() === "sí" || datosControl.pausa === true) {
  plan.pausa = true;
  plan.motivo = datosControl.pausa === true ? "pausado desde la página de aprobación" : "pausa: si en config/sistema.yaml";
  console.log(JSON.stringify(plan));
  process.exit(0);
}
if (!fs.existsSync(ruta("trabajo/db"))) plan.avisos.push("no se leyó la base de la página (trabajo/db): no se sincronizan aprobaciones hoy");

// ---------- Aprobaciones: aprobados, cambios, descartados, caducados ----------
const catalogo = leerJSON(ruta("registro/videos.json"), { videos: {} });
const aprobados = leerJSON(ruta("paquetes/aprobados.json"), { paquetes: [] });
const escrituras = [];
plan.aprobados_nuevos = [];
plan.cambios = [];
plan.caducados = [];
const docs = leerDocs("videos");
const yaEmpaquetados = new Set(leerDocs("paquetes").map((d) => d._id));
const ocupado = (red, fecha) => aprobados.paquetes.some((p) => p.redes?.[red]?.fecha === fecha);
function asignarHoras(item) {
  const redes = {};
  for (const red of sistema.publicacion.redes) {
    const hora = sistema.publicacion.horas[red];
    let f = new Date(ahora);
    // primer día libre a partir de hoy (si la hora de hoy ya pasó o está a menos de 2 h, desde mañana)
    if (new Date(isoDesdeSV(fechaSV(f), hora)).getTime() - ahora.getTime() < 2 * 3600e3) f = new Date(f.getTime() + 864e5);
    let fecha = fechaSV(f);
    for (let i = 0; i < 60 && ocupado(red, fecha); i++) { f = new Date(f.getTime() + 864e5); fecha = fechaSV(f); }
    redes[red] = { ...(item.redes?.[red] || {}), fecha, hora, programado_iso: isoDesdeSV(fecha, hora) };
  }
  return redes;
}
for (const d of docs) {
  if (!d._id || d.tipo === "informe") continue;
  const reg = (catalogo.videos[d._id] ||= { id: d._id, titulo: d.titulo, creado: d.creado });
  if (d.estado === "aprobado" && !reg.aprobado_en && !yaEmpaquetados.has(d._id)) {
    const redes = asignarHoras(d);
    const paquete = { id: d._id, titulo: d.titulo, aprobado_en: d.decidido_en || ahora.toISOString(), video: d.video, portadas: d.portadas, etiqueta_ia: d.etiqueta_ia, prueba_ig: d.prueba_ig, redes, publicado: {} };
    aprobados.paquetes.push(paquete);
    reg.estado = "aprobado"; reg.aprobado_en = paquete.aprobado_en;
    plan.aprobados_nuevos.push(d._id);
    // Solo se CREAN documentos nuevos (nunca se edita lo que Gerardo tocó): colección "paquetes"
    escrituras.push({ op: "set", collection: "paquetes", doc_id: d._id, data: { id: d._id, listo: true, creado: ahora.toISOString(), redes: Object.fromEntries(Object.entries(redes).map(([r, v]) => [r, { fecha: v.fecha, hora: v.hora }])) } });
  } else if (d.estado === "cambios" && !reg.cambios_atendidos?.includes(d.decidido_en)) {
    plan.cambios.push({ id: d._id, nota: d.nota || "", tema: d.tema, decidido_en: d.decidido_en, nuevo_id: d._id.replace(/-v\d+$/, "") + "-v" + ((Number((d._id.match(/-v(\d+)$/) || [])[1]) || 1) + 1) });
    reg.estado = "cambios";
  } else if (d.estado === "descartado") {
    reg.estado = "descartado";
  } else if (d.estado === "pendiente" && d.caduca && new Date(d.caduca) < ahora) {
    plan.caducados.push(d._id); // la página ya lo muestra como caducado; aquí solo se registra
    reg.estado = "caducado";
  }
}
escribirJSON(ruta("registro/videos.json"), catalogo);
escribirJSON(ruta("paquetes/aprobados.json"), aprobados);
escribirJSON(ruta("trabajo/db-escrituras.json"), escrituras);
plan.escrituras_db = escrituras.length;

// ---------- Presupuesto: ¿cuánto producir hoy? ----------
const ejecuciones = leerLineas(ruta("registro/ejecuciones.jsonl"));
const deHoy = ejecuciones.filter((e) => e.fecha === hoy);
const yaHechos = deHoy.reduce((a, e) => a + (e.videos || 0), 0);
let cupo = Math.max(0, (presupuesto.videos_por_dia || 1) - yaHechos);
if (plan.tipo === "semanal") {
  cupo = 0; // el domingo se dedica a la estrategia semanal
  if (deHoy.some((e) => e.tipo === "semanal" && e.estado === "ok")) { plan.tipo = "nada"; plan.motivo = "la estrategia semanal ya se hizo hoy"; }
}
plan.cambios = plan.cambios.slice(0, cupo); // un cambio pedido usa el cupo del día (máx. 1 reintento)
plan.producir_nuevos = Math.max(0, cupo - plan.cambios.length);
// Modelo y esfuerzo de cada agente (el jefe los pasa al lanzar cada subagente)
plan.modelos = Object.fromEntries(Object.entries(presupuesto.modelos || {}).map(([k, m]) => [k, { model: m, effort: presupuesto.esfuerzo?.[k] || "low" }]));
plan.presupuesto = { videos_por_dia: presupuesto.videos_por_dia, ya_hechos_hoy: yaHechos, tope_costo_equivalente: presupuesto.tope_costo_equivalente_por_ejecucion, tope_tokens_subagentes: presupuesto.tope_tokens_subagentes_por_ejecucion };

// ---------- Siguiente idea, rotando formato y estilo ----------
const cola = leerJSON(ruta("marketing/cola.json"), { ideas: [] });
const producidos = Object.values(catalogo.videos).filter((v) => v.formato).sort((a, b) => String(a.creado).localeCompare(String(b.creado)));
const ult = producidos.slice(-2);
const pendientes = cola.ideas.filter((i) => i.estado === "pendiente");
plan.ideas = [];
const usadosEstilo = ult.map((v) => v.estilo);
const usadosFormato = ult.map((v) => v.formato);
for (let k = 0; k < plan.producir_nuevos && pendientes.length; k++) {
  let idx = pendientes.findIndex((i) => !usadosFormato.includes(i.formato) && !usadosEstilo.includes(i.estilo));
  if (idx < 0) idx = pendientes.findIndex((i) => i.formato !== usadosFormato.at(-1));
  if (idx < 0) idx = 0;
  const idea = { ...pendientes.splice(idx, 1)[0] };
  if (usadosEstilo.includes(idea.estilo)) idea.estilo = sistema.produccion.estilos.find((e) => !usadosEstilo.includes(e));
  if (idea.experimento === "E1-voz") {
    const n = producidos.filter((v) => v.experimento === "E1-voz").length;
    idea.voz = n % 2 === 0 ? sistema.voz.experimento_E1.a : sistema.voz.experimento_E1.b;
  }
  idea.video_id = `${hoy}-${idea.id}`;
  usadosEstilo.push(idea.estilo); usadosFormato.push(idea.formato);
  plan.ideas.push(idea);
}
plan.cola_restante = pendientes.length;
if (plan.producir_nuevos > plan.ideas.length) plan.avisos.push("la cola de ideas está vacía: llamar al director-crecimiento en modo ligero");
console.log(JSON.stringify(plan));
