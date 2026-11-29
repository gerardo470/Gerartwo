// Busca y descarga imágenes LIBRES para cada escena (cero tokens) y guarda fuente + licencia.
// Uso: node scripts/imagenes.mjs <carpeta-trabajo>
// Fuente actual: NASA Image and Video Library (dominio público). Pexels se activa en fase 2 si hay clave.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const dir = path.resolve(process.argv[2]);
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const guion = JSON.parse(fs.readFileSync(path.join(dir, "guion.json"), "utf8"));
const destino = path.join(dir, "proyecto/assets/img");
fs.mkdirSync(destino, { recursive: true });

const REG = path.join(RAIZ, "registro/recursos.jsonl");
const usados = new Set(
  fs.existsSync(REG) ? fs.readFileSync(REG, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).id) : []
);

const curl = (url, out) =>
  execFileSync("curl", ["-sSfL", "--max-time", "60", "-A", "GerartwoBot/1.0 (contenido educativo)", ...(out ? ["-o", out] : []), url], {
    maxBuffer: 50 * 1024 * 1024,
  });
const json = (url) => JSON.parse(curl(url).toString("utf8"));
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

function descargarNasa({ it, d }, archivo) {
  const lista = json(it.href);
  const elegir = (suf) => lista.find((u) => u.includes(suf));
  const url = (elegir("~large.jpg") || elegir("~orig.jpg") || elegir("~orig.png") || elegir("~medium.jpg") || "").replace("http://", "https://");
  if (!url) return null;
  const tmp = archivo + ".dl";
  curl(url, tmp);
  // Normaliza a JPG de máx. 2000 px por lado (las fotos grandes ralentizan el render)
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-vf", "scale='if(gt(iw,ih),min(2000,iw),-2)':'if(gt(iw,ih),-2,min(2000,ih))'", "-q:v", "3", archivo]);
  fs.rmSync(tmp);
  // Fondo ambiental 1080x1920: recorte central, desenfoque fuerte y más oscuro (sin filtros CSS en la plantilla)
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", archivo, "-vf", "scale=540:960:force_original_aspect_ratio=increase,crop=540:960,boxblur=24:2,eq=brightness=-0.10:saturation=0.85,scale=1080:1920", "-q:v", "6", archivo.replace(/\.jpg$/, "-fondo.jpg")]);
  const [w, h] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", archivo]).toString().trim().split(",").map(Number);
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

const resultado = { escenas: [] };
const enEsteVideo = new Set();
guion.escenas.forEach((e, i) => {
  const consultas = [].concat(e.busqueda_imagen || [], guion.busquedas_imagen || []).filter(Boolean);
  let rec = null;
  for (const q of consultas) {
    try {
      const candidatos = buscarNasa(q).filter(({ d }) => !enEsteVideo.has(d.nasa_id));
      for (const c of candidatos.slice(0, 4)) {
        rec = descargarNasa(c, path.join(destino, `e${i}.jpg`));
        if (rec && Math.max(rec.ancho, rec.alto) >= 900) break;
        rec = null;
      }
    } catch (err) {
      console.error(`aviso: búsqueda "${q}" falló: ${String(err.message).slice(0, 120)}`);
    }
    if (rec) break;
  }
  if (rec) {
    enEsteVideo.add(rec.id.slice(5));
    resultado.escenas.push({ escena: i, archivo: `assets/img/e${i}.jpg`, consulta: consultas[0], ...rec });
  } else {
    resultado.escenas.push({ escena: i, archivo: null, consulta: consultas[0] || null });
  }
});
// Escenas sin imagen: reutiliza otra imagen del mismo vídeo (la plantilla cambia el encuadre y el movimiento)
const conArchivo = resultado.escenas.filter((r) => r.archivo);
resultado.escenas.forEach((r, i) => {
  if (r.archivo || !conArchivo.length) return;
  const otra = conArchivo[(i + 1) % conArchivo.length];
  resultado.escenas[i] = { ...otra, escena: i, consulta: r.consulta, reutilizada: true };
});
fs.writeFileSync(path.join(dir, "recursos.json"), JSON.stringify(resultado, null, 1));
const conImagen = conArchivo.length;
console.log(JSON.stringify({ ok: true, escenas: resultado.escenas.length, con_imagen: conImagen }));
