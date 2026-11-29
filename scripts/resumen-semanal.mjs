// Resumen semanal corto para Gerardo (cero tokens): gasto, producción y resultados + informe del director.
// Uso: node scripts/resumen-semanal.mjs  → trabajo/informe.json (documento para la página)
import fs from "node:fs";
import { ruta, leerJSON, leerLineas, escribirJSON, fechaSV } from "./lib/comun.mjs";

const hoy = fechaSV();
const hace7 = fechaSV(new Date(Date.now() - 7 * 864e5));
const ej = leerLineas(ruta("registro/ejecuciones.jsonl")).filter((e) => e.fecha > hace7);
const vids = Object.values(leerJSON(ruta("registro/videos.json"), { videos: {} }).videos).filter((v) => String(v.creado || "").slice(0, 10) > hace7);
const suma = (f) => ej.reduce((a, e) => a + (Number(f(e)) || 0), 0);
const cuenta = (est) => vids.filter((v) => v.estado === est).length;
const costo = suma((e) => e.consumo?.costo_equivalente_usd);
const informeDir = ruta("marketing/informes", `${hoy}.md`);
const textoDir = fs.existsSync(informeDir) ? fs.readFileSync(informeDir, "utf8") : "(El Director de Crecimiento no dejó informe esta semana.)";
const metricas = fs.existsSync(ruta("metricas")) ? fs.readdirSync(ruta("metricas")).filter((f) => f.endsWith(".json")).sort().pop() : null;
const texto = [
  `RESUMEN DE LA SEMANA (${hace7} → ${hoy})`,
  ``,
  `Gasto de Claude: ${ej.length} ejecuciones · costo equivalente ${costo.toFixed(2)} USD · ${Math.round(suma((e) => e.tokens_subagentes) / 1000)}k tokens de subagentes.`,
  `Promedio por vídeo: ${vids.length ? (costo / vids.length).toFixed(2) : "—"} USD equivalentes.`,
  `Producción: ${vids.length} vídeos · aprobados ${cuenta("aprobado")} · cambios ${cuenta("cambios")} · descartados ${cuenta("descartado")} · caducados ${cuenta("caducado")} · pendientes ${cuenta("pendiente")}.`,
  `Fallos: ${ej.filter((e) => e.estado === "error").length} · sobre presupuesto: ${ej.filter((e) => e.sobre_presupuesto).length}.`,
  `Resultados: ${metricas ? "ver métricas " + metricas : "sin métricas reales todavía (sube capturas en la página)"}.`,
  ``,
  `—— Informe del Director de Crecimiento ——`,
  textoDir,
].join("\n");
const id = `informe-${hoy}`;
escribirJSON(ruta("trabajo/informe.json"), { id, tipo: "informe", titulo: `Informe semanal ${hoy}`, texto, creado: new Date().toISOString(), estado: "pendiente", nota: "" });
console.log(JSON.stringify({ ok: true, id, archivo: "trabajo/informe.json" }));
