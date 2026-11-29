// Genera el proyecto HyperFrames de un vídeo de curiosidades a partir de archivos pequeños.
// Uso: node plantillas/curiosidad-vertical/generar.mjs <carpeta-trabajo>
// Lee: guion.json, voz/tiempos.json, recursos.json  →  Escribe: proyecto/index.html (+ assets)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, "../..");
const dir = path.resolve(process.argv[2] || ".");
const leer = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));

const guion = leer("guion.json");
const tiempos = leer("voz/tiempos.json");
const recursos = fs.existsSync(path.join(dir, "recursos.json")) ? leer("recursos.json") : { escenas: [] };
const ESTILOS = ["noir", "documental", "laboratorio", "cosmos"];
const estilo = ESTILOS.includes(guion.estilo) ? guion.estilo : "noir";

// Azar con semilla (determinista: mismo id → mismo vídeo)
let semilla = [...guion.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const azar = () => ((semilla = (semilla * 1664525 + 1013904223) >>> 0) / 4294967296);
const r2 = (n) => Math.round(n * 1000) / 1000;
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const enfasis = (s = "") => esc(s).replace(/\*([^*]+)\*/g, "<em>$1</em>");

const escenas = tiempos.escenas;
const n = escenas.length;
const ultimaPalabra = escenas[n - 1].fin;
const D = r2(ultimaPalabra + 1.8);
const finGancho = r2(Math.min(2.6, Math.max(1.6, escenas[0].fin - 0.2)));

// Carpeta del proyecto
const proy = path.join(dir, "proyecto");
fs.mkdirSync(path.join(proy, "assets/img"), { recursive: true });
fs.copyFileSync(path.join(RAIZ, "node_modules/gsap/dist/gsap.min.js"), path.join(proy, "assets/gsap.min.js"));
fs.copyFileSync(path.join(dir, "voz/voz.mp3"), path.join(proy, "assets/voz.mp3"));
const css = fs.readFileSync(path.join(AQUI, "base.css"), "utf8") + "\n" + fs.readFileSync(path.join(AQUI, "estilos", estilo + ".css"), "utf8");

const html = [];
const tl = [];
const T = (s) => tl.push(s);

// ---- Fondo (sin tiempo) ----
html.push(`<div id="fondo"></div>`);
if (estilo === "cosmos") {
  for (const capa of [1, 2]) {
    const stars = [];
    for (let i = 0; i < 70; i++) {
      const s = r2((capa === 1 ? 1.5 : 3) * (0.5 + azar()));
      stars.push(`<i class="estrella" style="left:${r2(azar() * 1180)}px;top:${r2(azar() * 2040)}px;width:${s}px;height:${s}px;opacity:${r2(0.25 + azar() * 0.7)}"></i>`);
    }
    html.push(`<div id="estrellas${capa}" class="estrellas">${stars.join("")}</div>`);
    T(`tl.fromTo("#estrellas${capa}", {y: 0}, {y: ${capa === 1 ? -40 : -110}, duration: ${D}, ease: "none"}, 0);`);
  }
}

// ---- Escenas ----
escenas.forEach((e, i) => {
  const ini = i === 0 ? 0 : r2(e.inicio - 0.35);
  const fin = i === n - 1 ? D : r2(escenas[i + 1].inicio + 0.35);
  const dur = r2(fin - ini);
  const rec = recursos.escenas?.[i] || {};
  const g = guion.escenas[i] || {};
  const media = rec.archivo
    ? `<img id="e${i}-img" src="${esc(rec.archivo)}" alt="">`
    : `<div id="e${i}-img" class="sin-imagen"></div>`;
  // Fondo ambiental: la misma foto, desenfocada y oscura (hecha con FFmpeg), llena toda la pantalla
  const fondo = rec.archivo && estilo !== "documental" ? `<img id="e${i}-fondo" class="escena-fondo" src="${esc(rec.archivo.replace(/\.jpg$/, "-fondo.jpg"))}" alt="">` : "";
  const ficha = estilo === "laboratorio" ? `<div class="ficha">FIG. ${String(i + 1).padStart(2, "0")} · ${esc((g.etiqueta || "").toUpperCase())}</div>` : "";
  html.push(`<div id="e${i}" class="clip escena" data-start="${ini}" data-duration="${dur}" data-track-index="1" style="z-index:${2 + (i % 2)}">
  ${fondo}<div id="e${i}-media" class="escena-media">${media}<div id="e${i}-luz" class="escena-luz"></div>${estilo === "laboratorio" ? '<div class="marca-esquina"></div>' : ""}</div>${ficha}
</div>`);
  // Entrada suave (la primera ya visible en el fotograma 0)
  if (i === 0) { T(`tl.set("#e0-media", {opacity: 1}, 0);`); if (fondo) T(`tl.set("#e0-fondo", {opacity: 0.42}, 0);`); }
  else {
    T(`tl.fromTo("#e${i}-media", {opacity: 0}, {opacity: 1, duration: 0.5, ease: "sine.inOut"}, ${ini});`);
    if (fondo) T(`tl.fromTo("#e${i}-fondo", {opacity: 0}, {opacity: 0.42, duration: 0.6, ease: "sine.inOut"}, ${ini});`);
  }
  // Movimiento de cámara (Ken Burns) con dirección variable
  const dx = r2((azar() - 0.5) * 70), dy = r2((azar() - 0.5) * 50);
  const zoomIn = azar() > 0.35;
  const [s0, s1] = zoomIn ? [1.04, 1.17] : [1.17, 1.05];
  T(`tl.fromTo("#e${i}-img", {scale: ${s0}, x: ${-dx}, y: ${-dy}}, {scale: ${s1}, x: ${dx}, y: ${dy}, duration: ${dur}, ease: "sine.inOut"}, ${ini});`);
  if (fondo) T(`tl.fromTo("#e${i}-fondo", {scale: 1.12, x: ${r2(dx * 0.6)}, y: ${r2(dy * 0.6)}}, {scale: 1.04, x: ${r2(-dx * 0.6)}, y: ${r2(-dy * 0.6)}, duration: ${dur}, ease: "sine.inOut"}, ${ini});`);
  // Barrido de luz
  if (estilo === "laboratorio") {
    T(`tl.fromTo("#e${i}-luz", {y: "-100%", opacity: 0.9}, {y: "100%", opacity: 0.9, duration: ${r2(Math.min(dur, 2.4))}, ease: "none"}, ${r2(ini + 0.2)});`);
    T(`tl.set("#e${i}-luz", {opacity: 0}, ${r2(ini + 0.2 + Math.min(dur, 2.4))});`);
  } else {
    T(`tl.fromTo("#e${i}-luz", {x: "-60%", opacity: 0}, {x: "60%", opacity: 1, duration: ${r2(dur * 0.6)}, ease: "sine.inOut"}, ${r2(ini + dur * 0.15)});`);
    T(`tl.to("#e${i}-luz", {opacity: 0, duration: 0.4}, ${r2(ini + dur * 0.75)});`);
  }
});
html.push(`<div id="vineta"></div>`);

// ---- Gancho (portada) ----
html.push(`<div id="gancho" class="clip gancho" data-start="0" data-duration="${finGancho}" data-track-index="3"><div id="gancho-in" class="gancho-in">${enfasis(guion.gancho_pantalla || guion.titulo)}</div></div>`);
T(`tl.fromTo("#gancho-in", {scale: 1}, {scale: 1.05, duration: ${r2(finGancho - 0.25)}, ease: "sine.out"}, 0);`);
T(`tl.to("#gancho-in", {opacity: 0, y: -30, duration: 0.25, ease: "power2.in"}, ${r2(finGancho - 0.27)});`);

// ---- Recuadros dorados ----
escenas.forEach((e, i) => {
  const g = guion.escenas[i] || {};
  if (!g.texto_pantalla) return;
  let ini = r2(e.inicio + 0.2);
  if (i === 0) ini = Math.max(ini, r2(finGancho + 0.05));
  const fin = i === n - 1 ? r2(ultimaPalabra) : r2(escenas[i + 1].inicio);
  if (fin - ini < 0.8) return;
  const tipo = ["dato", "numero", "paso", "mito", "realidad"].includes(g.tipo_recuadro) ? g.tipo_recuadro : "dato";
  const eti = { paso: `Paso ${g.paso || i}`, mito: "Mito", realidad: "Realidad" }[tipo] || g.etiqueta_recuadro || "";
  let txt = enfasis(g.texto_pantalla);
  let numero = null;
  if (tipo === "numero") {
    const m = String(g.texto_pantalla).match(/^(.*?)(\d[\d.,]*)(.*)$/);
    if (m) {
      const limpio = Number(m[2].replace(/[.,](?=\d{3}\b)/g, "").replace(",", "."));
      if (isFinite(limpio)) {
        numero = { v: limpio, dec: (m[2].split(/[.,]/)[1] || "").length && !/[.,]\d{3}\b/.test(m[2]) ? (m[2].split(/[.,]/)[1] || "").length : 0 };
        txt = `${esc(m[1])}<span id="r${i}-num">0</span>${esc(m[3])}`;
      }
    }
  }
  html.push(`<div id="r${i}" class="clip recuadro tipo-${tipo}" data-start="${ini}" data-duration="${r2(fin - ini)}" data-track-index="4"><div id="r${i}-in" class="recuadro-in">${eti ? `<span class="recuadro-eti">${esc(eti)}</span>` : ""}<span class="recuadro-txt">${txt}</span></div></div>`);
  T(`tl.fromTo("#r${i}-in", {opacity: 0, y: -28, scale: 0.92}, {opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(1.6)"}, ${ini});`);
  if (numero) {
    // La cuenta termina justo cuando la voz dice la cifra (si la palabra coincide); si no, en 1,4 s
    const cifra = String(numero.v).replace(/\D/g, "");
    const dicha = e.palabras.find((p) => /\d/.test(p.t) && p.t.replace(/\D/g, "") === cifra);
    const durCuenta = dicha ? Math.max(0.5, dicha.fin - (ini + 0.1)) : Math.min(1.4, fin - ini - 0.4);
    T(`(function(){ const o = {v: 0}; const el = document.getElementById("r${i}-num"); tl.fromTo(o, {v: 0}, {v: ${numero.v}, duration: ${r2(durCuenta)}, ease: "power2.out", onUpdate: () => { el.textContent = o.v.toLocaleString("es-ES", {minimumFractionDigits: ${numero.dec}, maximumFractionDigits: ${numero.dec}}); }}, ${r2(ini + 0.1)}); })();`);
  }
  T(`tl.to("#r${i}-in", {opacity: 0, y: -16, duration: 0.22, ease: "power2.in"}, ${r2(fin - 0.24)});`);
});

// ---- Subtítulos palabra por palabra ----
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
  subs.push(`<div id="g${gi}" class="grupo" style="font-size:${fs_}px">${g.map((w) => `<span id="w${w.k}" class="palabra">${esc(w.t)}</span>`).join("")}</div>`);
  T(`tl.set("#g${gi}", {visibility: "visible"}, ${gIni}); tl.fromTo("#g${gi}", {opacity: 0, y: 18}, {opacity: 1, y: 0, duration: 0.12, ease: "power2.out"}, ${gIni});`);
  g.forEach((w) => {
    T(`tl.to("#w${w.k}", {color: "#2e9bff", scale: 1.07, duration: 0.07, ease: "power1.out"}, ${r2(w.ini)}); tl.to("#w${w.k}", {color: "#ffffff", scale: 1, duration: 0.07}, ${r2(Math.max(w.ini + 0.08, w.fin))});`);
  });
  T(`tl.to("#g${gi}", {opacity: 0, duration: 0.1, ease: "power2.in"}, ${r2(gFin - 0.1)}); tl.set("#g${gi}", {opacity: 0, visibility: "hidden"}, ${gFin});`);
});
html.push(`<div id="subs" class="clip" data-start="0" data-duration="${D}" data-track-index="8" data-layout-allow-caption-zone>${subs.join("\n")}</div>`);

// ---- Barra de progreso y cierre ----
html.push(`<div id="barra" class="clip" data-start="0" data-duration="${D}" data-track-index="9"><div id="barra-in"></div></div>`);
T(`tl.fromTo("#barra-in", {scaleX: 0}, {scaleX: 1, duration: ${D}, ease: "none"}, 0);`);
const cIni = r2(ultimaPalabra + 0.1);
const cDur = r2(D - cIni);
const creditos = [...new Set((recursos.escenas || []).filter((r) => r.archivo).map((r) => r.credito_corto).filter(Boolean))].join(" · ");
html.push(`<div id="cierre" class="clip cierre" data-start="${cIni}" data-duration="${cDur}" data-track-index="10"><div id="cierre-in" class="cierre-in"><div class="cierre-marca">Esto funciona <em>así</em></div><div class="cierre-sub">${esc(guion.cierre_pantalla || "Sígueme para más")}</div></div></div>`);
T(`tl.fromTo("#cierre-in", {opacity: 0, scale: 0.9}, {opacity: 1, scale: 1, duration: 0.4, ease: "back.out(1.5)"}, ${cIni});`);
if (creditos) {
  html.push(`<div id="creditos" class="clip creditos" data-start="${cIni}" data-duration="${cDur}" data-track-index="11"><span id="creditos-in">Imágenes: ${esc(creditos)}</span></div>`);
  T(`tl.fromTo("#creditos", {opacity: 0}, {opacity: 1, duration: 0.4}, ${r2(cIni + 0.2)});`);
}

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
window.__timelines["main"] = tl;
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(proy, "index.html"), doc);
fs.writeFileSync(path.join(proy, "hyperframes.json"), JSON.stringify({ paths: { assets: "assets" }, media: { autoProxy: true } }, null, 2));
fs.writeFileSync(path.join(proy, "meta.json"), JSON.stringify({ id: guion.id, name: guion.id }, null, 2));
console.log(JSON.stringify({ ok: true, proyecto: path.relative(process.cwd(), proy), duracion: D, estilo, escenas: n, grupos: grupos.length }));
