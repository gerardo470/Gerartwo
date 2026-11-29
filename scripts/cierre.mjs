// Cierre de cada ejecución (cero tokens): registro, temas usados, cola, recursos, estado y commit + push.
// Uso: node scripts/cierre.mjs --tipo diaria --sesion <id> --videos <id1,id2> --consumo '<json de get_session.usage>'
//        [--agentes 'guionista=12345,revisor=8000'] [--estado ok|parcial|error|pausa] [--nota "texto"]
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { ruta, leerJSON, escribirJSON, agregarLinea, leerLineas, fechaSV, config } from "./lib/comun.mjs";

const arg = (k, d = "") => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const tipo = arg("--tipo", "diaria");
const videos = arg("--videos").split(",").filter(Boolean);
let consumo = {};
try { consumo = JSON.parse(arg("--consumo", "{}")); } catch { consumo = { error: "consumo ilegible" }; }
const agentes = Object.fromEntries(arg("--agentes").split(",").filter(Boolean).map((p) => { const [k, v] = p.split("="); return [k, Number(v) || 0]; }));
const { presupuesto } = config();
const hoy = fechaSV();

// ---------- Vídeos producidos: catálogo, temas usados, cola y recursos con licencia ----------
const catalogo = leerJSON(ruta("registro/videos.json"), { videos: {} });
const temas = leerJSON(ruta("marketing/temas-usados.json"), { temas: [] });
const cola = leerJSON(ruta("marketing/cola.json"), { ideas: [] });
for (const id of videos) {
  const dir = ruta("trabajo", id);
  const g = leerJSON(path.join(dir, "guion.json"), null);
  if (!g) continue;
  const r = leerJSON(path.join(dir, "resumen.json"), {});
  catalogo.videos[id] = { ...(catalogo.videos[id] || {}), id, titulo: g.titulo, tema: g.tema || g.titulo, formato: g.formato, estilo: g.estilo, voz: r.voz, experimento: g.experimento || null, prueba_ig: !!g.prueba_ig, creado: new Date().toISOString(), estado: "pendiente", duracion_s: r.duracion_s, idea: g.idea_id || null };
  if (!temas.temas.some((t) => t.video === id)) temas.temas.push({ tema: g.tema || g.titulo, angulo: g.angulo || "", video: id, fecha: hoy });
  const idea = cola.ideas.find((i) => i.id === g.idea_id);
  if (idea) { idea.estado = "producido"; idea.video_id = id; }
  for (const rec of leerJSON(path.join(dir, "recursos.json"), { escenas: [] }).escenas.filter((x) => x.archivo && !x.reutilizada)) {
    agregarLinea(ruta("registro/recursos.jsonl"), { id: rec.id, video: id, fecha: hoy, fuente: rec.fuente, titulo: rec.titulo, autor: rec.autor, licencia: rec.licencia, url: rec.url_pagina });
  }
  // Guarda una copia ligera del trabajo (guion, textos, revisión) para auditar; los medios pesados no van al repo
  const arch = ruta("registro/videos", id);
  fs.mkdirSync(arch, { recursive: true });
  for (const f of ["guion.json", "textos.json", "revision.json", "resumen.json", "recursos.json"]) if (fs.existsSync(path.join(dir, f))) fs.copyFileSync(path.join(dir, f), path.join(arch, f));
}
escribirJSON(ruta("registro/videos.json"), catalogo);
escribirJSON(ruta("marketing/temas-usados.json"), temas);
escribirJSON(ruta("marketing/cola.json"), cola);

// ---------- Registro de la ejecución ----------
const tokensAgentes = Object.values(agentes).reduce((a, b) => a + b, 0);
const costo = Number(consumo.cost_usd ?? consumo.costo ?? NaN);
const entrada = {
  fecha: hoy, inicio: leerJSON(ruta("estado/estado.json"), {}).ejecucion?.inicio || null, fin: new Date().toISOString(),
  tipo, sesion: arg("--sesion") || null, estado: arg("--estado", "ok"), videos: videos.length, ids: videos,
  consumo: { costo_equivalente_usd: isNaN(costo) ? null : costo, tokens_entrada: consumo.input_tokens ?? null, tokens_salida: consumo.output_tokens ?? null, cache_lectura: consumo.cache_read_tokens ?? null, cache_escritura: consumo.cache_write_tokens ?? null },
  agentes, tokens_subagentes: tokensAgentes,
  sobre_presupuesto: (!isNaN(costo) && costo > presupuesto.tope_costo_equivalente_por_ejecucion) || tokensAgentes > presupuesto.tope_tokens_subagentes_por_ejecucion,
  nota: arg("--nota") || "",
};
agregarLinea(ruta("registro/ejecuciones.jsonl"), entrada);

// Tabla legible (últimas 30) para ajustar la cantidad de vídeos diarios
const todas = leerLineas(ruta("registro/ejecuciones.jsonl")).slice(-30).reverse();
const filas = todas.map((e) => `| ${e.fecha} | ${e.tipo} | ${e.estado} | ${e.videos} | ${e.consumo?.costo_equivalente_usd ?? "?"} | ${e.tokens_subagentes || 0} | ${Object.entries(e.agentes || {}).map(([k, v]) => `${k} ${Math.round(v / 1000)}k`).join(", ")} | ${(e.nota || "").replace(/\|/g, "/")} |`);
fs.writeFileSync(ruta("registro/ejecuciones.md"), `# Registro de ejecuciones (últimas 30)\n\nCosto equivalente = medida de Claude Code del uso de tu plan (no es dinero cobrado). Tope por ejecución: ${presupuesto.tope_costo_equivalente_por_ejecucion}.\n\n| Fecha | Tipo | Estado | Vídeos | Costo eq. USD | Tokens subagentes | Por agente | Nota |\n|---|---|---|---|---|---|---|---|\n${filas.join("\n")}\n`);

// ---------- Estado: todos a libre ----------
spawnSync("node", [ruta("scripts/estado.mjs"), "--fin"], { stdio: "ignore" });

// ---------- Commit y push (reintenta si falla la red) ----------
const git = (...a) => execFileSync("git", a, { cwd: ruta(), encoding: "utf8" });
let empujado = false;
try {
  git("add", "-A", "registro", "marketing", "estado", "paquetes", "config", ".claude");
  const cambios = git("status", "--porcelain").trim();
  if (cambios) {
    git("-c", "user.name=GERARTWO", "-c", "user.email=gerartwo@users.noreply.github.com", "commit", "-q", "-m", `Ejecución ${tipo} ${hoy}: ${videos.length} vídeo(s) ${entrada.estado}`);
  }
  for (let i = 0; i < 4 && !empujado; i++) {
    try { git("push", "-q", "origin", "HEAD"); empujado = true; } catch {
      try { git("pull", "-q", "--no-rebase", "--no-edit", "origin", git("rev-parse", "--abbrev-ref", "HEAD").trim()); } catch {}
      execFileSync("sleep", [String(2 ** (i + 1))]);
    }
  }
} catch (e) { console.error(String(e.message).slice(0, 300)); }
console.log(JSON.stringify({ ok: true, registrado: true, empujado, sobre_presupuesto: entrada.sobre_presupuesto, costo_equivalente_usd: entrada.consumo.costo_equivalente_usd }));
