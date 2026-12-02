// Producción completa de un vídeo de curiosidades SIN gastar tokens:
// voz → imágenes → composición → check → render → archivo final ≤ peso máx → portadas → hoja de contacto → textos por red.
// Uso: node scripts/producir.mjs <id>    (lee trabajo/<id>/guion.json)
// Opciones: --desde render   (rehace solo desde ese paso: voz|imagenes|generar|render)
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { ruta, leerJSON, escribirJSON, config, fallo } from "./lib/comun.mjs";

const id = process.argv[2];
if (!id) fallo("falta el id del vídeo: node scripts/producir.mjs <id>");
const desde = process.argv.includes("--desde") ? process.argv[process.argv.indexOf("--desde") + 1] : "voz";
const PASOS = ["voz", "imagenes", "generar", "render"];
const hacer = (p) => PASOS.indexOf(p) >= PASOS.indexOf(desde);
const dir = ruta("trabajo", id);
const { sistema } = config();
const t0 = Date.now();
const estado = (tarea) => spawnSync("node", [ruta("scripts/estado.mjs"), "director-video", "trabajando", tarea], { stdio: "ignore" });

// ---------- 0. Validar el guion ----------
const guion = leerJSON(path.join(dir, "guion.json"));
const esHistoria = guion.tipo === "historia";
const esAnuncio = guion.tipo === "anuncio";
const AMBIENTES = ["ciudad", "bosque", "habitacion", "carretera"];
const ESTILOS_HISTORIA = ["tipografia", "siluetas", "papel", "neon"];
if (esHistoria) {
  const faltan = ["serie_id", "parte", "total_partes", "titulo_serie", "estilo", "gancho_pantalla", "escenas", "cliffhanger", "redes"].filter((k) => !guion[k] && guion[k] !== 0);
  if (faltan.length) fallo(`la historia no tiene: ${faltan.join(", ")}`);
  if (!ESTILOS_HISTORIA.includes(guion.estilo)) fallo(`estilo de historia inválido: ${guion.estilo} (usa ${ESTILOS_HISTORIA.join(", ")})`);
  if (!(guion.total_partes >= 3 && guion.total_partes <= 5)) fallo("una serie lleva de 3 a 5 partes (total_partes)");
  if (!(guion.parte >= 1 && guion.parte <= guion.total_partes)) fallo("parte debe estar entre 1 y total_partes");
  if (!Array.isArray(guion.escenas) || guion.escenas.length < 4 || guion.escenas.length > 10) fallo(`la historia debe tener de 4 a 10 escenas (tiene ${guion.escenas?.length})`);
  if (guion.escenas.some((e) => !e.narracion)) fallo("hay escenas sin narración");
  if (guion.escenas.some((e) => !AMBIENTES.includes(e.ambiente))) fallo(`cada escena necesita ambiente: ${AMBIENTES.join(" | ")}`);
  guion.titulo = guion.titulo || `${guion.titulo_serie} · Parte ${guion.parte}`;
  guion.formato = guion.formato || "historia";
} else if (esAnuncio) {
  // Anuncio de producto (manual/anuncios.md): generar.mjs de la plantilla revisa las reglas de marca y texto
  const faltan = ["marca", "productos", "escenas", "redes"].filter((k) => !guion[k]);
  if (faltan.length) fallo(`el anuncio no tiene: ${faltan.join(", ")}`);
  if (!Array.isArray(guion.productos) || !guion.productos.length) fallo("el anuncio no tiene productos");
  if (!Array.isArray(guion.escenas) || guion.escenas.length < 4 || guion.escenas.length > 6) fallo(`el anuncio debe tener de 4 a 6 escenas (tiene ${guion.escenas?.length})`);
  if (guion.escenas.some((e) => !e.narracion)) fallo("hay escenas sin narración");
  guion.marca = String(guion.marca).toLowerCase().replace(/\s*sv$/, "").trim();
  guion.titulo = guion.titulo || `${guion.marca} · ${guion.productos[0].nombre}`;
  guion.formato = guion.formato || "anuncio";
  guion.estilo = guion.estilo || guion.marca;
  // Fotos: el jefe las descargó en trabajo/<id>/fotos (descargar[] del plan); aquí se localiza cada archivo (con su extensión)
  const carpetaFotos = path.join(dir, "fotos");
  const archivosFotos = fs.existsSync(carpetaFotos) ? fs.readdirSync(carpetaFotos) : [];
  for (const p of guion.productos) {
    const base = path.basename(String(p.foto || p.asset_id || "")).replace(/\.[a-z0-9]+$/i, "");
    const directo = p.foto && [path.resolve(p.foto), ruta(p.foto), path.join(dir, p.foto), ruta("assets/productos", p.foto)].find((x) => fs.existsSync(x) && fs.statSync(x).isFile());
    const hallado = directo || (base && archivosFotos.map((f) => path.join(carpetaFotos, f)).find((f) => path.basename(f).replace(/\.[a-z0-9]+$/i, "") === base || path.basename(f).startsWith(base)));
    if (!hallado) fallo(`falta la foto de «${p.nombre}»: descárgala con Artifact read (descargar[] del plan) en trabajo/${id}/fotos`);
    p.foto = hallado;
  }
  fs.writeFileSync(path.join(dir, "guion.json"), JSON.stringify(guion, null, 1) + "\n");
} else {
  const faltan = ["titulo", "formato", "estilo", "gancho_pantalla", "escenas", "redes", "datos"].filter((k) => !guion[k]);
  if (faltan.length) fallo(`el guion no tiene: ${faltan.join(", ")}`);
  if (guion.escenas.length < 4 || guion.escenas.length > 9) fallo(`el guion debe tener de 4 a 9 escenas (tiene ${guion.escenas.length})`);
  if (guion.escenas.some((e) => !e.narracion)) fallo("hay escenas sin narración");
  if (!Array.isArray(guion.datos) || guion.datos.some((d) => !/^https?:\/\//.test(d.fuente || ""))) fallo("cada dato del guion necesita una fuente con URL");
}
guion.id = id;

function correr(cmd, args, etiqueta, opciones = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 15 * 60e3, ...opciones });
  if (r.status !== 0) {
    // El detalle útil: la línea JSON de error del script, o las últimas líneas de stderr
    const json = (r.stdout || "").split("\n").filter((l) => l.startsWith("{") && l.includes('"ok": false') || l.includes('"ok":false')).pop();
    const ultimas = (r.stderr || String(r.error || "")).split("\n").filter(Boolean).slice(-4).join(" | ");
    fallo(`falló el paso "${etiqueta}"`, (json || ultimas || r.stdout || "").slice(0, 600));
  }
  return r.stdout;
}
const ultimaLineaJSON = (s) => JSON.parse(s.trim().split("\n").filter((l) => l.startsWith("{")).pop());

// ---------- 1. Voz ----------
let infoVoz;
if (hacer("voz")) {
  estado(`voz: ${guion.titulo}`);
  const v = sistema.voz;
  const motor = guion.motor_voz || v.motor;
  const voz = guion.voz || (esAnuncio && motor === "edge" ? "es-MX-JorgeNeural" : v.voz);
  infoVoz = ultimaLineaJSON(correr("python3", [ruta("scripts/voz.py"), dir, "--motor", motor, "--voz", voz, `--velocidad=${v.velocidad}`, "--respaldo", v.respaldo, "--voz-respaldo", v.voz_respaldo], "voz"));
}
const tiempos = leerJSON(path.join(dir, "voz/tiempos.json"));
if (esHistoria && (tiempos.duracion < 43 || tiempos.duracion > 76)) fallo(`la parte dura ${Math.round(tiempos.duracion)} s de voz; debe estar entre 45 y 75 s. Ajusta la narración del guion`);

// ---------- 2. Imágenes libres ----------
let infoImg;
if (hacer("imagenes") && !esHistoria && !esAnuncio) {
  estado(`imágenes: ${guion.titulo}`);
  fs.rmSync(path.join(dir, "proyecto"), { recursive: true, force: true });
  infoImg = ultimaLineaJSON(correr("node", [ruta("scripts/imagenes.mjs"), dir], "imágenes"));
}

// ---------- 3. Composición HyperFrames + check ----------
let avisosCheck = 0;
if (hacer("generar")) {
  estado(`composición: ${guion.titulo}`);
  correr("node", [ruta(esHistoria ? "plantillas/historia-vertical/generar.mjs" : esAnuncio ? "plantillas/producto-vertical/generar.mjs" : "plantillas/curiosidad-vertical/generar.mjs"), dir], "plantilla");
  const r = spawnSync("npx", ["hyperframes", "check", "--json"], { cwd: path.join(dir, "proyecto"), encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 10 * 60e3 });
  let errores = [];
  try {
    const d = JSON.parse(r.stdout);
    const recorrer = (x) => {
      if (Array.isArray(x)) return x.forEach(recorrer);
      if (x && typeof x === "object") {
        if (x.severity === "error") errores.push(`${x.code || x.rule}${x.selector ? " " + x.selector : ""}${x.time != null ? " @" + x.time + "s" : ""}: ${(x.message || "").slice(0, 120)}`);
        if (x.severity === "warning") avisosCheck++;
        Object.values(x).forEach(recorrer);
      }
    };
    recorrer(d);
  } catch { errores.push("check no devolvió JSON: " + (r.stderr || "").slice(-200)); }
  if (errores.length) fallo(`la composición tiene ${errores.length} error(es) de check`, errores.slice(0, 5).join(" | "));
}

// ---------- 4. Render + archivo final ----------
if (hacer("render")) {
  estado(`render: ${guion.titulo}`);
  correr("npx", ["hyperframes", "render", "-o", path.join(dir, "render.mp4"), "--quality", "standard", "--quiet"], "render", { cwd: path.join(dir, "proyecto") });
}
const dur = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(dir, "render.mp4")]).toString());
// Un solo archivo limpio (sin marcas de agua) que sirve para aprobar y para subir a todas las redes.
const pesoMax = (sistema.produccion?.peso_max_mb || 14) * 1e6;
let kbps = Math.floor((pesoMax * 8) / dur / 1000) - 160;
const final = path.join(dir, "final.mp4");
for (let intento = 0; intento < 3; intento++) {
  correr("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(dir, "render.mp4"), "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-maxrate", `${kbps}k`, "-bufsize", `${kbps * 2}k`, "-pix_fmt", "yuv420p", "-profile:v", "high", "-r", "30", "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-movflags", "+faststart", final], "compresión");
  if (fs.statSync(final).size <= pesoMax) break;
  kbps = Math.floor(kbps * 0.8);
}

// ---------- 5. Portadas por red y hoja de contacto (una sola revisión visual) ----------
estado(`portadas: ${guion.titulo}`);
let infoPortadas;
if (esHistoria || esAnuncio) {
  // Un fotograma es la portada (historia: la tarjeta de inicio, 0,4 s; anuncio: el primer producto, 1 s); el hueco de la cuadrícula de Instagram es un recorte 4:5
  for (const red of ["tiktok", "instagram", "youtube", "facebook"]) correr("ffmpeg", ["-y", "-loglevel", "error", "-ss", esAnuncio ? "1" : "0.4", "-i", final, "-frames:v", "1", "-q:v", "3", path.join(dir, `portada-${red}.jpg`)], "portada");
  correr("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(dir, "portada-instagram.jpg"), "-vf", "crop=1080:1350:0:285", "-q:v", "3", path.join(dir, "portada-instagram-cuadricula.jpg")], "portada");
  infoPortadas = { motor: "fotograma" };
} else infoPortadas = ultimaLineaJSON(correr("node", [ruta("scripts/portadas.mjs"), dir], "portadas"));
correr("ffmpeg", ["-y", "-loglevel", "error", "-i", final, "-vf", `fps=8/${dur},scale=270:480,tile=4x2:padding=6:color=0x222222`, "-frames:v", "1", "-q:v", "3", path.join(dir, "hoja.jpg")], "hoja de contacto");

// ---------- 6. Textos por red (adaptados por el guionista; aquí solo se arman) ----------
const recursos = leerJSON(path.join(dir, "recursos.json"), { escenas: [] });
const creditos = [...new Map(recursos.escenas.filter((r) => r.archivo && !r.reutilizada).map((r) => [r.id, r])).values()];
const lineaCreditos = creditos.length ? "Imágenes: " + [...new Set(creditos.map((c) => `${c.credito_corto} (${c.licencia.startsWith("Dominio") ? "dominio público" : c.licencia})`))].join(", ") + "." : "";
const avisoFiccion = "Historia de ficción narrada con voz IA.";
const avisoLegalMarca = esAnuncio ? (guion.marca === "estrato" ? "Perfumes inspirados en fragancias conocidas (notas similares). No son originales ni de esas marcas." : (guion.aviso || "")) : "";
const avisoIA = esAnuncio ? "Narración con voz sintética (IA)." : esHistoria ? avisoFiccion : "Narración con voz sintética (IA). Guion e investigación propios.";
const textos = {};
const hashtags = (lista = []) => lista.map((h) => (h.startsWith("#") ? h : "#" + h)).join(" ");
for (const red of sistema.publicacion.redes) {
  const r = guion.redes[red] || {};
  const base = { red, etiqueta_ia: !!sistema.publicacion.etiqueta_ia, prueba_ig: red === "instagram" && !!guion.prueba_ig, portada: `portada-${red}.jpg`, hora_sugerida: sistema.publicacion.horas[red] };
  if (red === "youtube") {
    textos[red] = { ...base, titulo: (r.titulo || guion.titulo).slice(0, 100), descripcion: [r.descripcion || r.texto || "", "", hashtags(r.hashtags), "", esAnuncio ? avisoLegalMarca : lineaCreditos, avisoIA].join("\n").trim() };
  } else {
    textos[red] = { ...base, texto: [r.texto || "", "", hashtags(r.hashtags), "", esAnuncio ? [avisoLegalMarca, avisoIA].filter(Boolean).join(" ") : esHistoria ? avisoFiccion : red === "tiktok" ? "" : lineaCreditos].join("\n").replace(/\n{3,}/g, "\n\n").trim() };
  }
}
escribirJSON(path.join(dir, "textos.json"), textos);

const resumen = {
  ok: true, id, titulo: guion.titulo, formato: guion.formato, estilo: guion.estilo,
  duracion_s: Math.round(dur * 10) / 10, peso_mb: Math.round(fs.statSync(final).size / 1e5) / 10,
  voz: tiempos.voz, motor_voz: tiempos.motor, aviso_voz: tiempos.aviso || null, caracteres_voz: tiempos.caracteres,
  imagenes: `${recursos.escenas.filter((r) => r.archivo && !r.reutilizada).length}/${recursos.escenas.length}`,
  avisos_check: avisosCheck, portadas: infoPortadas.motor, segundos: Math.round((Date.now() - t0) / 1000),
  archivos: { video: `trabajo/${id}/final.mp4`, hoja: `trabajo/${id}/hoja.jpg`, portadas: `trabajo/${id}/portada-*.jpg`, textos: `trabajo/${id}/textos.json` },
};
escribirJSON(path.join(dir, "resumen.json"), resumen);
spawnSync("node", [ruta("scripts/estado.mjs"), "director-video", "libre", `listo: ${guion.titulo}`], { stdio: "ignore" });
console.log(JSON.stringify(resumen));
