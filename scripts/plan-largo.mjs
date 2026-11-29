// Plan de un vídeo largo para YouTube (cero tokens): junta N vídeos aprobados como capítulos.
// Uso:
//   node scripts/plan-largo.mjs --n 6 [--tema "texto"] [--fecha AAAA-MM-DD]   (los N aprobados más recientes con vídeo)
//   node scripts/plan-largo.mjs --ids a,b,c [--tema "texto"]                   (lista exacta, en ese orden)
//   node scripts/plan-largo.mjs --validar largo-AAAA-MM-DD                      (revisa guion-largo.json contra el plan)
// Escribe trabajo/largo-<fecha>/plan.json y guion-largo.plantilla.json. El guionista escribe guion-largo.json (manual/largos.md).
import fs from "node:fs";
import path from "node:path";
import { ruta, leerJSON, escribirJSON, config, fechaSV, fallo, salir } from "./lib/comun.mjs";

const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const palabras = (t = "") => String(t).trim().split(/\s+/).filter(Boolean).length;

if (arg("--validar")) {
  const dir = ruta("trabajo", arg("--validar"));
  const plan = leerJSON(path.join(dir, "plan.json"));
  const g = leerJSON(path.join(dir, "guion-largo.json"), null);
  if (!g) fallo("todavía no existe guion-largo.json en " + dir);
  const errores = [], avisos = [];
  for (const k of ["titulo", "descripcion", "intro", "puentes", "cierre"]) if (!g[k]) errores.push(`falta ${k}`);
  const wi = palabras(g.intro?.narracion);
  if (wi < 38 || wi > 70) errores.push(`la intro tiene ${wi} palabras (15–25 s: entre 38 y 70)`);
  for (const c of plan.capitulos) {
    const p = (g.puentes || []).find((x) => x.capitulo_id === c.id);
    if (!p) { errores.push(`falta el puente del capítulo ${c.id}`); continue; }
    const w = palabras(p.narracion);
    if (w < 12 || w > 30) errores.push(`el puente de ${c.id} tiene ${w} palabras (5–10 s: entre 12 y 30)`);
    if (c.narracion_original && p.narracion.trim() === c.narracion_original.trim()) errores.push(`el puente de ${c.id} copia la narración del capítulo: debe ser comentario nuevo`);
  }
  if (!g.cierre?.narracion || !g.cierre?.cta) errores.push("el cierre necesita narracion y cta");
  if (!/voz (sintética|IA)|IA/.test(g.descripcion || "")) avisos.push("la descripción no menciona la voz IA (el montaje la añade)");
  salir({ ok: !errores.length, errores, avisos }, errores.length ? 1 : 0);
}

const archivoAprobados = ruta("paquetes/aprobados.json");
const datosAprobados = leerJSON(archivoAprobados, { paquetes: [] });
const aprobados = datosAprobados.paquetes || [];
// --contar: cuántos aprobados con vídeo aún no entran en ningún largo (trabajo/ no viaja a GitHub: la marca `largo` queda en aprobados.json)
if (process.argv.includes("--contar")) salir({ ok: true, disponibles: aprobados.filter((p) => p.video?.url && !p.largo).length });
const fecha = arg("--fecha") || fechaSV();
const idPlan = `largo-${fecha}`;
const dir = ruta("trabajo", idPlan);

const info = (id) => {
  const p = aprobados.find((x) => x.id === id);
  const item = leerJSON(ruta("trabajo", id, "item.json"), null);
  const guion = leerJSON(ruta("trabajo", id, "guion.json"), null);
  const base = p || item;
  if (!base && !guion) return null;
  const narracion = guion?.escenas ? guion.escenas.map((e) => e.narracion).join(" ") : null;
  return { id, titulo: base?.titulo || guion?.titulo || id, video_asset: base?.video?.url || null, duracion_s: base?.duracion_s || null, narracion_original: narracion };
};

let ids;
if (arg("--ids")) ids = arg("--ids").split(",").map((s) => s.trim()).filter(Boolean);
else {
  const n = Number(arg("--n") || 6);
  const usados = new Set();
  for (const d of fs.existsSync(ruta("trabajo")) ? fs.readdirSync(ruta("trabajo")) : []) {
    const pl = leerJSON(ruta("trabajo", d, "plan.json"), null);
    if (d.startsWith("largo-") && d !== idPlan && pl) pl.capitulos?.forEach((c) => usados.add(c.id));
  }
  ids = aprobados.filter((p) => p.video?.url && !p.largo && !usados.has(p.id)).slice(-n).map((p) => p.id);
}
if (!ids.length) fallo("no hay vídeos aprobados con vídeo para armar un largo", "Usa --ids a,b,c o espera a tener aprobados.");
const capitulos = [];
for (const id of ids) {
  const c = info(id);
  if (!c) fallo(`no conozco el vídeo ${id} (ni en aprobados.json ni en trabajo/)`);
  capitulos.push({ n: capitulos.length + 1, ...c, archivo: `${id}.mp4` });
}
const { sistema } = config();
const plan = {
  id: idPlan, fecha, tema: arg("--tema") || "", estado: "esperando_guion",
  capitulos,
  guion_largo: "guion-largo.json",
  voz: { motor: sistema.voz.motor, voz: sistema.voz.voz },
  duracion_estimada_min: Math.round((capitulos.reduce((a, c) => a + (c.duracion_s || 45), 0) + 25 + capitulos.length * 8 + 15) / 6) / 10,
  instrucciones: "El guionista escribe trabajo/" + idPlan + "/guion-largo.json (esquema en manual/largos.md). En la laptop: descargar los vídeos a trabajo/" + idPlan + "/videos/<id>.mp4 y correr node scripts/montar-largo.mjs " + idPlan,
};
escribirJSON(path.join(dir, "plan.json"), plan);
for (const c of capitulos) { const p = aprobados.find((x) => x.id === c.id); if (p) p.largo = idPlan; }
escribirJSON(archivoAprobados, datosAprobados);
escribirJSON(path.join(dir, "guion-largo.plantilla.json"), {
  titulo: "Título buscable del episodio (≤ 70 caracteres)",
  descripcion: "2–3 líneas sobre qué ve el espectador. Los capítulos con tiempos los añade el montaje.",
  hashtags: ["curiosidades"],
  intro: { narracion: "15–25 s (40–65 palabras): qué verás y por qué importa, sin repetir los vídeos", texto_pantalla: "Título corto" },
  puentes: capitulos.map((c) => ({ capitulo_id: c.id, narracion: `5–10 s (14–26 palabras): comentario NUEVO que conecta con «${c.titulo}»` })),
  cierre: { narracion: "5–10 s de cierre con resumen propio", cta: "Suscríbete y dime en comentarios…" },
});
salir({ ok: true, plan: `trabajo/${idPlan}/plan.json`, capitulos: capitulos.map((c) => ({ id: c.id, titulo: c.titulo, video_asset: c.video_asset })), siguiente: "guionista escribe guion-largo.json; laptop descarga los vídeos y monta" });
