// Genera el proyecto HyperFrames de una PARTE de historia (primera persona, por capítulos).
// Uso: node plantillas/historia-vertical/generar.mjs <carpeta-trabajo>
// Lee: guion.json, voz/tiempos.json  →  Escribe: proyecto/index.html (+ assets)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, "../..");
const dir = path.resolve(process.argv[2] || ".");
const leer = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));

const guion = leer("guion.json");
guion.id = guion.id || path.basename(dir);
const tiempos = leer("voz/tiempos.json");
const ESTILOS = ["tipografia", "siluetas", "papel", "neon"];
const AMBIENTES = ["ciudad", "bosque", "habitacion", "carretera"];
const estilo = ESTILOS.includes(guion.estilo) ? guion.estilo : "tipografia";
const modulo = await import(pathToFileURL(path.join(AQUI, "estilos", estilo + ".mjs")).href);

const mkAzar = (texto) => { let s = [...texto].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const r2 = (n) => Math.round(n * 1000) / 1000;
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const enfasis = (s = "") => esc(s).replace(/\*([^*]+)\*/g, "<em>$1</em>");

const escenas = tiempos.escenas;
const n = escenas.length;
const ultimaPalabra = escenas[n - 1].fin;
const D = r2(ultimaPalabra + 2.6);
const finGancho = r2(Math.min(2.6, Math.max(1.8, escenas[0].fin - 0.2)));
const parte = Number(guion.parte) || 1;
const esFinal = guion.final === true || (guion.total_partes && parte >= Number(guion.total_partes));

const proy = path.join(dir, "proyecto");
fs.mkdirSync(path.join(proy, "assets"), { recursive: true });
fs.copyFileSync(path.join(RAIZ, "node_modules/gsap/dist/gsap.min.js"), path.join(proy, "assets/gsap.min.js"));
fs.copyFileSync(path.join(dir, "voz/voz.mp3"), path.join(proy, "assets/voz.mp3"));
const css = fs.readFileSync(path.join(AQUI, "base.css"), "utf8") + "\n" + fs.readFileSync(path.join(AQUI, "estilos", estilo + ".css"), "utf8");

const html = [];
const tl = [];
const T = (s) => tl.push(s);
html.push(`<div id="fondo" style="position:absolute;inset:0;background:#050608"></div>`);

// ---- Escenas (el estilo dibuja el interior; aquí el envoltorio y las entradas) ----
escenas.forEach((e, i) => {
  const g = guion.escenas[i] || {};
  const amb = AMBIENTES.includes(g.ambiente) ? g.ambiente : AMBIENTES[i % AMBIENTES.length];
  const ini = i === 0 ? 0 : r2(e.inicio - 0.35);
  const fin = i === n - 1 ? D : r2(escenas[i + 1].inicio + 0.35);
  const dur = r2(fin - ini);
  const azar = mkAzar(`${guion.id}-${i}`);
  const capa = (nombre, interior, dx, op = {}) => {
    const id = `e${i}-${nombre}`;
    T(`tl.fromTo("#${id}", {x: ${r2(-dx / 2)}${op.zoom ? ", scale: 1" : ""}}, {x: ${r2(dx / 2)}${op.zoom ? `, scale: ${op.zoom}` : ""}, duration: ${dur}, ease: "none"}, ${ini});`);
    return `<div id="${id}" class="capa" style="${op.origen ? `transform-origin:${op.origen};` : ""}">${interior}</div>`;
  };
  const libreDesde = i === 0 ? r2(finGancho + 0.05) : r2(ini + 0.18); // tras la tarjeta de inicio
  const libreHasta = i === n - 1 ? r2(ultimaPalabra + 0.1) : r2(fin - 0.75); // antes de la tarjeta final / de la mezcla con la escena siguiente
  const interior = modulo.escena({ i, ini, dur, libreDesde, libreHasta, amb, g, azar, capa, T, r2, esc, enfasis, id: guion.id });
  html.push(`<div id="e${i}" class="clip escena" data-start="${ini}" data-duration="${dur}" data-track-index="1" style="z-index:${2 + (i % 2)}"><div id="e${i}-in" class="escena-in">${interior}</div></div>`);
  if (i === 0) T(`tl.set("#e0-in", {opacity: 1}, 0);`);
  else T(`tl.fromTo("#e${i}-in", {opacity: 0}, {opacity: 1, duration: 0.5, ease: "sine.inOut"}, ${ini});`);
});
html.push(`<div id="scrim"></div><div id="vineta"></div>`);

// ---- Tarjeta de inicio "Parte N" (fotograma 0 = gancho) ----
html.push(`<div id="gancho" class="clip gancho" data-start="0" data-duration="${finGancho}" data-track-index="3"><div id="gancho-in" class="gancho-in"><div class="parte">Parte ${parte}</div><div class="serie">${esc(guion.titulo_serie || guion.titulo)}</div><div class="gancho-txt">${enfasis(guion.gancho_pantalla || guion.titulo)}</div></div></div>`);
T(`tl.fromTo("#gancho-in", {scale: 0.96}, {scale: 1, duration: ${r2(finGancho - 0.25)}, ease: "sine.out"}, 0);`);
T(`tl.to("#gancho-in", {opacity: 0, y: -30, duration: 0.25, ease: "power2.in"}, ${r2(finGancho - 0.27)});`);

// ---- Rótulo de pantalla (la tipografía cinética ya lo dibuja ella misma) ----
if (estilo !== "tipografia") {
  escenas.forEach((e, i) => {
    const g = guion.escenas[i] || {};
    if (!g.texto_pantalla) return;
    let ini = r2(e.inicio + 0.2);
    if (i === 0) ini = Math.max(ini, r2(finGancho + 0.05));
    const fin = i === n - 1 ? r2(ultimaPalabra) : r2(escenas[i + 1].inicio);
    if (fin - ini < 0.8) return;
    html.push(`<div id="r${i}" class="clip rotulo" data-start="${ini}" data-duration="${r2(fin - ini)}" data-track-index="4"><div id="r${i}-in" class="rotulo-in">${enfasis(g.texto_pantalla)}</div></div>`);
    T(`tl.fromTo("#r${i}-in", {opacity: 0, y: -24, scale: 0.92}, {opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "back.out(1.6)"}, ${ini});`);
    T(`tl.to("#r${i}-in", {opacity: 0, y: -14, duration: 0.22, ease: "power2.in"}, ${r2(fin - 0.24)});`);
  });
}

// ---- Subtítulos palabra por palabra (misma lógica que curiosidad-vertical) ----
const palabras = escenas.flatMap((e, i) => e.palabras.map((p) => ({ ...p, escena: i })));
const grupos = [];
let actual = [];
palabras.forEach((p, k) => {
  const prev = palabras[k - 1];
  const chars = actual.reduce((a, w) => a + w.t.length + 1, 0) + p.t.length;
  const corte = actual.length && (actual.length >= 3 || chars > 18 || p.escena !== prev.escena || p.ini - prev.fin >= 0.15 || /[.!?…]$/.test(prev.t));
  if (corte) { grupos.push(actual); actual = []; }
  actual.push({ ...p, k });
});
if (actual.length) grupos.push(actual);
const subs = [];
grupos.forEach((g, gi) => {
  const texto = g.map((w) => w.t).join(" ");
  const fs_ = texto.length <= 12 ? 80 : texto.length <= 17 ? 70 : 60;
  const gIni = r2(Math.max(0.12, g[0].ini - 0.05));
  const sig = grupos[gi + 1];
  const gFin = r2(Math.min(g[g.length - 1].fin + 0.25, sig ? sig[0].ini - 0.06 : D));
  subs.push(`<div id="g${gi}" class="grupo" style="font-size:${fs_}px"><span class="grupo-in">${g.map((w) => `<span id="w${w.k}" class="palabra">${esc(w.t)}</span>`).join("")}</span></div>`);
  T(`tl.set("#g${gi}", {visibility: "visible"}, ${gIni}); tl.fromTo("#g${gi}", {opacity: 0, y: 18}, {opacity: 1, y: 0, duration: 0.12, ease: "power2.out"}, ${gIni});`);
  g.forEach((w) => {
    T(`tl.to("#w${w.k}", {color: "#2e9bff", scale: 1.07, duration: 0.07, ease: "power1.out"}, ${r2(w.ini)}); tl.to("#w${w.k}", {color: "#ffffff", scale: 1, duration: 0.07}, ${r2(Math.max(w.ini + 0.08, w.fin))});`);
  });
  T(`tl.to("#g${gi}", {opacity: 0, duration: 0.1, ease: "power2.in"}, ${r2(gFin - 0.1)}); tl.set("#g${gi}", {opacity: 0, visibility: "hidden"}, ${gFin});`);
});
html.push(`<div id="subs" class="clip" data-start="0" data-duration="${D}" data-track-index="8" data-layout-allow-caption-zone>${subs.join("\n")}</div>`);

// ---- Barra de progreso y tarjeta final ----
html.push(`<div id="barra" class="clip" data-start="0" data-duration="${D}" data-track-index="9"><div id="barra-in"></div></div>`);
T(`tl.fromTo("#barra-in", {scaleX: 0}, {scaleX: 1, duration: ${D}, ease: "none"}, 0);`);
const cIni = r2(ultimaPalabra + 0.2);
const cDur = r2(D - cIni);
const tituloFin = esFinal ? "Fin" : "Continuará…";
const subFin = esFinal ? esc(guion.titulo_serie || "") : `Parte ${parte + 1}`;
const nota = esFinal ? "" : `<div class="c-nota">Sígueme para no perdértela</div>`;
html.push(`<div id="cierre" class="clip cierre" data-start="${cIni}" data-duration="${cDur}" data-track-index="10"><div id="cierre-in" class="cierre-in"><div class="c-titulo">${tituloFin}</div><div class="c-sub">${subFin}</div>${nota}</div></div>`);
T(`tl.fromTo("#cierre-in", {opacity: 0, scale: 0.9}, {opacity: 1, scale: 1, duration: 0.4, ease: "back.out(1.5)"}, ${cIni});`);

// ---- Voz ----
html.push(`<audio id="voz" class="clip" data-start="0" data-track-index="20" data-volume="1" src="assets/voz.mp3"></audio>`);

const doc = `<!doctype html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=1080, height=1920">
<script src="assets/gsap.min.js"></script>
<style>
${css}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${D}" data-width="1080" data-height="1920">
${html.join("\n")}
</div>
<script>
const tl = gsap.timeline({ paused: true });
${tl.join("\n")}
window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(proy, "index.html"), doc);
fs.writeFileSync(path.join(proy, "hyperframes.json"), JSON.stringify({ paths: { assets: "assets" }, media: { autoProxy: true } }, null, 2));
fs.writeFileSync(path.join(proy, "meta.json"), JSON.stringify({ id: guion.id, name: guion.id }, null, 2));
console.log(JSON.stringify({ ok: true, proyecto: path.relative(process.cwd(), proy), duracion: D, estilo, escenas: n, grupos: grupos.length }));
