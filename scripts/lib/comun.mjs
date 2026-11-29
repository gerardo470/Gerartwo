// Utilidades comunes de los scripts (cero tokens).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const ruta = (...p) => path.join(RAIZ, ...p);
export const leerJSON = (f, porDefecto) => {
  try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { if (porDefecto !== undefined) return porDefecto; throw new Error(`no pude leer ${f}`); }
};
export const escribirJSON = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(d, null, 1) + "\n"); };
export const leerYAML = (f) => YAML.parse(fs.readFileSync(f, "utf8"));
export const config = () => ({ sistema: leerYAML(ruta("config/sistema.yaml")), presupuesto: leerYAML(ruta("config/presupuesto.yaml")) });
export const agregarLinea = (f, obj) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.appendFileSync(f, JSON.stringify(obj) + "\n"); };
export const leerLineas = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);

// Fecha y hora en El Salvador (UTC-6, sin horario de verano)
export const OFFSET_SV = -6;
export const ahoraSV = (d = new Date()) => new Date(d.getTime() + OFFSET_SV * 3600e3);
export const fechaSV = (d = new Date()) => ahoraSV(d).toISOString().slice(0, 10);
export const diaSemanaSV = (d = new Date()) => ahoraSV(d).getUTCDay(); // 0 = domingo
// "AAAA-MM-DD" + "HH:MM" (hora SV) → ISO UTC
export const isoDesdeSV = (fecha, hora) => new Date(`${fecha}T${hora}:00.000-06:00`).toISOString();

export const salir = (obj, codigo = 0) => { console.log(JSON.stringify(obj, null, 0)); process.exit(codigo); };
export const fallo = (mensaje, detalle) => salir({ ok: false, error: mensaje, detalle: detalle ? String(detalle).slice(0, 400) : undefined }, 1);
