// Portada por red: un fotograma fijo con la misma plantilla HyperFrames (CSS del estilo) y el texto de portada de cada red.
// Uso: node scripts/portadas.mjs <carpeta-trabajo>
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { ruta, leerJSON } from "./lib/comun.mjs";

const dir = path.resolve(process.argv[2]);
const guion = leerJSON(path.join(dir, "guion.json"));
const recursos = leerJSON(path.join(dir, "recursos.json"), { escenas: [] });
const REDES = ["tiktok", "instagram", "youtube", "facebook"];
const estilo = guion.estilo || "noir";
const css = fs.readFileSync(ruta("plantillas/curiosidad-vertical/base.css"), "utf8") + fs.readFileSync(ruta(`plantillas/curiosidad-vertical/estilos/${estilo}.css`), "utf8");
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const enfasis = (s = "") => esc(s).replace(/\*([^*]+)\*/g, "<em>$1</em>");
const img = recursos.escenas.find((r) => r.archivo)?.archivo;
const imgAbs = img ? "file://" + path.join(dir, "proyecto", img) : null;

// Fuentes libres (Fontsource, licencia OFL) para que la portada use la misma tipografía que el vídeo
const fuente = (fam, pkg, peso) => ["latin", "latin-ext"].map((sub) => `@font-face{font-family:"${fam}";font-weight:${peso};unicode-range:${sub === "latin" ? "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" : "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"};src:url("file://${ruta(`node_modules/@fontsource/${pkg}/files/${pkg}-${sub}-${peso}-normal.woff2`)}") format("woff2")}`).join("");
const FUENTES = [["Montserrat", "montserrat", 600], ["Montserrat", "montserrat", 800], ["Outfit", "outfit", 800], ["Playfair Display", "playfair-display", 700], ["Oswald", "oswald", 700]].map((f) => fuente(...f)).join("");

const html = (texto) => `<!doctype html><html><head><meta charset="utf-8"><style>${FUENTES}${css}
.escena-media{opacity:1} .escena-media img{transform:scale(1.08)}
.gancho{top:300px} .gancho-in{font-size:92px}
.chip{position:absolute;left:120px;right:192px;top:1150px;text-align:center;z-index:9}
.chip span{display:inline-block;padding:12px 26px;border:3px solid var(--oro);border-radius:16px;background:rgba(5,6,8,.8);font:800 34px Montserrat;color:#fff}
.chip em{font-style:normal;color:var(--azul)}</style></head><body>
<div id="root"><div id="fondo"></div>
<div class="escena"><div class="escena-media">${imgAbs ? `<img src="${imgAbs}">` : `<div class="sin-imagen"></div>`}</div></div>
<div id="vineta"></div>
<div class="gancho"><div class="gancho-in">${enfasis(texto)}</div></div>
<div class="chip"><span>Esto funciona <em>así</em></span></div></div></body></html>`;

const salida = [];
let chromium;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { chromium = null; }
if (chromium) {
  const nav = await chromium.launch();
  const pag = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const red of REDES) {
    const texto = guion.redes?.[red]?.portada || guion.gancho_pantalla || guion.titulo;
    const tmp = path.join(dir, `portada-${red}.html`);
    fs.writeFileSync(tmp, html(texto));
    await pag.goto("file://" + tmp);
    await pag.evaluate(() => document.fonts.ready);
    const f = path.join(dir, `portada-${red}.jpg`);
    await pag.screenshot({ path: f, type: "jpeg", quality: 88 });
    fs.rmSync(tmp);
    salida.push(path.basename(f));
  }
  await nav.close();
} else {
  // Respaldo: el fotograma 0.4 s del render (el gancho) para todas las redes
  for (const red of REDES) {
    const f = path.join(dir, `portada-${red}.jpg`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "0.4", "-i", path.join(dir, "render.mp4"), "-frames:v", "1", "-q:v", "3", f]);
    salida.push(path.basename(f));
  }
}
// Vista de la cuadrícula de Instagram (4:5, recorte central)
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(dir, "portada-instagram.jpg"), "-vf", "crop=1080:1350:0:285", "-q:v", "3", path.join(dir, "portada-instagram-cuadricula.jpg")]);
salida.push("portada-instagram-cuadricula.jpg");
console.log(JSON.stringify({ ok: true, portadas: salida, motor: chromium ? "plantilla" : "fotograma" }));
