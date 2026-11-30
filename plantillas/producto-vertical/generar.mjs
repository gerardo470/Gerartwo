// Genera el proyecto HyperFrames de un ANUNCIO de producto (Chains SV / ESTRATO), 15–25 s, vertical 1080x1920.
// Uso: node plantillas/producto-vertical/generar.mjs <carpeta-trabajo>
// Lee: guion.json (tipo:"anuncio", ver manual/anuncios.md), voz/tiempos.json y voz/voz.mp3 (scripts/voz.py)
// Fotos: assets/productos/*.jpg (las sube Gerardo) → copiadas y preparadas con FFmpeg (ningún filtro CSS sobre fotos).
// Escribe: proyecto/index.html (+ assets). Cero tokens, determinista (azar con semilla).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, "../..");
const dir = path.resolve(process.argv[2] || ".");
const leer = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
const parar = (m) => { console.log(JSON.stringify({ ok: false, error: m })); process.exit(1); };

const guion = leer("guion.json");
const tiempos = leer("voz/tiempos.json");
if (guion.tipo !== "anuncio") parar('guion.json debe tener tipo:"anuncio"');
const MARCAS = {
  chains: { look: "chains", nombre: "CHAINS SV", handle: "@chains_sv" },
  estrato: { look: "estrato", nombre: "ESTRATO", handle: "@estrato_sv" },
};
const marcaKey = String(guion.marca || "").toLowerCase().replace(/\s*sv$/, "").trim();
const marca = MARCAS[marcaKey === "chains" ? "chains" : marcaKey === "estrato" ? "estrato" : ""];
if (!marca) parar('guion.marca debe ser "chains" o "estrato"');
const productos = guion.productos || [];
if (!productos.length) parar("guion.productos está vacío");
const PRECIO_ESTRATO = ["50 ml $15", "100 ml $20"];
const AVISO_ESTRATO = "No es el perfume original ni está afiliado a la marca";

// ---- Reglas (manual/anuncios.md): se rechazan antes de producir ----
const textoTodo = [...guion.escenas.flatMap((e) => [e.narracion, e.texto_pantalla]), guion.cta].filter(Boolean).join(" . ");
const sinNegadas = textoTodo.replace(/\bno (es|son|somos|era)\b[^.]{0,40}\b(original|originales|réplica|replica)\b/gi, "");
if (/\b(original(es)?|réplica|replica|1:1|igual a|idéntic[oa]s?|testimonio|reseña)\b/i.test(sinNegadas)) parar('texto prohibido ("original", "réplica", "igual a", testimonios): corrige el guion (manual/anuncios.md)');
if (/\bcliente(s)? (dice|dicen|cuenta|opina)|"?me encant[oó]"?\b/i.test(textoTodo)) parar("no se permiten testimonios inventados");
for (const [i, p] of productos.entries()) {
  if (!p.nombre) parar(`productos[${i}] sin nombre`);
  if (!p.foto) parar(`productos[${i}] sin foto`);
  if (marca.look === "estrato" && !p.inspirado_en) parar(`ESTRATO: productos[${i}] necesita inspirado_en (insignia obligatoria)`);
}

// ---- Utilidades ----
let semilla = [...String(guion.id || "anuncio")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 11);
const azar = () => ((semilla = (semilla * 1664525 + 1013904223) >>> 0) / 4294967296);
const r2 = (n) => Math.round(n * 1000) / 1000;
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const enfasis = (s = "") => esc(s).replace(/\*([^*]+)\*/g, "<em>$1</em>");

const escenas = tiempos.escenas;
const n = escenas.length;
const ultimaPalabra = escenas[n - 1].fin;
const D = r2(ultimaPalabra + 2.0);
const cIni = r2(Math.max(escenas[n - 1].inicio + 0.15, ultimaPalabra - 2.2)); // aparece la tarjeta de CTA

// ---- Carpeta del proyecto y fotos (FFmpeg) ----
const proy = path.join(dir, "proyecto");
fs.mkdirSync(path.join(proy, "assets/img"), { recursive: true });
fs.copyFileSync(path.join(RAIZ, "node_modules/gsap/dist/gsap.min.js"), path.join(proy, "assets/gsap.min.js"));
fs.copyFileSync(path.join(dir, "voz/voz.mp3"), path.join(proy, "assets/voz.mp3"));
const buscar = (f) => [path.resolve(f), path.join(RAIZ, f), path.join(dir, f), path.join(RAIZ, "assets/productos", f)].find((x) => fs.existsSync(x));
const fotos = productos.map((p, k) => {
  const src = buscar(p.foto);
  if (!src) parar(`no encuentro la foto "${p.foto}" (súbela a assets/productos/)`);
  const out = path.join(proy, "assets/img", `p${k}.jpg`);
  const fondo = path.join(proy, "assets/img", `p${k}-fondo.jpg`);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", src, "-vf", "scale=1500:1500:force_original_aspect_ratio=decrease", "-frames:v", "1", "-q:v", "3", out]);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", src, "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=50:6,eq=brightness=-0.28:saturation=0.8", "-frames:v", "1", "-q:v", "4", fondo]);
  return { img: `assets/img/p${k}.jpg`, fondo: `assets/img/p${k}-fondo.jpg` };
});

// ---- Escena → producto (índice explícito o reparto parejo) ----
const idxProd = guion.escenas.map((e, i) => Number.isInteger(e.producto) ? Math.min(e.producto, productos.length - 1) : Math.min(productos.length - 1, Math.floor((i * productos.length) / n)));
// Segmentos: escenas seguidas del mismo producto comparten nombre/insignia/precio
const segs = [];
idxProd.forEach((k, i) => { const s = segs.at(-1); if (s && s.k === k) s.hasta = i; else segs.push({ k, desde: i, hasta: i }); });

const html = [];
const tl = [];
const T = (s) => tl.push(s);
const ini = (i) => (i === 0 ? 0 : r2(escenas[i].inicio - 0.35));
const fin = (i) => (i === n - 1 ? D : r2(escenas[i + 1].inicio + 0.35));

html.push(`<div id="fondo"></div>`);
if (marca.look === "chains") html.push(`<div id="textura"></div>`);

// ---- Escenas: foto con cámara + fondo ambiental ----
escenas.forEach((e, i) => {
  const f = fotos[idxProd[i]];
  const a = ini(i), dur = r2(fin(i) - a);
  html.push(`<div id="e${i}" class="clip escena" data-start="${a}" data-duration="${dur}" data-track-index="1" style="z-index:${2 + (i % 2)}">
  <img id="e${i}-fondo" class="escena-fondo" src="${f.fondo}" alt="">
  <div id="e${i}-media" class="escena-media"><img id="e${i}-img" src="${f.img}" alt=""><div id="e${i}-luz" class="escena-luz"></div></div>
</div>`);
  if (i === 0) { T(`tl.set("#e0-media", {opacity: 1}, 0); tl.set("#e0-fondo", {opacity: 0.5}, 0);`); }
  else {
    T(`tl.fromTo("#e${i}-media", {opacity: 0}, {opacity: 1, duration: 0.45, ease: "sine.inOut"}, ${a});`);
    T(`tl.fromTo("#e${i}-fondo", {opacity: 0}, {opacity: 0.5, duration: 0.5, ease: "sine.inOut"}, ${a});`);
  }
  // Cámara: empuje, retroceso o paneo, distinto en cada escena
  const modo = i % 3;
  const dx = r2((azar() - 0.5) * 90), dy = r2((azar() - 0.5) * 50);
  const [s0, s1] = modo === 0 ? [1.04, 1.2] : modo === 1 ? [1.22, 1.06] : [1.14, 1.14];
  const [x0, x1] = modo === 2 ? [-Math.abs(dx) - 30, Math.abs(dx) + 30] : [-dx, dx];
  T(`tl.fromTo("#e${i}-img", {scale: ${s0}, x: ${r2(x0)}, y: ${-dy}}, {scale: ${s1}, x: ${r2(x1)}, y: ${dy}, duration: ${dur}, ease: "sine.inOut"}, ${a});`);
  T(`tl.fromTo("#e${i}-fondo", {scale: 1.12}, {scale: 1.03, duration: ${dur}, ease: "sine.inOut"}, ${a});`);
  T(`tl.fromTo("#e${i}-luz", {x: "-70%", opacity: 0}, {x: "70%", opacity: 1, duration: ${r2(dur * 0.6)}, ease: "sine.inOut"}, ${r2(a + dur * 0.15)}); tl.to("#e${i}-luz", {opacity: 0, duration: 0.35}, ${r2(a + dur * 0.78)});`);
});
html.push(`<div id="vineta"></div>`);

// ---- Nombre + insignia + precio por segmento ----
segs.forEach((s, si) => {
  const p = productos[s.k];
  const a = s.desde === 0 ? 0 : r2(ini(s.desde) + 0.05);
  const bFin = si === segs.length - 1 ? cIni : r2(ini(segs[si + 1].desde) + 0.05); // nombre e insignia terminan donde empieza el CTA
  const pFin = si === segs.length - 1 ? D : bFin;
  const nombreEsc = esc(p.nombre);
  const tam = p.nombre.length <= 14 ? 78 : p.nombre.length <= 22 ? 64 : 52;
  html.push(`<div id="n${si}" class="clip bloque-nombre" data-start="${a}" data-duration="${r2(bFin - a)}" data-track-index="4"><div id="n${si}-in" class="nombre" style="font-size:${tam}px">${nombreEsc}</div>${p.inspirado_en ? `<div id="n${si}-ins" class="insignia"><b>Inspirado en</b> ${esc(p.inspirado_en)}</div>` : ""}</div>`);
  const lineas = Array.isArray(p.precio) ? p.precio : String(p.precio || (marca.look === "estrato" ? PRECIO_ESTRATO.join(" · ") : "")).split(/\s*[·|\/]\s*/).filter(Boolean);
  if (lineas.length) html.push(`<div id="pr${si}" class="clip precio" data-start="${a}" data-duration="${r2(pFin - a)}" data-track-index="5"><div id="pr${si}-in" class="precio-in">${lineas.map((l) => `<span>${esc(l)}</span>`).join("")}</div></div>`);
  if (a === 0) { T(`tl.set("#n${si}-in", {opacity: 1}, 0);`); if (p.inspirado_en) T(`tl.set("#n${si}-ins", {opacity: 1}, 0);`); if (lineas.length) T(`tl.set("#pr${si}-in", {opacity: 1}, 0);`); }
  else {
    T(`tl.fromTo("#n${si}-in", {opacity: 0, y: -24}, {opacity: 1, y: 0, duration: 0.4, ease: "power2.out"}, ${a});`);
    if (p.inspirado_en) T(`tl.fromTo("#n${si}-ins", {opacity: 0, y: -14}, {opacity: 1, y: 0, duration: 0.4, ease: "power2.out"}, ${r2(a + 0.1)});`);
    if (lineas.length) T(`tl.fromTo("#pr${si}-in", {opacity: 0, scale: 0.9}, {opacity: 1, scale: 1, duration: 0.4, ease: "back.out(1.6)"}, ${r2(a + 0.2)});`);
  }
  T(`tl.to("#n${si}-in", {opacity: 0, duration: 0.2}, ${r2(bFin - 0.22)});`);
  if (p.inspirado_en) T(`tl.to("#n${si}-ins", {opacity: 0, duration: 0.2}, ${r2(bFin - 0.22)});`);
  if (si < segs.length - 1 && lineas.length) T(`tl.to("#pr${si}-in", {opacity: 0, duration: 0.2}, ${r2(pFin - 0.22)});`);
});

// ---- Texto en pantalla por escena (no en la escena del CTA) ----
guion.escenas.forEach((g, i) => {
  if (!g.texto_pantalla || i === n - 1) return;
  const a = r2(Math.max(escenas[i].inicio + 0.15, i === 0 ? 0.3 : 0));
  const f = r2(escenas[i + 1].inicio);
  if (f - a < 0.8) return;
  html.push(`<div id="t${i}" class="clip texto" data-start="${a}" data-duration="${r2(f - a)}" data-track-index="6"><div id="t${i}-in" class="texto-in">${enfasis(g.texto_pantalla)}</div></div>`);
  T(`tl.fromTo("#t${i}-in", {opacity: 0, y: 20}, {opacity: 1, y: 0, duration: 0.35, ease: "power2.out"}, ${a}); tl.to("#t${i}-in", {opacity: 0, duration: 0.2}, ${r2(f - 0.22)});`);
});

// ---- Subtítulos palabra por palabra ----
const palabras = escenas.flatMap((e, i) => e.palabras.map((p) => ({ ...p, escena: i })));
const grupos = [];
let actual = [];
palabras.forEach((p, k) => {
  const prev = palabras[k - 1];
  const chars = actual.reduce((a, w) => a + w.t.length + 1, 0) + p.t.length;
  if (actual.length && (actual.length >= 3 || chars > 18 || p.escena !== prev.escena || p.ini - prev.fin >= 0.15 || /[.!?…]$/.test(prev.t))) { grupos.push(actual); actual = []; }
  actual.push({ ...p, k });
});
if (actual.length) grupos.push(actual);
const subs = [];
grupos.forEach((g, gi) => {
  const texto = g.map((w) => w.t).join(" ");
  const fs_ = texto.length <= 12 ? 78 : texto.length <= 17 ? 68 : 58;
  const gIni = r2(Math.max(0.12, g[0].ini - 0.05));
  const sig = grupos[gi + 1];
  const gFin = r2(Math.min(g[g.length - 1].fin + 0.25, sig ? sig[0].ini - 0.06 : D));
  subs.push(`<div id="g${gi}" class="grupo" style="font-size:${fs_}px"><span class="grupo-in">${g.map((w) => `<span id="w${w.k}" class="palabra">${esc(w.t)}</span>`).join("")}</span></div>`);
  T(`tl.set("#g${gi}", {visibility: "visible"}, ${gIni}); tl.fromTo("#g${gi}", {opacity: 0, y: 16}, {opacity: 1, y: 0, duration: 0.12, ease: "power2.out"}, ${gIni});`);
  g.forEach((w) => T(`tl.to("#w${w.k}", {color: "var(--acento)", scale: 1.07, duration: 0.07, ease: "power1.out"}, ${r2(w.ini)}); tl.to("#w${w.k}", {color: "#ffffff", scale: 1, duration: 0.07}, ${r2(Math.max(w.ini + 0.08, w.fin))});`));
  T(`tl.to("#g${gi}", {opacity: 0, duration: 0.1, ease: "power2.in"}, ${r2(gFin - 0.1)}); tl.set("#g${gi}", {opacity: 0, visibility: "hidden"}, ${gFin});`);
});
html.push(`<div id="subs" class="clip" data-start="0" data-duration="${D}" data-track-index="8" data-layout-allow-caption-zone>${subs.join("\n")}</div>`);

// ---- Barra, CTA y aviso legal ----
html.push(`<div id="barra" class="clip" data-start="0" data-duration="${D}" data-track-index="9"><div id="barra-in"></div></div>`);
T(`tl.fromTo("#barra-in", {scaleX: 0}, {scaleX: 1, duration: ${D}, ease: "none"}, 0);`);
const palabra = String(guion.palabra_clave || "").toUpperCase();
const cta = guion.cta || (palabra ? `Comenta ${palabra}` : "Escríbenos por DM");
html.push(`<div id="cta" class="clip cta" data-start="${cIni}" data-duration="${r2(D - cIni)}" data-track-index="10"><div id="cta-in" class="cta-in"><div class="cta-txt">${enfasis(cta)}</div><div class="cta-marca">${esc(marca.nombre)} · ${esc(marca.handle)}</div></div></div>`);
T(`tl.fromTo("#cta-in", {opacity: 0, scale: 0.92}, {opacity: 1, scale: 1, duration: 0.45, ease: "back.out(1.5)"}, ${cIni});`);
const aviso = marca.look === "estrato" ? AVISO_ESTRATO : guion.aviso || "";
if (aviso) html.push(`<div id="aviso" class="clip aviso" data-start="0" data-duration="${D}" data-track-index="11">${esc(aviso)}</div>`);
html.push(`<audio id="voz" class="clip" data-start="0" data-track-index="20" data-volume="1" src="assets/voz.mp3"></audio>`);

const css = fs.readFileSync(path.join(AQUI, "base.css"), "utf8") + "\n" + fs.readFileSync(path.join(AQUI, "looks", marca.look + ".css"), "utf8");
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
window.__timelines["main"] = tl;
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(proy, "index.html"), doc);
fs.writeFileSync(path.join(proy, "hyperframes.json"), JSON.stringify({ paths: { assets: "assets" }, media: { autoProxy: true } }, null, 2));
fs.writeFileSync(path.join(proy, "meta.json"), JSON.stringify({ id: guion.id, name: guion.id }, null, 2));
const avisos = [];
if (D < 15 || D > 25) avisos.push(`duración ${D}s fuera de 15–25 s`);
console.log(JSON.stringify({ ok: true, proyecto: path.relative(process.cwd(), proy), duracion: D, marca: marca.look, escenas: n, productos: productos.length, avisos }));
