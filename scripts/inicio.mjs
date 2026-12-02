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
// Qué toca hoy según el calendario de config/sistema.yaml (hora de El Salvador); --forzar lo sobrescribe
const DIAS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
const TAREAS = ["curiosidad", "historia", "anuncio", "estrategia"];
const ALIAS = { diaria: "curiosidad", semanal: "estrategia" };
let tarea = forzar ? (ALIAS[forzar] || forzar) : (sistema.calendario?.[DIAS[diaSemanaSV(ahora)]] || (diaSemanaSV(ahora) === 0 ? "estrategia" : "curiosidad"));
if (!TAREAS.includes(tarea)) { console.log(JSON.stringify({ ok: false, error: `tarea desconocida: ${tarea} (usa ${TAREAS.join(", ")})` })); process.exit(1); }
const plan = { ok: true, fecha: hoy, tarea, tipo: tarea === "estrategia" ? "semanal" : "diaria", pausa: false, avisos: [] };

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
const series = leerJSON(ruta("marketing/series.json"), { series: [] });
let seriesCambio = false;
plan.aprobados_nuevos = [];
plan.cambios = [];
plan.caducados = [];
const docs = leerDocs("videos");
const yaEmpaquetados = new Set(leerDocs("paquetes").map((d) => d._id));
const ocupado = (red, fecha) => aprobados.paquetes.some((p) => p.redes?.[red]?.fecha === fecha);
// Primer hueco libre de una red: hoy, o mañana si la hora de hoy ya pasó o falta menos de 2 h
function huecoLibre(red) {
  const hora = sistema.publicacion.horas[red];
  let f = new Date(ahora);
  if (new Date(isoDesdeSV(fechaSV(f), hora)).getTime() - ahora.getTime() < 2 * 3600e3) f = new Date(f.getTime() + 864e5);
  let fecha = fechaSV(f);
  for (let i = 0; i < 60 && ocupado(red, fecha); i++) { f = new Date(f.getTime() + 864e5); fecha = fechaSV(f); }
  return { fecha, hora, programado_iso: isoDesdeSV(fecha, hora) };
}
function asignarHoras(item) {
  const redes = {};
  for (const red of sistema.publicacion.redes) redes[red] = { ...(item.redes?.[red] || {}), ...huecoLibre(red) };
  return redes;
}
for (const d of docs) {
  if (!d._id || d.tipo === "informe") continue;
  const reg = (catalogo.videos[d._id] ||= { id: d._id, titulo: d.titulo, creado: d.creado });
  // Lo que inicio necesita recordar de cada vídeo (tipo, serie, marca, productos)
  if (d.tipo_contenido) Object.assign(reg, { tipo_contenido: d.tipo_contenido, serie: d.serie, parte: d.parte, marca: d.tipo_contenido === "anuncio" ? d.marca : undefined, productos: d.productos });
  if (d.estado === "aprobado" && !reg.aprobado_en && !yaEmpaquetados.has(d._id)) {
    const redes = asignarHoras(d);
    // redes[red] ya lleva los textos (texto, o titulo/descripcion en YouTube); el paquete lleva video.url, portadas y tipo (lo lee publicar-meta.mjs)
    const paquete = { id: d._id, titulo: d.titulo, tipo: d.tipo_contenido || "curiosidad", aprobado_en: d.decidido_en || ahora.toISOString(), video: d.video, portadas: d.portadas, etiqueta_ia: d.etiqueta_ia, prueba_ig: d.prueba_ig, redes, publicado: {} };
    // Una parte de historia aprobada suma a su serie (marketing/series.json)
    if (d.tipo_contenido === "historia" && d.serie) {
      let s = series.series.find((x) => x.id === d.serie);
      if (!s) series.series.push((s = { id: d.serie, titulo: d.titulo_serie || d.serie, estilo: d.estilo, partes_total: d.total_partes || 4, partes_hechas: 0, estado: "en_curso" }));
      s.partes_hechas = Math.max((s.partes_hechas || 0) + 1, 0);
      if (s.partes_hechas >= s.partes_total) s.estado = "terminada";
      seriesCambio = true;
    }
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
// Aprobados que se vencieron sin publicarse (más de 3 h tarde): se reasignan al siguiente hueco libre
plan.reprogramados = [];
const incidenciasNuevas = [];
for (const p of aprobados.paquetes) {
  const tipo = String(p.tipo || "curiosidad").toLowerCase();
  if (!["curiosidad", "historia"].includes(tipo)) continue;
  for (const red of ["instagram", "facebook"]) {
    const cfg = p.redes?.[red];
    if (!cfg?.programado_iso || p.publicado?.[red]) continue;
    // vencido = marcado por publicar-meta, o ya pasaron más de 3 h de la hora programada
    if (!p.vencido?.[red] && ahora.getTime() - new Date(cfg.programado_iso).getTime() <= 3 * 3600e3) continue;
    const h = huecoLibre(red);
    p.redes[red] = { ...cfg, ...h };
    if (p.vencido) { delete p.vencido[red]; if (!Object.keys(p.vencido).length) delete p.vencido; }
    if (p.intentos) delete p.intentos[red];
    plan.reprogramados.push({ id: p.id, red, fecha: h.fecha, hora: h.hora, programado_iso: h.programado_iso });
    incidenciasNuevas.push(`- ${hoy} ${p.id} (${red}): reprogramado para ${h.fecha} ${h.hora} (no se publicó a tiempo)`);
  }
}
if (incidenciasNuevas.length) {
  const f = ruta("paquetes/incidencias.md");
  fs.appendFileSync(f, (fs.existsSync(f) && !fs.readFileSync(f, "utf8").endsWith("\n") ? "\n" : "") + incidenciasNuevas.join("\n") + "\n");
}
escribirJSON(ruta("registro/videos.json"), catalogo);
if (seriesCambio) escribirJSON(ruta("marketing/series.json"), series);
escribirJSON(ruta("paquetes/aprobados.json"), aprobados);
escribirJSON(ruta("trabajo/db-escrituras.json"), escrituras);
plan.escrituras_db = escrituras.length;

// ---------- Presupuesto: ¿cuánto producir hoy? ----------
const ejecuciones = leerLineas(ruta("registro/ejecuciones.jsonl"));
const deHoy = ejecuciones.filter((e) => e.fecha === hoy);
const yaHechos = deHoy.reduce((a, e) => a + (e.videos || 0), 0);
let cupo = Math.max(0, (presupuesto.videos_por_dia || 1) - yaHechos);
if (plan.tarea === "estrategia") {
  cupo = 0; // el día de estrategia no se producen vídeos
  if (deHoy.some((e) => e.tipo === "semanal" && e.estado === "ok")) { plan.tipo = "nada"; plan.motivo = "la estrategia semanal ya se hizo hoy"; }
}
plan.cambios = plan.cambios.slice(0, cupo); // un cambio pedido usa el cupo del día (máx. 1 reintento)
plan.producir_nuevos = Math.max(0, cupo - plan.cambios.length);
// Modelo y esfuerzo de cada agente (el jefe los pasa al lanzar cada subagente)
plan.modelos = Object.fromEntries(Object.entries(presupuesto.modelos || {}).map(([k, m]) => [k, { model: m, effort: presupuesto.esfuerzo?.[k] || "low" }]));
plan.presupuesto = { videos_por_dia: presupuesto.videos_por_dia, ya_hechos_hoy: yaHechos, tope_costo_equivalente: presupuesto.tope_costo_equivalente_por_ejecucion, tope_tokens_subagentes: presupuesto.tope_tokens_subagentes_por_ejecucion, capacidad_ventana_5h_usd_eq: presupuesto.capacidad_ventana_5h_usd_eq || null };
const exp = presupuesto.experimento_modelos || {};
plan.experimento_modelos = { revisor_opus_sombra: !!exp.revisor_opus_sombra && !!exp.hasta && fechaSV() <= String(exp.hasta) };

// ---------- Historia: siguiente parte de la serie en curso, o serie nueva con otro estilo ----------
const estilosH = sistema.historias?.estilos || ["tipografia", "siluetas", "papel", "neon"];
if (plan.tarea === "historia" && plan.producir_nuevos > 0) {
  const enCurso = series.series.find((x) => x.estado === "en_curso" && (x.partes_hechas || 0) < x.partes_total);
  const caducado = (d) => d.estado === "pendiente" && d.caduca && new Date(d.caduca) < ahora;
  const intentos = (sid, parte) => docs.filter((d) => d.serie === sid && d.parte === parte && (d.estado === "descartado" || caducado(d))).length;
  let h;
  if (enCurso) {
    const parte = (enCurso.partes_hechas || 0) + 1;
    h = { nueva: false, serie_id: enCurso.id, parte, total_partes: enCurso.partes_total, titulo_serie: enCurso.titulo, estilo: enCurso.estilo };
    const n = intentos(enCurso.id, parte);
    if (n) { h.intento = n + 1; plan.avisos.push(`la parte ${parte} de «${enCurso.titulo}» no se aprobó antes: se repite con otro intento`); }
    if (docs.some((d) => d.serie === enCurso.id && d.parte === parte && d.estado === "pendiente" && !(d.caduca && new Date(d.caduca) < ahora))) plan.avisos.push(`la parte ${parte} de «${enCurso.titulo}» sigue esperando tu aprobación`);
  } else {
    const ultima = series.series.at(-1);
    const estilo = estilosH[(Math.max(estilosH.indexOf(ultima?.estilo), -1) + 1) % estilosH.length];
    const num = series.series.reduce((m, x) => Math.max(m, Number((String(x.id).match(/(\d+)$/) || [])[1]) || 0), 0) + 1;
    h = { nueva: true, serie_id: "s-" + String(num).padStart(3, "0"), parte: 1, total_partes: sistema.historias?.partes_por_serie || 4, estilo };
  }
  h.video_id = `${hoy}-${h.serie_id}-p${h.parte}${h.intento ? "-i" + h.intento : ""}`;
  plan.historia = h;
}

// ---------- Anuncio: marca alterna, productos menos usados, fotos por descargar ----------
if (plan.tarea === "anuncio" && plan.producir_nuevos > 0) {
  const marcas = sistema.anuncios?.marcas || ["estrato", "chains"];
  const productos = leerDocs("productos").filter((p) => p.marca && p.nombre && p.asset_id);
  const anunciosPrev = Object.values(catalogo.videos).filter((v) => v.tipo_contenido === "anuncio").sort((a, b) => String(a.creado).localeCompare(String(b.creado)));
  const ultimaMarca = anunciosPrev.at(-1)?.marca;
  const i0 = (Math.max(marcas.indexOf(ultimaMarca), -1) + 1) % marcas.length;
  const orden = marcas.map((_, k) => marcas[(i0 + k) % marcas.length]);
  const marca = orden.find((m) => productos.some((p) => String(p.marca).toLowerCase() === m));
  if (marca) {
    const uso = (nombre) => anunciosPrev.reduce((a, v) => a + ((v.productos || []).some((x) => x.nombre === nombre) ? 1 : 0), 0);
    const elegidos = productos.filter((p) => String(p.marca).toLowerCase() === marca)
      .sort((a, b) => uso(a.nombre) - uso(b.nombre) || String(a.subido || "").localeCompare(String(b.subido || ""))).slice(0, 3);
    const video_id = `${hoy}-a-${marca}`;
    const carpeta = `trabajo/${video_id}/fotos`;
    plan.anuncio = {
      marca, video_id,
      productos: elegidos.map((p) => ({ nombre: p.nombre, precio: p.precio || "", inspirado_en: p.inspirado_en || "", asset_id: p.asset_id, foto: `${carpeta}/${p.asset_id}` })),
      descargar: elegidos.map((p) => ({ asset_id: p.asset_id, destino: carpeta })),
    };
    if (marca !== orden[0]) plan.avisos.push(`no hay fotos de ${orden[0]}: el anuncio de hoy es de ${marca}`);
  } else {
    plan.avisos.push("Sube fotos de productos en la pestaña Productos de la página");
    plan.tarea = "curiosidad";
  }
}

// ---------- Siguiente idea, rotando formato y estilo ----------
const cola = leerJSON(ruta("marketing/cola.json"), { ideas: [] });
const producidos = Object.values(catalogo.videos).filter((v) => v.formato).sort((a, b) => String(a.creado).localeCompare(String(b.creado)));
const ult = producidos.slice(-2);
const pendientes = cola.ideas.filter((i) => i.estado === "pendiente");
plan.ideas = [];
const usadosEstilo = ult.map((v) => v.estilo);
const usadosFormato = ult.map((v) => v.formato);
for (let k = 0; plan.tarea === "curiosidad" && k < plan.producir_nuevos && pendientes.length; k++) {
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
if (plan.tarea === "curiosidad" && plan.producir_nuevos > plan.ideas.length) plan.avisos.push("la cola de ideas está vacía: llamar al director-crecimiento en modo ligero");
console.log(JSON.stringify(plan));
