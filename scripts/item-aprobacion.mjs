// Arma el documento que verá Gerardo en la página de aprobación (cero tokens).
// Uso: node scripts/item-aprobacion.mjs <id> video=<url> tiktok=<url> instagram=<url> youtube=<url> facebook=<url> [cuadricula=<url>]
// Escribe trabajo/<id>/item.json → el jefe lo sube con ArtifactData set (collection "videos", doc_id <id>, file_path).
import path from "node:path";
import { ruta, leerJSON, escribirJSON, config, fallo } from "./lib/comun.mjs";

const [id, ...pares] = process.argv.slice(2);
if (!id) fallo("uso: item-aprobacion.mjs <id> video=<url> tiktok=<url> ...");
const urls = Object.fromEntries(pares.map((p) => p.split(/=(.*)/s).slice(0, 2)));
if (!urls.video) fallo("falta la URL del vídeo subido (video=<url>)");
const dir = ruta("trabajo", id);
const { sistema } = config();
const guion = leerJSON(path.join(dir, "guion.json"));
const textos = leerJSON(path.join(dir, "textos.json"));
const resumen = leerJSON(path.join(dir, "resumen.json"));
const revision = leerJSON(path.join(dir, "revision.json"), {});
const recursos = leerJSON(path.join(dir, "recursos.json"), { escenas: [] });
// Si hubo un arreglo después de la revisión, la tarjeta lo dice (no "cambios")
const arreglo = leerJSON(path.join(dir, "arreglo.json"), null);
if (arreglo && revision.veredicto === "cambios") {
  revision.veredicto = "corregido";
  revision.notas = `${revision.notas || ""} Cambios aplicados: ${arreglo.resumen || arreglo.que || "sí"}`.trim();
}
const opus = leerJSON(path.join(dir, "revision-opus.json"), null);
if (opus) revision.notas = `${revision.notas || ""} · Opus (prueba): ${opus.veredicto || "?"} · ¿en serie? ${opus.parece_en_serie || "?"}`.trim();
const ahora = new Date();
const caduca = new Date(ahora.getTime() + (sistema.aprobacion?.caduca_horas || 48) * 3600e3);

const tipoContenido = guion.tipo === "historia" ? "historia" : guion.tipo === "anuncio" ? "anuncio" : "curiosidad";
const item = {
  id, tipo: "video", tipo_contenido: tipoContenido, marca: tipoContenido === "anuncio" ? String(guion.marca || "").toLowerCase().replace(/\s*sv$/, "").trim() : "Esto funciona así",
  ...(tipoContenido === "historia" ? { serie: guion.serie_id, parte: guion.parte, total_partes: guion.total_partes, titulo_serie: guion.titulo_serie } : {}),
  ...(tipoContenido === "anuncio" ? { productos: (guion.productos || []).map((p) => ({ nombre: p.nombre, asset_id: p.asset_id || null })) } : {}),
  titulo: guion.titulo, tema: guion.tema || guion.titulo, formato: guion.formato, estilo: guion.estilo,
  voz: resumen.voz, experimento: guion.experimento || null, prueba_ig: !!guion.prueba_ig,
  etiqueta_ia: !!sistema.publicacion.etiqueta_ia,
  creado: ahora.toISOString(), caduca: caduca.toISOString(), estado: "pendiente", nota: "",
  duracion_s: resumen.duracion_s, peso_mb: resumen.peso_mb,
  video: { url: urls.video },
  portadas: Object.fromEntries(sistema.publicacion.redes.filter((r) => urls[r]).map((r) => [r, urls[r]])),
  portada_cuadricula: urls.cuadricula || null,
  redes: textos,
  datos: guion.datos || [],
  imagenes: [...new Map((recursos.escenas || []).flatMap((x) => (x.b ? [x, x.b] : [x])).filter((r) => r.archivo && !r.reutilizada).map((r) => [r.id, { titulo: r.titulo, fuente: r.fuente, licencia: r.licencia, url: r.url_pagina }])).values()],
  revision: { veredicto: revision.veredicto || "sin revisión", en_serie: revision.parece_en_serie || "?", notas: revision.notas || "", ...(opus ? { opus: { veredicto: opus.veredicto || "?", en_serie: opus.parece_en_serie || "?", nota: opus.notas || "" } } : {}) },
  version_de: guion.version_de || null,
};
escribirJSON(path.join(dir, "item.json"), item);
console.log(JSON.stringify({ ok: true, item: `trabajo/${id}/item.json`, caduca: item.caduca }));
