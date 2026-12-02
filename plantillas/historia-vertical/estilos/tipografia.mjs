// Tipografía cinética: las palabras clave entran una a una con fuerza.
const FONDOS = [["#07080d", "#0f1320"], ["#0b0614", "#1a1030"], ["#05100f", "#0b2422"], ["#100a06", "#241810"]];
export function escena(c) {
  const { i, ini, dur, libreDesde, libreHasta, g, azar, T, r2, esc, enfasis } = c;
  let texto = (g.texto_pantalla || "").trim() || g.narracion.split(/\s+/).slice(0, 2).join(" ");
  // Palabras; las marcadas *así* (o la última) van en azul
  const marcadas = [];
  const palabras = texto.split(/\s+/).map((w, k) => { const m = /^\*(.+)\*$/.exec(w); if (m) marcadas.push(k); return (m ? m[1] : w.replace(/\*/g, "")); });
  const fuerte = marcadas.length ? marcadas : [palabras.length - 1];
  const largo = Math.max(...palabras.map((w) => w.length));
  // Una palabra a la vez, centrada en su zona (y 320–880): nunca se encima con otra ni con los subtítulos (y ≥ 1040)
  const tam = Math.round(Math.max(110, Math.min(300, 700 / (largo * 0.46))));
  const [a, b] = FONDOS[(i + Math.floor(azar() * 4)) % FONDOS.length];
  const k_ = palabras.length;
  const fin = libreHasta; // se apaga antes de la mezcla con la escena siguiente / de la tarjeta final
  const hueco = Math.max(0.45, (fin - libreDesde) / k_);
  const par = [];
  palabras.forEach((w, k) => {
    par.push(`<span id="e${i}-w${k}" class="tip-pal${fuerte.includes(k) ? " fuerte" : ""}" style="font-size:${tam}px">${esc(w)}</span>`);
    const t0 = r2(libreDesde + k * hueco);
    const t1 = r2(Math.min(fin, Math.max(t0 + 0.45, libreDesde + (k + 1) * hueco - 0.08)));
    const rot = r2((azar() - 0.5) * 6);
    T(`tl.fromTo("#e${i}-w${k}", {opacity: 0, scale: 1.35, y: ${r2(-40 + azar() * 80)}, rotation: ${rot}}, {opacity: 1, scale: 1, y: 0, rotation: 0, duration: 0.3, ease: "power4.out"}, ${t0});`);
    T(`tl.to("#e${i}-w${k}", {opacity: 0, duration: 0.08, ease: "none"}, ${r2(t1 - 0.08)}); tl.set("#e${i}-w${k}", {opacity: 0}, ${t1});`);
  });
  T(`tl.fromTo("#e${i}-linea", {scaleX: 0}, {scaleX: 1, duration: 0.5, ease: "power3.out"}, ${r2(libreDesde + 0.1)});`);
  T(`tl.set("#e${i}-linea", {opacity: 0}, ${r2(fin)});`);
  return `<div class="tip-fondo" style="background:linear-gradient(170deg,${a},${b})"></div>
<div class="tip-bloque">${par.join("")}</div>
<div id="e${i}-linea" class="tip-linea"></div>`;
}
