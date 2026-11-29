// Compara la revisión de Sonnet con la de Opus (prueba en sombra) y la anota (cero tokens).
// Uso: node scripts/comparar-revisiones.mjs <id>   → añade una línea a registro/experimento-modelos.jsonl
// Si no hay revision-opus.json, no hace nada.
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { ruta, leerJSON, agregarLinea, fechaSV, salir } from "./lib/comun.mjs";

const id = process.argv[2];
if (!id) salir({ ok: false, error: "uso: comparar-revisiones.mjs <id>" }, 1);
const dir = ruta("trabajo", id);
if (!fs.existsSync(path.join(dir, "revision-opus.json"))) salir({ ok: true, nada: "no hay revision-opus.json" });
const son = leerJSON(path.join(dir, "revision.json"), {});
const opu = leerJSON(path.join(dir, "revision-opus.json"), {});
const resumen = (r) => ({ veredicto: r.veredicto || "?", en_serie: r.parece_en_serie || "?", n_cambios: (r.cambios || []).length });
const s = resumen(son), o = resumen(opu);
let costo = {};
try {
  const c = JSON.parse(execFileSync("node", [ruta("scripts/consumo.mjs")], { encoding: "utf8" }));
  if (c.ok) costo = { revisor_sonnet_tokens: c.agentes["revisor@sonnet"] ?? null, revisor_opus_tokens: c.agentes["revisor@opus"] ?? null };
} catch {}
const linea = {
  fecha: fechaSV(), video: id, sonnet: s, opus: o,
  coinciden: s.veredicto === o.veredicto && s.en_serie === o.en_serie,
  opus_vio_mas: (o.veredicto !== "aprobado" && s.veredicto === "aprobado") || (o.en_serie === "sí" && s.en_serie !== "sí"),
  costo,
};
agregarLinea(ruta("registro/experimento-modelos.jsonl"), linea);
salir({ ok: true, ...linea });
