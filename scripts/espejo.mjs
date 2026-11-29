// Espejo del estado del sistema en la página de aprobación (cero tokens).
// Sirve para no perder nada si la sesión programada no puede subir a GitHub.
//   node scripts/espejo.mjs exportar   → trabajo/espejo.json  (el jefe lo sube a control/espejo-<marca>)
//   node scripts/espejo.mjs restaurar  → aplica el espejo más nuevo de trabajo/db/control/ si es más reciente que el último commit
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ruta, escribirJSON, leerJSON } from "./lib/comun.mjs";

const ARCHIVOS = [
  "registro/ejecuciones.jsonl", "registro/experimento-modelos.jsonl", "registro/videos.json", "registro/recursos.jsonl",
  "marketing/cola.json", "marketing/temas-usados.json", "marketing/series.json",
  "marketing/experimentos.md", "marketing/ganchos.md", "marketing/no-funciono.md",
  "paquetes/aprobados.json", "paquetes/incidencias.md", "estado/estado.json",
];
const CARPETAS = ["marketing/informes", "metricas"]; // solo archivos de texto pequeños
const modo = process.argv[2];

if (modo === "exportar") {
  const archivos = {};
  for (const f of ARCHIVOS) if (fs.existsSync(ruta(f))) archivos[f] = fs.readFileSync(ruta(f), "utf8");
  for (const c of CARPETAS) {
    if (!fs.existsSync(ruta(c))) continue;
    for (const f of fs.readdirSync(ruta(c))) {
      const p = path.join(c, f);
      if (/\.(md|json|jsonl)$/.test(f) && fs.statSync(ruta(p)).size < 200_000) archivos[p] = fs.readFileSync(ruta(p), "utf8");
    }
  }
  const marca = new Date().toISOString();
  const doc_id = "espejo-" + marca.replace(/[:.]/g, "-");
  escribirJSON(ruta("trabajo/espejo.json"), { tipo: "espejo", creado: marca, archivos });
  console.log(JSON.stringify({ ok: true, doc_id, archivo: "trabajo/espejo.json", n: Object.keys(archivos).length }));
} else if (modo === "restaurar") {
  const dir = ruta("trabajo/db/control");
  const espejos = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.startsWith("espejo-") && f.endsWith(".json")).map((f) => leerJSON(path.join(dir, f))).filter((d) => d.creado && d.archivos) : [];
  if (!espejos.length) { console.log(JSON.stringify({ ok: true, restaurado: false, motivo: "no hay espejos" })); process.exit(0); }
  const ultimo = espejos.sort((a, b) => b.creado.localeCompare(a.creado))[0];
  let commit = "1970-01-01T00:00:00Z";
  try { commit = execFileSync("git", ["log", "-1", "--format=%cI"], { cwd: ruta(), encoding: "utf8" }).trim(); } catch {}
  if (new Date(ultimo.creado) <= new Date(commit)) { console.log(JSON.stringify({ ok: true, restaurado: false, motivo: "GitHub ya tiene lo más nuevo" })); process.exit(0); }
  for (const [f, contenido] of Object.entries(ultimo.archivos)) {
    if (f.includes("..") || path.isAbsolute(f)) continue;
    fs.mkdirSync(path.dirname(ruta(f)), { recursive: true });
    fs.writeFileSync(ruta(f), contenido);
  }
  console.log(JSON.stringify({ ok: true, restaurado: true, desde: ultimo.creado, archivos: Object.keys(ultimo.archivos).length }));
} else {
  console.log("uso: node scripts/espejo.mjs exportar|restaurar");
  process.exit(1);
}
