// Tipografía cinética: las palabras clave entran una a una con fuerza.
const FONDOS = [["#07080d", "#0f1320"], ["#0b0614", "#1a1030"], ["#05100f", "#0b2422"], ["#100a06", "#241810"]];
export function escena(c) {
  const { i, ini, dur, g, azar, T, r2, esc, enfasis } = c;
  let texto = (g.texto_pantalla || "").trim() || g.narracion.split(/\s+/).slice(0, 2).join(" ");
  // Palabras; las marcadas *así* (o la última) van en azul
  const marcadas = [];
  const palabras = texto.split(/\s+/).map((w, k) => { const m = /^\*(.+)\*$/.exec(w); if (m) marcadas.push(k); return (m ? m[1] : w.replace(/\*/g, "")); });
  const fuerte = marcadas.length ? marcadas : [palabras.length - 1];
  const largo = Math.max(...palabras.map((w) => w.length));
  const tam = Math.round(Math.max(110, Math.min(300, 768 / (largo * 0.42), 540 / (palabras.length * 0.98))));
  const [a, b] = FONDOS[(i + Math.floor(azar() * 4)) % FONDOS.length];
  const par = [];
  palabras.forEach((w, k) => {
    par.push(`<span id="e${i}-w${k}" class="tip-pal${fuerte.includes(k) ? " fuerte" : ""}" style="font-size:${tam}px">${esc(w)}</span>`);
    const t0 = r2(ini + 0.18 + k * 0.2);
    const rot = r2((azar() - 0.5) * 10);
    T(`tl.fromTo("#e${i}-w${k}", {opacity: 0, scale: 1.7, y: ${r2(-50 + azar() * 100)}, rotation: ${rot}}, {opacity: 1, scale: 1, y: 0, rotation: 0, duration: 0.32, ease: "power4.out"}, ${t0});`);
    T(`tl.fromTo("#e${i}-w${k}", {x: ${k % 2 ? 10 : -10}}, {x: 0, duration: 0.18, ease: "power2.out"}, ${r2(t0 + 0.12)});`);
  });
  T(`tl.fromTo("#e${i}-bloque", {scale: 1}, {scale: 1.05, duration: ${dur}, ease: "none"}, ${ini});`);
  T(`tl.fromTo("#e${i}-linea", {scaleX: 0}, {scaleX: 1, duration: 0.5, ease: "power3.out"}, ${r2(ini + 0.25 + palabras.length * 0.2)});`);
  T(`tl.fromTo("#e${i}-num", {y: 40}, {y: -40, duration: ${dur}, ease: "none"}, ${ini});`);
  return `<div class="tip-fondo" style="background:linear-gradient(170deg,${a},${b})"></div>
<div id="e${i}-num" class="tip-num">${i + 1}</div>
<div id="e${i}-bloque" class="tip-bloque">${par.join("")}</div>
<div id="e${i}-linea" class="tip-linea"></div>`;
}
