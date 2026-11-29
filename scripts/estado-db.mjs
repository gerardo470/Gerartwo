// Prepara el documento de estado para la colección `estado` de la página (oficina).
// Lee estado/estado.json y escribe trabajo/estado-db.json. Imprime el doc_id.
// El jefe lo sube con ArtifactData "set" (solo altas nuevas, un documento por cambio).
import { ruta, leerJSON, escribirJSON, fallo } from "./lib/comun.mjs";

const e = leerJSON(ruta("estado/estado.json"), null);
if (!e || !e.agentes) fallo("no hay estado/estado.json: corre scripts/estado.mjs primero");
const actualizado = e.actualizado || new Date().toISOString();
const id = "e-" + actualizado.replace(/:/g, "").replace(/\.\d+/, "");
const agentes = {};
for (const [k, v] of Object.entries(e.agentes)) agentes[k] = { estado: v.estado || "libre", tarea: String(v.tarea || "").slice(0, 120), desde: v.desde || actualizado };
const doc = { agentes, ejecucion: e.ejecucion || null, actualizado };
escribirJSON(ruta("trabajo/estado-db.json"), doc);
console.log(id);
