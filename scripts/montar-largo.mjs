// Monta un vídeo largo horizontal (1920x1080) con los capítulos verticales aprobados. Corre en la laptop (Windows incluido) o en la nube.
// Requiere: Node, ffmpeg y ffprobe en el PATH; Python con edge-tts (voz) o una carpeta de voz ya hecha.
// Uso: node scripts/montar-largo.mjs <largo-AAAA-MM-DD | carpeta> [--videos <carpeta con los MP4>] [--sin-hyperframes] [--revoz]
// Lee: plan.json, guion-largo.json, videos/<id>.mp4   Escribe: episodio.mp4, descripcion.txt, montaje.json
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ruta, leerJSON, escribirJSON, config, fallo, salir } from "./lib/comun.mjs";

const WIN = process.platform === "win32";
const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const bandera = (k) => process.argv.includes(k);
const objetivo = process.argv[2];
if (!objetivo || objetivo.startsWith("--")) fallo("falta la carpeta: node scripts/montar-largo.mjs largo-AAAA-MM-DD");
const dir = fs.existsSync(objetivo) && fs.statSync(objetivo).isDirectory() ? path.resolve(objetivo) : ruta("trabajo", objetivo);
const plan = leerJSON(path.join(dir, "plan.json"));
const guion = leerJSON(path.join(dir, "guion-largo.json"));
const carpetaVideos = path.resolve(arg("--videos") || path.join(dir, "videos"));
const tmp = path.join(dir, "montaje");
fs.mkdirSync(tmp, { recursive: true });

const r2 = (n) => Math.round(n * 1000) / 1000;
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function correr(cmd, args, etiqueta, op = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, shell: WIN && op.shell, ...op });
  if (r.error || r.status !== 0) {
    if (op.suave) return null;
    fallo(`falló el paso "${etiqueta}"`, (r.error ? String(r.error) : "") + (r.stderr || r.stdout || "").split("\n").filter(Boolean).slice(-4).join(" | "));
  }
  return r.stdout;
}
const ff = (args, etiqueta, op = {}) => correr("ffmpeg", ["-y", "-loglevel", "error", ...args], etiqueta, { cwd: tmp, ...op });
const duracion = (f) => Number(correr("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], "ffprobe").trim());

// ---------- 0. Comprobaciones ----------
if (spawnSync("ffmpeg", ["-version"]).error) fallo("no encuentro ffmpeg", "Instálalo y que esté en el PATH (en Windows: winget install ffmpeg).");
const faltan = plan.capitulos.filter((c) => !fs.existsSync(path.join(carpetaVideos, c.archivo || `${c.id}.mp4`)));
if (faltan.length) fallo(`faltan ${faltan.length} vídeo(s) en ${carpetaVideos}`, faltan.map((c) => c.archivo || `${c.id}.mp4`).join(", ") + ". Descárgalos desde la página de aprobación.");
for (const k of ["titulo", "intro", "puentes", "cierre"]) if (!guion[k]) fallo(`guion-largo.json no tiene ${k}`);

// ---------- 1. Voz: intro, puentes, cierre (una "escena" cada uno) ----------
const textos = [{ id: "intro", narracion: guion.intro.narracion }];
for (const c of plan.capitulos) textos.push({ id: c.id, narracion: (guion.puentes || []).find((p) => p.capitulo_id === c.id)?.narracion || "" });
textos.push({ id: "cierre", narracion: guion.cierre.narracion });
const dirVoz = path.join(dir, "voz-largo");
const conTexto = textos.filter((t) => t.narracion.trim());
if (bandera("--revoz") || !fs.existsSync(path.join(dirVoz, "voz/tiempos.json"))) {
  fs.mkdirSync(dirVoz, { recursive: true });
  escribirJSON(path.join(dirVoz, "guion.json"), { escenas: conTexto.map((t) => ({ narracion: t.narracion })) });
  const { sistema } = config();
  const v = sistema.voz;
  let ok = false, ultimo = "";
  for (const py of WIN ? ["python", "py", "python3"] : ["python3", "python"]) {
    const r = spawnSync(py, [ruta("scripts/voz.py"), dirVoz, "--motor", v.motor, "--voz", v.voz, `--velocidad=${v.velocidad}`, "--respaldo", v.respaldo, "--voz-respaldo", v.voz_respaldo], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (r.error) { ultimo = String(r.error); continue; }
    if (r.status === 0) { ok = true; break; }
    ultimo = (r.stdout || r.stderr || "").slice(-300); break;
  }
  if (!ok) fallo("no se pudo generar la voz", ultimo + " (necesitas Python con edge-tts, o copia una carpeta voz-largo/ ya generada)");
}
const tiempos = leerJSON(path.join(dirVoz, "voz/tiempos.json"));
// Audio de cada tramo (archivo por escena si existe; si no, se corta del mp3 completo)
const audio = {};
conTexto.forEach((t, k) => {
  const f = path.join(dirVoz, "voz", `escena${k}.mp3`);
  if (fs.existsSync(f)) { audio[t.id] = f; return; }
  const e = tiempos.escenas[k], sig = tiempos.escenas[k + 1];
  const salida = path.join(tmp, `voz-${k}.mp3`);
  ff(["-i", path.join(dirVoz, "voz/voz.mp3"), "-ss", String(Math.max(0, e.inicio - 0.02)), ...(sig ? ["-to", String(sig.inicio - 0.1)] : []), "-b:a", "128k", salida], "cortar voz");
  audio[t.id] = salida;
});

// ---------- 2. Tarjetas 1920x1080 (HyperFrames; si falla, drawtext de ffmpeg) ----------
const tarjetas = [
  { id: "intro", etiqueta: "Episodio", titulo: guion.intro.texto_pantalla || guion.titulo, sub: guion.titulo },
  ...plan.capitulos.map((c, k) => ({ id: c.id, etiqueta: `Capítulo ${k + 1}`, titulo: c.titulo, sub: "" })),
  { id: "cierre", etiqueta: "Gracias por ver", titulo: guion.cierre.cta || "Suscríbete", sub: "" },
];
const CSS = `*{margin:0;padding:0;box-sizing:border-box}html,body{width:1920px;height:1080px;overflow:hidden;background:#05070d}
#root{position:relative;width:1920px;height:1080px;font-family:"Montserrat";color:#fff;background:radial-gradient(90% 90% at 50% 45%,#10192b,#05070d 75%)}
#caja{position:absolute;left:200px;right:200px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center}
.eti{font-weight:800;font-size:44px;letter-spacing:.24em;text-transform:uppercase;color:#2e9bff}
.lin{width:160px;height:8px;background:#2e9bff;margin:30px 0}
.tit{font-weight:800;font-size:104px;line-height:1.06;letter-spacing:-.02em}
.sub{margin-top:34px;font-weight:600;font-size:44px;color:rgba(255,255,255,.72)}`;
function tarjetaHyperframes(t, png) {
  const p = path.join(tmp, "hf-" + t.id.replace(/[^\w-]/g, "_"));
  fs.mkdirSync(path.join(p, "assets"), { recursive: true });
  fs.copyFileSync(ruta("node_modules/gsap/dist/gsap.min.js"), path.join(p, "assets/gsap.min.js"));
  fs.writeFileSync(path.join(p, "index.html"), `<!doctype html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=1920, height=1080"><script src="assets/gsap.min.js"></script><style>${CSS}</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="3" data-width="1920" data-height="1080"><div id="caja" class="clip" data-start="0" data-duration="3" data-track-index="1"><div class="eti">${esc(t.etiqueta)}</div><div class="lin"></div><div class="tit">${esc(t.titulo)}</div>${t.sub ? `<div class="sub">${esc(t.sub)}</div>` : ""}</div></div>
<script>const tl = gsap.timeline({ paused: true }); tl.fromTo(".lin", {scaleX: 0, transformOrigin: "0 50%"}, {scaleX: 1, duration: 0.4}, 0); window.__timelines = window.__timelines || {}; window.__timelines["main"] = tl;</script></body></html>`);
  fs.writeFileSync(path.join(p, "hyperframes.json"), JSON.stringify({ paths: { assets: "assets" } }));
  fs.writeFileSync(path.join(p, "meta.json"), JSON.stringify({ id: "tarjeta", name: "tarjeta" }));
  const r = spawnSync("npx", ["hyperframes", "snapshot", "--at", "1.5"], { cwd: p, encoding: "utf8", shell: WIN, timeout: 5 * 60e3, maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) return false;
  const buscar = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? buscar(path.join(d, e.name)) : /frame-.*\.png$/.test(e.name) ? [path.join(d, e.name)] : []));
  const pngs = buscar(path.join(p, ".hyperframes")).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  if (!pngs.length) return false;
  fs.copyFileSync(pngs[0], png);
  return true;
}
function fuenteTTF() {
  const c = WIN ? ["C:/Windows/Fonts/arialbd.ttf", "C:/Windows/Fonts/arial.ttf", "C:/Windows/Fonts/segoeui.ttf"]
    : ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/Library/Fonts/Arial.ttf"];
  return c.find((f) => fs.existsSync(f));
}
function tarjetaDrawtext(t, png) {
  const f = fuenteTTF();
  const txt = (nombre, s) => { fs.writeFileSync(path.join(tmp, nombre), s, "utf8"); return nombre; };
  const n = t.id.replace(/[^\w-]/g, "_");
  const fontfile = f ? `:fontfile='${f.replace(/\\/g, "/").replace(":", "\\:")}'` : "";
  const dt = (archivo, tam, y, color) => `drawtext=textfile='${archivo}'${fontfile}:fontsize=${tam}:fontcolor=${color}:x=(w-text_w)/2:y=${y}`;
  const partes = [dt(txt(`e-${n}.txt`, t.etiqueta.toUpperCase()), 44, "h/2-170", "0x2e9bff"), dt(txt(`t-${n}.txt`, t.titulo.length > 38 ? t.titulo.slice(0, 38) + "…" : t.titulo), 84, "h/2-60", "white")];
  if (t.sub) partes.push(dt(txt(`s-${n}.txt`, t.sub.slice(0, 60)), 40, "h/2+90", "0xbbbbbb"));
  ff(["-f", "lavfi", "-i", "color=c=0x080c16:s=1920x1080:d=1", "-vf", partes.join(","), "-frames:v", "1", png], "tarjeta drawtext");
}
const motorTarjetas = { hyperframes: 0, drawtext: 0 };
let usarHF = !bandera("--sin-hyperframes");
for (const t of tarjetas) {
  const png = path.join(tmp, `tarjeta-${t.id.replace(/[^\w-]/g, "_")}.png`);
  let hecho = false;
  if (usarHF) {
    try { hecho = tarjetaHyperframes(t, png); } catch { hecho = false; }
    if (hecho) motorTarjetas.hyperframes++;
    else usarHF = false; // si falla una vez, el resto va directo con ffmpeg
  }
  if (!hecho) { tarjetaDrawtext(t, png); motorTarjetas.drawtext++; }
  t.png = png;
}

// ---------- 3. Tramos: todos con los mismos parámetros para unirlos sin recodificar ----------
const COD = ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-ac", "2"];
const tramos = [];
const tramo = (nombre, args, tipo, extra = {}) => { const f = path.join(tmp, nombre); ff([...args, ...COD, "-movflags", "+faststart", f], nombre); tramos.push({ nombre, archivo: f, tipo, ...extra, dur: duracion(f) }); };
function tarjetaConVoz(t, idx, titulo) {
  const a = audio[t.id];
  const dv = a ? duracion(a) : 0;
  const d = r2(a ? dv + 1.2 : 2.6);
  const entradaAudio = a ? ["-i", a] : ["-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo"];
  tramo(`t${idx}.mp4`, ["-loop", "1", "-framerate", "30", "-i", t.png, ...entradaAudio, "-t", String(d), "-vf", `fade=t=in:st=0:d=0.4,fade=t=out:st=${r2(d - 0.4)}:d=0.4,format=yuv420p`, "-af", `adelay=500|500,apad=whole_dur=${d}`, "-shortest"], "tarjeta", { titulo });
}
tarjetaConVoz(tarjetas[0], 0, "Intro");
plan.capitulos.forEach((c, k) => {
  tarjetaConVoz(tarjetas[k + 1], 10 + k * 2, `Capítulo ${k + 1}: ${c.titulo}`);
  tramos[tramos.length - 1].capitulo = k + 1;
  const entrada = path.join(carpetaVideos, c.archivo || `${c.id}.mp4`);
  // Vertical nítido centrado sobre su propia versión desenfocada a pantalla completa (se desenfoca pequeño y se amplía: más rápido)
  const filtro = "[0:v]split[a][b];[a]scale=480:270:force_original_aspect_ratio=increase,crop=480:270,boxblur=10:3,scale=1920:1080,eq=brightness=-0.12[bg];[b]scale=-2:1000[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,fps=30,format=yuv420p[v]";
  const tieneAudio = !!correr("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_type", "-of", "csv=p=0", entrada], "ffprobe audio", { suave: true })?.trim();
  tramo(`c${10 + k * 2 + 1}.mp4`, ["-i", entrada, ...(tieneAudio ? [] : ["-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo"]), "-filter_complex", filtro, "-map", "[v]", "-map", tieneAudio ? "0:a" : "1:a", "-shortest"], "capitulo", { id: c.id });
});
tarjetaConVoz(tarjetas[tarjetas.length - 1], 99, "Cierre");

// ---------- 4. Unir y escribir la descripción con tiempos reales ----------
const lista = tramos.map((t) => `file '${t.nombre}'`).join("\n") + "\n";
fs.writeFileSync(path.join(tmp, "lista.txt"), lista);
const salida = path.join(dir, "episodio.mp4");
ff(["-f", "concat", "-safe", "0", "-i", "lista.txt", "-c", "copy", "-movflags", "+faststart", salida], "unir");
const total = duracion(salida);
const fmt = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`; };
let t = 0;
const marcas = [];
for (const tr of tramos) {
  if (tr.tipo === "tarjeta") marcas.push({ inicio: t, titulo: tr.titulo, capitulo: tr.capitulo || null });
  t += tr.dur;
}
const hashtags = (guion.hashtags || []).map((h) => (h.startsWith("#") ? h : "#" + h)).join(" ");
const descripcion = [
  guion.descripcion, "", "Capítulos:", ...marcas.map((m) => `${fmt(m.inicio)} ${m.titulo}`), "", hashtags, "",
  "Narración de introducción y puentes con voz sintética (IA). Los capítulos son vídeos propios del canal.",
].join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
fs.writeFileSync(path.join(dir, "descripcion.txt"), descripcion);
const ancho = correr("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", salida], "ffprobe").trim();
escribirJSON(path.join(dir, "montaje.json"), { ok: true, id: plan.id, titulo: guion.titulo, duracion_s: r2(total), resolucion: ancho, capitulos: marcas, tarjetas: motorTarjetas, peso_mb: Math.round(fs.statSync(salida).size / 1e5) / 10 });
if (!bandera("--conservar")) for (const f of fs.readdirSync(tmp)) if (/^[ct]\d+\.mp4$/.test(f)) fs.rmSync(path.join(tmp, f));
salir({ ok: true, episodio: path.relative(process.cwd(), salida), duracion: fmt(total), resolucion: ancho, tarjetas: motorTarjetas, descripcion: path.relative(process.cwd(), path.join(dir, "descripcion.txt")) });
