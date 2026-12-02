// Publicación oficial y gratis en Instagram (Reels) y Facebook (Reels de página), cuentas propias.
// Uso: node scripts/publicar-meta.mjs [--simular] [--listar] [--solo instagram|facebook] [--id <paquete>]
//      node scripts/publicar-meta.mjs --probar <archivo.mp4>   (prueba privada: no publica nada, no toca paquetes)
//   --probar   lee cuenta/página/cupo, crea un contenedor de Instagram (sin media_publish) y un borrador de Facebook.
//   Solo se publican paquetes de tipo curiosidad o historia (cuentas de "Esto funciona así"); los anuncios se saltan.
//   --sonda    solo lectura: comprueba que el token llega y lee el usuario de Instagram y el nombre de la página.
//   --listar   solo muestra qué toca publicar ahora (video/portada a descargar), sin escribir nada.
//   --simular  recorre todo con respuestas falsas, sin red (y sin tocar la config real si faltan ids).
// Variable GERARTWO_RAIZ: carpeta raíz alternativa (para pruebas en copia temporal).
//
// Qué hace (cero tokens): lee paquetes/aprobados.json, toma lo que "toca" (hora programada entre -3 h y +75 min respecto a ahora;
// más viejo de 3 h = "vencido", no se publica), sube el MP4 de trabajo/publicar/<id>.mp4 y marca publicado.<red>.
// Nunca publica dos veces: marca cada paso en el archivo apenas ocurre y retoma un contenedor a medias.
//
// SIN CLAVES AQUÍ. El proxy de red del entorno inyecta el token:
//   - graph.facebook.com  → se envía "Authorization: Bearer proxy-injected" (el proxy cambia el valor).
//   - rupload.facebook.com → se envía "Authorization: <prefijo> proxy-injected". Meta documenta "OAuth <token>" para rupload.
//     El prefijo se puede cambiar con GERARTWO_META_RUPLOAD_PREFIX (por defecto OAuth). Si el proxy solo permite guardar
//     la clave como "Bearer", el script reintenta solo con Bearer cuando rupload rechaza OAuth.
//   Un solo token de PÁGINA de larga duración (no caduca) sirve para Facebook e Instagram (ver docs/GUIA-META.md).
//
// Endpoints (verificados por búsqueda 29-nov-2026; prueba en vivo con --probar):
//  Instagram Reels (subida reanudable) https://developers.facebook.com/documentation/instagram-platform/content-publishing/resumable-uploads
//    1) POST graph.facebook.com/{v}/{ig_user_id}/media  media_type=REELS & upload_type=resumable & caption & share_to_feed=true
//       [& thumb_offset=<ms>] [& trial_params={"graduation_strategy":"MANUAL"}]  → {id, uri}
//    2) POST {uri} (rupload.facebook.com/ig-api-upload/{v}/{id})  cabeceras Authorization: OAuth …, offset: 0, file_size: <bytes>; cuerpo = MP4
//    3) GET  graph.facebook.com/{v}/{id}?fields=status_code  hasta FINISHED (ERROR/EXPIRED = fallo)
//    4) POST graph.facebook.com/{v}/{ig_user_id}/media_publish  creation_id={id}   → {id}   5) GET /{media}?fields=permalink
//    Portada: cover_url exige URL pública (los archivos son privados) → se usa thumb_offset (el fotograma 0 ya es el gancho).
//    Reel de prueba: trial_params (compatible con la API desde dic-2025, graduación MANUAL en la app).
//  Facebook Reels de página https://developers.facebook.com/docs/video-api/guides/reels-publishing
//    1) POST graph.facebook.com/{v}/{page_id}/video_reels  upload_phase=start → {video_id, upload_url}
//    2) POST {upload_url} (rupload.facebook.com/video-upload/{v}/{video_id})  Authorization: OAuth …, offset: 0, file_size; cuerpo = MP4
//    3) POST graph.facebook.com/{v}/{page_id}/video_reels  upload_phase=finish & video_id & video_state=PUBLISHED & description
//    4) GET  /{video_id}?fields=status,permalink_url  (ready = listo)
//  Límites de la API: Instagram 100 publicaciones/24 h, Facebook Reels 30/24 h. Aquí: max_por_dia_por_red de config/sistema.yaml.
//  Etiqueta "Información de IA": NO hay parámetro en la API (no encontrado en la documentación) → se anota en incidencias.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { RAIZ, leerJSON, escribirJSON, leerYAML, fechaSV } from "./lib/comun.mjs";

const BASE = process.env.GERARTWO_RAIZ ? path.resolve(process.env.GERARTWO_RAIZ) : RAIZ;
const R = (...p) => path.join(BASE, ...p);
const arg = (k, d = null) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const SIM = process.argv.includes("--simular");
const SOLO = arg("--solo");
const SOLO_ID = arg("--id");
const MARGEN_MS = 3 * 3600e3;
const ADELANTO_MS = 75 * 60e3; // se publica hasta 75 min antes de la hora programada (la tarea corre 18:23)
const TIPOS_PUBLICABLES = ["curiosidad", "historia"];
const PREFIJO_RUPLOAD = process.env.GERARTWO_META_RUPLOAD_PREFIX || "OAuth";
const dormir = (ms) => new Promise((r) => setTimeout(r, SIM ? 0 : ms));
const salir = (o, c = 0) => { console.log(JSON.stringify(o)); process.exit(c); };

// ---------- Red (curl, para respetar el proxy del entorno) ----------
function curl({ metodo = "POST", url, campos = {}, cabeceras = [], archivo = null }) {
  const a = ["-sS", "--max-time", archivo ? "900" : "60", "-X", metodo, "-w", "\n%{http_code}"];
  for (const h of cabeceras) a.push("-H", h);
  if (archivo) a.push("--data-binary", `@${archivo}`);
  else if (metodo === "GET") { a.push("-G"); for (const [k, v] of Object.entries(campos)) a.push("--data-urlencode", `${k}=${v}`); }
  else for (const [k, v] of Object.entries(campos)) a.push("--data-urlencode", `${k}=${v}`);
  a.push(url);
  const r = spawnSync("curl", a, { encoding: "utf8", maxBuffer: 50e6 });
  if (r.status !== 0) return { status: 0, json: { error: { message: `sin conexión: ${(r.stderr || "").trim().slice(0, 200)}`, code: "RED" } } };
  const i = r.stdout.lastIndexOf("\n");
  const cuerpo = r.stdout.slice(0, i), status = Number(r.stdout.slice(i + 1));
  let json; try { json = JSON.parse(cuerpo); } catch { json = { error: { message: cuerpo.slice(0, 200) || `HTTP ${status}`, code: "NOJSON" } }; }
  return { status, json };
}

// Respuestas falsas para --simular
const simEstado = { sondeos: 0 };
function falso({ metodo, url, campos }) {
  if (/rupload\.facebook\.com/.test(url)) return { status: 200, json: { success: true } };
  if (/\/media_publish$/.test(url)) return { status: 200, json: { id: "SIM_MEDIA_1" } };
  if (/\/video_reels$/.test(url)) return campos.upload_phase === "start"
    ? { status: 200, json: { video_id: "SIM_VID_1", upload_url: "https://rupload.facebook.com/video-upload/v0/SIM_VID_1" } }
    : { status: 200, json: { success: true } };
  if (/\/media$/.test(url)) return { status: 200, json: { id: "SIM_CONT_1", uri: "https://rupload.facebook.com/ig-api-upload/v0/SIM_CONT_1" } };
  if (/SIM_CONT_1$/.test(url)) return { status: 200, json: { status_code: ++simEstado.sondeos < 2 ? "IN_PROGRESS" : "FINISHED" } };
  if (/SIM_MEDIA_1$/.test(url)) return { status: 200, json: { permalink: "https://www.instagram.com/reel/SIMULADO/" } };
  if (/SIM_VID_1$/.test(url)) return { status: 200, json: { status: { video_status: "ready" }, permalink_url: "/reel/SIMULADO" } };
  if (/\/me$/.test(url)) return { status: 200, json: { id: "SIM" } };
  return { status: 404, json: { error: { message: `simulación sin respuesta para ${metodo} ${url}` } } };
}
const llamar = (p) => (SIM ? falso(p) : curl(p));

// Cabeceras: el token real lo pone el proxy
const CAB_GRAPH = ["Authorization: Bearer proxy-injected"];
let prefijoRupload = PREFIJO_RUPLOAD;
const cabRupload = (bytes) => [`Authorization: ${prefijoRupload} proxy-injected`, "offset: 0", `file_size: ${bytes}`, "Content-Type: application/octet-stream"];
const errTxt = (r) => r.json?.error ? `${r.json.error.message || "error"}${r.json.error.code ? ` (código ${r.json.error.code})` : ""}` : `HTTP ${r.status}`;
const esAuth = (r) => [190, 102, 104, 200, 10].includes(Number(r.json?.error?.code)) || r.status === 401 || (r.status === 403 && r.json?.error?.code === "NOJSON");

// ---------- Datos ----------
const archivoPaq = R("paquetes/aprobados.json");
const aprobados = leerJSON(archivoPaq, { paquetes: [] });
const sistema = leerYAML(R("config/sistema.yaml"));
const meta = sistema.meta || {};
const tope = sistema.publicacion?.max_por_dia_por_red || 1;
const REDES = ["instagram", "facebook"].filter((r) => !SOLO || SOLO === r);
const V = meta.version || "v25.0";
const ahora = new Date();
const hoy = fechaSV(ahora);
const guardar = () => escribirJSON(archivoPaq, aprobados);
const incidencias = [];
const nota = (txt) => incidencias.push(`- ${hoy} ${txt}`);
const graph = (ruta, metodo, campos = {}) => llamar({ metodo, url: `https://graph.facebook.com/${V}/${ruta}`, campos, cabeceras: CAB_GRAPH });

// ---------- --sonda: solo lectura (no toca paquetes). Comprueba que el token de Meta llegó a la tarea ----------
if (process.argv.includes("--sonda")) {
  const sal = { ok: false, instagram: "falta meta.ig_user_id", facebook: "falta meta.page_id" };
  let codigo = null, igOk = false, fbOk = false;
  if (meta.ig_user_id) {
    const r = graph(meta.ig_user_id, "GET", { fields: "username" });
    if (r.json?.username) { sal.instagram = `@${r.json.username}`; igOk = true; } else { sal.instagram = errTxt(r); codigo ??= r.json?.error?.code ?? r.status; }
  }
  if (meta.page_id) {
    const r = graph(meta.page_id, "GET", { fields: "name" });
    if (r.json?.name) { sal.facebook = r.json.name; fbOk = true; } else { sal.facebook = errTxt(r); codigo ??= r.json?.error?.code ?? r.status; }
  }
  sal.ok = igOk && fbOk;
  if (codigo !== null) sal.codigo_meta = codigo;
  salir(sal, sal.ok ? 0 : 1);
}

// ---------- --probar: prueba privada (no publica nada, no toca paquetes ni registro) ----------
if (process.argv.includes("--probar")) {
  const mp4 = arg("--probar");
  if (!mp4 || !fs.existsSync(mp4)) salir({ ok: false, mensaje: "Uso: --probar <archivo.mp4> (el archivo no existe)." }, 1);
  const g = (ruta, metodo = "GET", campos = {}) => graph(ruta, metodo, campos);
  const pasos = [];
  const paso = (nombre, ok, detalle) => { pasos.push({ nombre, ok, detalle }); console.log(`${ok ? "OK   " : "FALLÓ"} ${nombre}: ${detalle}`); };
  if (!SIM && (!meta.ig_user_id || !meta.page_id)) salir({ ok: false, mensaje: "Faltan meta.ig_user_id / meta.page_id en config/sistema.yaml." }, 1);
  const IGp = meta.ig_user_id || "SIM_IG", PGp = meta.page_id || "SIM_PAGE";
  const r1 = g(IGp, "GET", { fields: "username" });
  paso("Instagram (usuario)", !r1.json?.error && !!r1.json?.username, r1.json?.username ? `@${r1.json.username}` : errTxt(r1));
  const r2 = g(PGp, "GET", { fields: "name" });
  paso("Facebook (página)", !r2.json?.error && !!r2.json?.name, r2.json?.name || errTxt(r2));
  const r3 = g(`${IGp}/content_publishing_limit`, "GET", { fields: "quota_usage,config" });
  const d3 = r3.json?.data?.[0];
  paso("Instagram (cupo de publicación)", !r3.json?.error, d3 ? `usado ${d3.quota_usage} de ${d3.config?.quota_total ?? "?"} en ${(d3.config?.quota_duration ?? 0) / 3600} h` : errTxt(r3));
  // Instagram: contenedor reanudable, subir, esperar FINISHED. NUNCA media_publish.
  let rup190 = false;
  try {
    const c = g(`${IGp}/media`, "POST", { media_type: "REELS", upload_type: "resumable", caption: "PRUEBA PRIVADA (no publicar)", share_to_feed: "true", thumb_offset: "0" });
    if (c.json?.error || !c.json?.id) throw new Error(`crear contenedor: ${errTxt(c)}`);
    paso("Instagram: crear contenedor", true, `id ${c.json.id}`);
    const uri = c.json.uri || `https://rupload.facebook.com/ig-api-upload/${V}/${c.json.id}`;
    try { subir(uri, mp4, false); paso("Instagram: subir a rupload", true, "archivo recibido"); }
    catch (e) { if (/190|401/.test(e.message)) rup190 = true; paso("Instagram: subir a rupload", false, e.message); throw new Error("sin subida"); }
    let est = "?", det = "";
    for (let i = 0; i < 20; i++) {
      const s = g(c.json.id, "GET", { fields: "status_code,status" });
      est = s.json?.status_code || (s.json?.error ? `error ${errTxt(s)}` : "?"); det = s.json?.status || "";
      if (["FINISHED", "ERROR", "EXPIRED"].includes(est) || s.json?.error) break;
      await dormir(10000);
    }
    paso("Instagram: procesamiento", est === "FINISHED", `${est}${det ? ` (${det})` : ""}; contenedor sin publicar, caduca solo en 24 h`);
  } catch (e) { if (e.message !== "sin subida") paso("Instagram", false, e.message); }
  // Facebook: start, subir, finish como BORRADOR (nunca PUBLISHED)
  try {
    if (rup190) throw new Error("omitido: rupload ya devolvió 190/401");
    const st = g(`${PGp}/video_reels`, "POST", { upload_phase: "start" });
    if (st.json?.error || !st.json?.video_id) throw new Error(`start: ${errTxt(st)}`);
    paso("Facebook: iniciar subida", true, `video ${st.json.video_id}`);
    try { subir(st.json.upload_url || `https://rupload.facebook.com/video-upload/${V}/${st.json.video_id}`, mp4, false); paso("Facebook: subir a rupload", true, "archivo recibido"); }
    catch (e) { if (/190|401/.test(e.message)) rup190 = true; paso("Facebook: subir a rupload", false, e.message); throw new Error("sin subida"); }
    const base = { upload_phase: "finish", video_id: st.json.video_id, video_state: "DRAFT", description: "PRUEBA PRIVADA (borrador, no publicar)" };
    let fin = g(`${PGp}/video_reels`, "POST", { ...base, published: "false" });
    let nota2 = "DRAFT + published=false";
    if (fin.json?.error) { const e1 = errTxt(fin); fin = g(`${PGp}/video_reels`, "POST", base); nota2 = `DRAFT (published=false rechazado: ${e1})`; }
    paso("Facebook: finish como borrador", !fin.json?.error && fin.json?.success !== false, fin.json?.error ? errTxt(fin) : nota2);
  } catch (e) { if (e.message !== "sin subida") paso("Facebook", false, e.message); }
  if (rup190) console.log("rupload devolvió 190/401: cambiar prefijo del secreto de rupload.facebook.com (OAuth <-> Bearer) en el entorno.");
  salir({ ok: pasos.every((p) => p.ok), simulacion: SIM, pasos, rupload_auth: rup190 ? "cambiar prefijo del secreto de rupload.facebook.com" : undefined }, 0);
}


// ---------- Qué toca hoy ----------
const publicadosHoy = (red) => aprobados.paquetes.filter((p) => p.publicado?.[red]?.fecha && fechaSV(new Date(p.publicado[red].fecha)) === hoy).length;
const tareas = [];
const resumen = { ok: true, simulacion: SIM, publicado: [], vencidos: [], omitidos: [], errores: [], incidencias: [] };
for (const p of aprobados.paquetes) {
  if (SOLO_ID && p.id !== SOLO_ID) continue;
  for (const red of REDES) {
    const cfg = p.redes?.[red];
    if (!cfg?.programado_iso || p.publicado?.[red]) continue;
    const tipo = String(p.tipo || p.tipo_contenido || "curiosidad").toLowerCase();
    if (!TIPOS_PUBLICABLES.includes(tipo)) {
      if (!p.omitido_tipo) { p.omitido_tipo = ahora.toISOString(); nota(`${tipo} de ${p.marca || p.id}: publícalo a mano en @estrato_sv/@chains_sv (sus cuentas aún no están conectadas).`); }
      resumen.omitidos.push({ id: p.id, red, motivo: `tipo "${tipo}" no se publica solo` });
      continue;
    }
    const dt = ahora.getTime() - new Date(cfg.programado_iso).getTime();
    if (dt < -ADELANTO_MS) continue; // todavía falta más de 75 min
    if (dt > MARGEN_MS) {
      p.vencido ||= {};
      if (!p.vencido[red]) { p.vencido[red] = ahora.toISOString(); resumen.vencidos.push({ id: p.id, red }); nota(`${p.id} (${red}): vencido, pasaron más de 3 h de la hora programada. No se publicó. Si lo quieres, publícalo a mano.`); }
      continue;
    }
    if ((p.intentos?.[red] || 0) >= 3) { resumen.omitidos.push({ id: p.id, red, motivo: "3 intentos fallidos" }); continue; }
    tareas.push({ p, red, cfg });
  }
}
if (process.argv.includes("--listar")) salir({ ok: true, tocan: tareas.map((t) => ({ id: t.p.id, red: t.red, video: t.p.video?.url || null, portada: t.p.portadas?.[t.red] || null })), vencidos: resumen.vencidos }); // solo mira, no escribe
guardar();

function cerrar() {
  if (incidencias.length && !SIM) {
    fs.mkdirSync(path.dirname(R("paquetes/incidencias.md")), { recursive: true });
    fs.appendFileSync(R("paquetes/incidencias.md"), incidencias.join("\n") + "\n");
  }
  resumen.incidencias = incidencias;
  guardar();
  escribirJSON(R("trabajo/publicados.json"), resumen.publicado);
  salir(resumen, 0);
}
if (!tareas.length) { resumen.mensaje = "Nada que publicar ahora."; cerrar(); }

// ---------- Configuración y token (solo si hay algo que publicar) ----------
const faltan = [];
if (!SIM) {
  if (REDES.includes("instagram") && tareas.some((t) => t.red === "instagram") && !meta.ig_user_id) faltan.push("meta.ig_user_id (en config/sistema.yaml)");
  if (REDES.includes("facebook") && tareas.some((t) => t.red === "facebook") && !meta.page_id) faltan.push("meta.page_id (en config/sistema.yaml)");
  if (faltan.length) {
    resumen.falta = faltan;
    resumen.mensaje = `Falta configurar: ${faltan.join(", ")}. Sigue docs/GUIA-META.md y pásame esos números. No se publicó nada.`;
    cerrar();
  }
  const sonda = curl({ metodo: "GET", url: `https://graph.facebook.com/${V}/me`, campos: { fields: "id" }, cabeceras: CAB_GRAPH });
  if (sonda.json?.error || sonda.status !== 200) {
    const e = sonda.json?.error;
    resumen.falta = [esAuth(sonda) || e?.code === "NOJSON" ? "token de Meta" : "conexión con graph.facebook.com"];
    resumen.mensaje = esAuth(sonda) || e?.code === "NOJSON"
      ? "Falta la llave (token) de Meta o ya no sirve. Guárdala con el formulario seguro como dice docs/GUIA-META.md (host graph.facebook.com y rupload.facebook.com). No se publicó nada."
      : `No pude hablar con Meta (${errTxt(sonda)}). Revisa que graph.facebook.com y rupload.facebook.com estén permitidos en la red del entorno. No se publicó nada.`;
    cerrar();
  }
}
const IG = meta.ig_user_id || "SIM_IG";
const PAGE = meta.page_id || "SIM_PAGE";

// Sube el archivo a rupload (con reintento de prefijo si rechaza OAuth)
function subir(uri, mp4, fallback = true) {
  const bytes = fs.statSync(mp4).size;
  let r = llamar({ metodo: "POST", url: uri, campos: {}, cabeceras: cabRupload(bytes), archivo: mp4 });
  if (fallback && !SIM && (esAuth(r) || r.status === 401 || r.status === 403) && prefijoRupload !== "Bearer") {
    prefijoRupload = "Bearer";
    r = llamar({ metodo: "POST", url: uri, campos: {}, cabeceras: cabRupload(bytes), archivo: mp4 });
    if (!r.json?.error) nota(`rupload aceptó el token como "Bearer" (no "OAuth"): pon GERARTWO_META_RUPLOAD_PREFIX=Bearer en el entorno para ahorrar un intento.`);
  }
  for (let i = 0; i < 2 && !SIM && (r.status === 400 || r.status >= 500 || r.status === 0); i++) {
    // rupload a veces responde 400/5xx justo después de crear el contenedor: espera y reintenta
    spawnSync("sleep", [String(20 * (i + 1))]);
    r = llamar({ metodo: "POST", url: uri, campos: {}, cabeceras: cabRupload(bytes), archivo: mp4 });
  }
  if (r.json?.error || r.status >= 400) throw new Error(`falló la subida del archivo: ${errTxt(r)}`);
}

async function publicarInstagram({ p, cfg }, mp4) {
  const est = (p.en_curso ||= {});
  let cont = est.instagram;
  if (!cont) {
    const campos = { media_type: "REELS", upload_type: "resumable", caption: String(cfg.texto || p.titulo || "").slice(0, 2200), share_to_feed: "true", thumb_offset: "0" };
    if (p.prueba_ig) campos.trial_params = JSON.stringify({ graduation_strategy: "MANUAL" });
    let r = graph(`${IG}/media`, "POST", campos);
    if (campos.trial_params && r.json?.error?.code === 10) {
      // La app no tiene permiso para "reels de prueba": se sube como reel normal (ya aprobado por Gerardo)
      delete campos.trial_params; p.prueba_ig = false;
      nota(`${p.id} (instagram): Meta no permite "reel de prueba" con esta app (código 10); se subió como reel normal.`);
      r = graph(`${IG}/media`, "POST", campos);
    }
    if (r.json?.error || !r.json?.id) throw new Error(`no se creó el contenedor de Instagram: ${errTxt(r)}`);
    cont = est.instagram = { id: r.json.id, uri: r.json.uri || `https://rupload.facebook.com/ig-api-upload/${V}/${r.json.id}`, subido: false };
    guardar();
  }
  if (!cont.subido) { subir(cont.uri, mp4); cont.subido = true; guardar(); }
  let listo = false;
  for (let i = 0; i < 40; i++) { // hasta ~10 min
    const s = graph(cont.id, "GET", { fields: "status_code,status" });
    const c = s.json?.status_code;
    if (c === "FINISHED") { listo = true; break; }
    if (c === "ERROR" || c === "EXPIRED") { delete est.instagram; guardar(); throw new Error(`Instagram rechazó el vídeo (${c}: ${s.json?.status || "sin detalle"})`); }
    await dormir(15000);
  }
  if (!listo) throw new Error("Instagram sigue procesando el vídeo; se retoma en la próxima ejecución (no se publicó).");
  const pub = graph(`${IG}/media_publish`, "POST", { creation_id: cont.id });
  if (pub.json?.error || !pub.json?.id) throw new Error(`no se pudo publicar en Instagram: ${errTxt(pub)}`);
  delete est.instagram;
  const info = graph(pub.json.id, "GET", { fields: "permalink" });
  return { id: pub.json.id, permalink: info.json?.permalink || null, prueba: !!p.prueba_ig };
}

async function publicarFacebook({ p, cfg }, mp4) {
  const est = (p.en_curso ||= {});
  let v = est.facebook;
  if (!v) {
    const r = graph(`${PAGE}/video_reels`, "POST", { upload_phase: "start" });
    if (r.json?.error || !r.json?.video_id) throw new Error(`no se inició la subida a Facebook: ${errTxt(r)}`);
    v = est.facebook = { id: r.json.video_id, url: r.json.upload_url || `https://rupload.facebook.com/video-upload/${V}/${r.json.video_id}`, subido: false };
    guardar();
  }
  if (!v.subido) { subir(v.url, mp4); v.subido = true; guardar(); }
  const fin = graph(`${PAGE}/video_reels`, "POST", { upload_phase: "finish", video_id: v.id, video_state: "PUBLISHED", description: String(cfg.texto || p.titulo || "") });
  if (fin.json?.error || fin.json?.success === false) throw new Error(`no se pudo publicar en Facebook: ${errTxt(fin)}`);
  delete est.facebook;
  guardar(); // ya está publicado: no repetir aunque falle lo que sigue
  let permalink = null;
  for (let i = 0; i < 12; i++) {
    const s = graph(v.id, "GET", { fields: "status,permalink_url" });
    if (s.json?.permalink_url) permalink = s.json.permalink_url.startsWith("http") ? s.json.permalink_url : `https://www.facebook.com${s.json.permalink_url}`;
    const st = s.json?.status?.video_status;
    if (st === "ready" || st === "error") break;
    await dormir(10000);
  }
  // Portada de Facebook: no hay llamada documentada para Reels; se deja el fotograma 0 (el gancho). Cambiarla a mano si hace falta.
  return { id: v.id, permalink };
}

// ---------- Recorrido ----------
for (const t of tareas) {
  const { p, red } = t;
  if (publicadosHoy(red) >= tope) { resumen.omitidos.push({ id: p.id, red, motivo: `tope de ${tope} al día` }); continue; }
  const mp4 = R("trabajo/publicar", `${p.id}.mp4`);
  if (!fs.existsSync(mp4)) {
    if (SIM) fs.mkdirSync(path.dirname(mp4), { recursive: true }), fs.writeFileSync(mp4, "mp4 falso");
    else { resumen.omitidos.push({ id: p.id, red, motivo: "falta trabajo/publicar/<id>.mp4 (el jefe debe descargarlo)" }); continue; }
  }
  try {
    const r = red === "instagram" ? await publicarInstagram(t, mp4) : await publicarFacebook(t, mp4);
    p.publicado ||= {};
    p.publicado[red] = { fecha: new Date().toISOString(), id: r.id, permalink: r.permalink };
    guardar();
    resumen.publicado.push({ id: p.id, red, titulo: p.titulo, fecha: p.publicado[red].fecha, id_publicacion: r.id, permalink: r.permalink, reel_de_prueba: !!r.prueba });
    if (p.etiqueta_ia) nota(`${p.id} (${red}): activa a mano la etiqueta "Información de IA" (la API no lo permite). Enlace: ${r.permalink || "búscalo en tu perfil"}`);
    if (p.prueba_ig && red === "instagram") nota(`${p.id} (instagram): se subió como Reel de prueba (trial); gradúalo a mano en la app si funciona bien.`);
  } catch (e) {
    p.intentos ||= {}; p.intentos[red] = (p.intentos[red] || 0) + 1;
    guardar();
    resumen.errores.push({ id: p.id, red, error: String(e.message).slice(0, 300) });
    nota(`${p.id} (${red}): no se pudo publicar (${String(e.message).slice(0, 200)}). Intento ${p.intentos[red]} de 3.`);
  }
}
resumen.mensaje = `${resumen.publicado.length} publicado(s), ${resumen.errores.length} con error, ${resumen.vencidos.length} vencido(s).`;
cerrar();
