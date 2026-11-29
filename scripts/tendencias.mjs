// Descarga tendencias gratis (cero tokens) para el ciclo semanal: Google Trends diario por país.
// Uso: node scripts/tendencias.mjs   → marketing/tendencias/AAAA-MM-DD.json
import { execFileSync } from "node:child_process";
import { ruta, escribirJSON, fechaSV } from "./lib/comun.mjs";

const PAISES = { SV: "El Salvador", MX: "México", GT: "Guatemala", CO: "Colombia", US: "EE. UU." };
const salida = { fecha: fechaSV(), fuente: "Google Trends (RSS público)", paises: {} };
const quitar = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
for (const [geo, nombre] of Object.entries(PAISES)) {
  try {
    const xml = execFileSync("curl", ["-sSfL", "--max-time", "30", `https://trends.google.com/trending/rss?geo=${geo}`]).toString();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
      const b = m[1];
      const t = (re) => quitar((b.match(re) || [])[1] || "");
      return { tema: t(/<title>([\s\S]*?)<\/title>/), trafico: t(/<ht:approx_traffic>([\s\S]*?)<\/ht:approx_traffic>/), noticia: t(/<ht:news_item_title>([\s\S]*?)<\/ht:news_item_title>/) };
    });
    salida.paises[geo] = { nombre, temas: items.slice(0, 20) };
  } catch (e) { salida.paises[geo] = { nombre, error: String(e.message).slice(0, 120) }; }
}
escribirJSON(ruta("marketing/tendencias", `${salida.fecha}.json`), salida);
console.log(JSON.stringify({ ok: true, archivo: `marketing/tendencias/${salida.fecha}.json`, paises: Object.keys(salida.paises).length }));
