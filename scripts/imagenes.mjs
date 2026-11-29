// Busca y descarga imágenes LIBRES para cada escena (cero tokens) y guarda fuente + licencia.
// Uso: node scripts/imagenes.mjs <carpeta-trabajo>
// Fuentes: las de config/sistema.yaml → imagenes.fuentes, en ese orden: nasa (dominio público) y pexels
// (fotos y vídeos cortos; solo si está listada Y una llamada de prueba responde 200; la clave la inyecta el proxy).
// Escenas "comparativa": también descarga la imagen B (busqueda_imagen_b → e<i>b.jpg) con su licencia.
// Prueba sin red: node scripts/imagenes.mjs --simular-pexels <respuesta.json>   (solo muestra el parseo)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import YAML from "yaml";

const args = process.argv.slice(2);
const iSim = args.indexOf("--simular-pexels");
const archivoSim = iSim >= 0 ? args[iSim + 1] : null;
const dir = path.resolve(args.find((a, k) => !a.startsWith("--") && (iSim < 0 || k !== iSim + 1)) || ".");
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

const guion = archivoSim ? { escenas: [] } : JSON.parse(fs.readFileSync(path.join(dir, "guion.json"), "utf8"));
const destino = path.join(dir, "proyecto/assets/img");
if (!archivoSim) fs.mkdirSync(destino, { recursive: true });

const REG = path.join(RAIZ, "registro/recursos.jsonl");
const usados = new Set(
  fs.existsSync(REG) ? fs.readFileSync(REG, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).id) : []
);

const curl = (url, out, cab = []) =>
  execFileSync("curl", ["-sSfL", "--max-time", "60", "-A", "GerartwoBot/1.0 (contenido educativo)", ...cab.flatMap((h) => ["-H", h]), ...(out ? ["-o", out] : []), url], {
    maxBuffer: 50 * 1024 * 1024,
  });
const json = (url, cab) => JSON.parse(curl(url, null, cab).toString("utf8"));
const TERCEROS = /(©|copyright|courtesy of|getty|associated press|\bap photo\b|reuters)/i;

function buscarNasa(q) {
  const r = json(`https://images-api.nasa.gov/search?media_type=image&page_size=40&q=${encodeURIComponent(q)}`);
  const terminos = q.toLowerCase().split(/\W+/).filter((t) => t.length > 2 && !["nasa", "the", "and", "photo", "image"].includes(t));
  return (r.collection?.items || [])
    .map((it) => ({ it, d: it.data?.[0] || {} }))
    .filter(({ d }) => d.nasa_id && !usados.has("nasa:" + d.nasa_id) && !TERCEROS.test(`${d.title} ${d.description} ${d.photographer || ""} ${d.secondary_creator || ""}`))
    .map((c) => {
      // Relevancia: términos de la búsqueda en título/palabras clave (pesan más) y descripción
      const tit = `${c.d.title} ${(c.d.keywords || []).join(" ")}`.toLowerCase();
      const desc = String(c.d.description || "").toLowerCase();
      const fuerte = terminos.filter((t) => tit.includes(t)).length;
      const debil = terminos.filter((t) => desc.includes(t)).length;
      return { ...c, puntos: fuerte * 2 + debil, fuerte };
    })
    .filter((c) => c.fuerte >= Math.min(2, terminos.length) || (terminos.length > 2 && c.fuerte >= 1 && c.puntos >= terminos.length + 1))
    .sort((a, b) => b.puntos - a.puntos);
}

// Normaliza a JPG de máx. 2000 px por lado y crea el fondo ambiental 1080x1920 (recorte, desenfoque, más oscuro)
function prepararJpg(origen, archivo) {
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", origen, "-frames:v", "1", "-vf", "scale='if(gt(iw,ih),min(2000,iw),-2)':'if(gt(iw,ih),-2,min(2000,ih))'", "-q:v", "3", archivo]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", archivo, "-vf", "scale=540:960:force_original_aspect_ratio=increase,crop=540:960,boxblur=24:2,eq=brightness=-0.10:saturation=0.85,scale=1080:1920", "-q:v", "6", archivo.replace(/\.jpg$/, "-fondo.jpg")]);
  const [w, h] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", archivo]).toString().trim().split(",").map(Number);
  return [w, h];
}

function descargarNasa({ it, d }, archivo) {
  const lista = json(it.href);
  const elegir = (suf) => lista.find((u) => u.includes(suf));
  const url = (elegir("~large.jpg") || elegir("~orig.jpg") || elegir("~orig.png") || elegir("~medium.jpg") || "").replace("http://", "https://");
  if (!url) return null;
  const tmp = archivo + ".dl";
  curl(url, tmp);
  const [w, h] = prepararJpg(tmp, archivo);
  fs.rmSync(tmp);
  return {
    id: "nasa:" + d.nasa_id,
    fuente: "NASA Image and Video Library",
    titulo: d.title,
    url_pagina: `https://images.nasa.gov/details/${encodeURIComponent(d.nasa_id)}`,
    url_archivo: url,
    autor: d.photographer || d.secondary_creator || d.center || "NASA",
    licencia: "Dominio público (material de NASA; sin uso de logotipos ni respaldo implícito)",
    credito_corto: "NASA",
    ancho: w,
    alto: h,
  };
}

// ---------- Pexels (opcional): la autenticación la inyecta el proxy de red; aquí no hay ninguna clave ----------
const PEXELS_CAB = ["Authorization: proxy-injected"];
const LICENCIA_PEXELS = "Licencia Pexels (uso comercial gratuito)";

// Parseo de la respuesta de /v1/search (fotos) o /videos/search (vídeos) a candidatos uniformes
function parsearPexels(r) {
  const fotos = (r.photos || []).map((p) => ({
    tipo: "foto", pid: String(p.id), url_pagina: p.url, autor: p.photographer || "Pexels",
    titulo: p.alt || `Foto Pexels ${p.id}`, url_archivo: p.src?.large2x || p.src?.large || p.src?.original, ancho: p.width, alto: p.height,
  }));
  const videos = (r.videos || []).map((v) => {
    // MP4 SD de hasta 1080 px por el lado mayor; el más grande que cumpla
    const f = (v.video_files || [])
      .filter((x) => x.file_type === "video/mp4" && x.quality === "sd" && Math.max(x.width || 0, x.height || 0) <= 1080)
      .sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0))[0];
    return f && { tipo: "video", pid: String(v.id), url_pagina: v.url, autor: v.user?.name || "Pexels", titulo: `Vídeo Pexels ${v.id}`,
      url_archivo: f.link, ancho: f.width, alto: f.height, duracion_video: v.duration };
  }).filter(Boolean);
  return [...fotos, ...videos].filter((c) => c.url_archivo);
}

function pexelsActivo() {
  try {
    const cfg = YAML.parse(fs.readFileSync(path.join(RAIZ, "config/sistema.yaml"), "utf8"));
    if (!(cfg?.imagenes?.fuentes || []).includes("pexels")) return false;
    const code = execFileSync("curl", ["-s", "-o", "/dev/null", "-w", "%{http_code}", "--max-time", "15", "-H", PEXELS_CAB[0], "https://api.pexels.com/v1/search?query=test&per_page=1"]).toString().trim();
    if (code !== "200") console.error(`aviso: Pexels respondió ${code}; se omite`);
    return code === "200";
  } catch (err) {
    console.error(`aviso: Pexels no disponible: ${String(err.message).slice(0, 100)}`);
    return false;
  }
}

function buscarPexels(q, video) {
  const u = video ? `https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&per_page=10&orientation=portrait`
    : `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=15&orientation=portrait`;
  return parsearPexels(json(u, PEXELS_CAB)).filter((c) => !usados.has("pexels:" + c.pid));
}

function descargarPexels(c, archivo) {
  let ancho, alto, extra = {};
  const base = { id: "pexels:" + c.pid, fuente: "Pexels", titulo: c.titulo, url_pagina: c.url_pagina, url_archivo: c.url_archivo, autor: c.autor, licencia: LICENCIA_PEXELS, credito_corto: "Pexels" };
  if (c.tipo === "video") {
    const mp4 = archivo.replace(/\.jpg$/, ".mp4");
    curl(c.url_archivo, mp4);
    [ancho, alto] = prepararJpg(mp4, archivo); // primer fotograma: póster y fondo ambiental
    extra = { video: `assets/img/${path.basename(mp4)}`, duracion_video: Number(c.duracion_video) || Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4]).toString()) };
  } else {
    const tmp = archivo + ".dl";
    curl(c.url_archivo, tmp);
    [ancho, alto] = prepararJpg(tmp, archivo);
    fs.rmSync(tmp);
  }
  return { ...base, ...extra, ancho, alto };
}

// Prueba sin red del parseo de Pexels
if (archivoSim) {
  const cands = parsearPexels(JSON.parse(fs.readFileSync(path.resolve(archivoSim), "utf8")));
  console.log(JSON.stringify({ ok: true, simulado: true, candidatos: cands.map((c) => ({ id: "pexels:" + c.pid, tipo: c.tipo, autor: c.autor, url_pagina: c.url_pagina, url_archivo: c.url_archivo, licencia: LICENCIA_PEXELS })) }, null, 1));
  process.exit(0);
}

let FUENTES = ["nasa"];
try { FUENTES = YAML.parse(fs.readFileSync(path.join(RAIZ, "config/sistema.yaml"), "utf8"))?.imagenes?.fuentes || ["nasa"]; } catch {}
if (FUENTES.includes("pexels") && !pexelsActivo()) FUENTES = FUENTES.filter((f) => f !== "pexels");
if (!FUENTES.length) FUENTES = ["nasa"];

// Busca una imagen (o vídeo) para las consultas dadas, recorriendo las fuentes en orden
function conseguir(consultas, archivo, enEsteVideo, pexelsVideo) {
  for (const fuente of FUENTES) {
    for (const q of consultas) {
      try {
        if (fuente === "nasa") {
          for (const c of buscarNasa(q).filter(({ d }) => !enEsteVideo.has("nasa:" + d.nasa_id)).slice(0, 4)) {
            const rec = descargarNasa(c, archivo);
            if (rec && Math.max(rec.ancho, rec.alto) >= 900) return rec;
          }
        } else if (fuente === "pexels") {
          const cands = buscarPexels(q, pexelsVideo).filter((c) => !enEsteVideo.has("pexels:" + c.pid));
          for (const c of cands.slice(0, 3)) {
            const rec = descargarPexels(c, archivo);
            if (rec && Math.max(rec.ancho, rec.alto) >= 900) return rec;
          }
        }
      } catch (err) {
        console.error(`aviso: búsqueda "${q}" (${fuente}) falló: ${String(err.message).slice(0, 120)}`);
      }
    }
  }
  return null;
}

const lista = (v) => [].concat(v || []).filter(Boolean);
const resultado = { escenas: [] };
const enEsteVideo = new Set();
guion.escenas.forEach((e, i) => {
  // Si la escena trae diagrama, no se usan las búsquedas generales de respaldo (se dibuja el diagrama)
  const consultas = [...lista(e.busqueda_imagen), ...(e.diagrama ? [] : lista(guion.busquedas_imagen))];
  const rec = consultas.length ? conseguir(consultas, path.join(destino, `e${i}.jpg`), enEsteVideo, e.pexels_video === true) : null;
  if (rec) {
    enEsteVideo.add(rec.id);
    const salida = { escena: i, archivo: `assets/img/e${i}.jpg`, consulta: consultas[0], ...rec };
    if (e.busqueda_imagen_b) {
      const qb = lista(e.busqueda_imagen_b);
      const recB = conseguir(qb, path.join(destino, `e${i}b.jpg`), enEsteVideo, false);
      if (recB) { enEsteVideo.add(recB.id); salida.b = { archivo: `assets/img/e${i}b.jpg`, consulta: qb[0], ...recB }; }
      else console.error(`aviso: escena ${i}: no se encontró la imagen B`);
    }
    resultado.escenas.push(salida);
  } else {
    resultado.escenas.push({ escena: i, archivo: null, consulta: consultas[0] || null });
  }
});
// Escenas sin imagen: reutiliza otra imagen del mismo vídeo (la plantilla cambia el encuadre y el movimiento),
// salvo que la escena traiga `diagrama` (la plantilla dibuja el diagrama) o sea comparativa
const conArchivo = resultado.escenas.filter((r) => r.archivo && !r.b);
resultado.escenas.forEach((r, i) => {
  if (r.archivo || !conArchivo.length || guion.escenas[i].diagrama) return;
  const otra = conArchivo[(i + 1) % conArchivo.length];
  resultado.escenas[i] = { ...otra, escena: i, consulta: r.consulta, reutilizada: true };
});
fs.writeFileSync(path.join(dir, "recursos.json"), JSON.stringify(resultado, null, 1));
console.log(JSON.stringify({ ok: true, escenas: resultado.escenas.length, con_imagen: resultado.escenas.filter((r) => r.archivo).length, fuentes: FUENTES }));
