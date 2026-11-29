// Siluetas planas en SVG con capas de paralaje. Ambientes: ciudad, bosque, habitacion, carretera.
const W = 1400;
const persona = (x, y, h, col) => {
  const r = h * 0.085;
  return `<g fill="${col}"><circle cx="${x}" cy="${y - h + r}" r="${r}"/><path d="M${x - h * .13} ${y - h * .80} Q${x} ${y - h * .87} ${x + h * .13} ${y - h * .80} L${x + h * .11} ${y - h * .42} L${x + h * .07} ${y} L${x + h * .015} ${y} L${x} ${y - h * .38} L${x - h * .015} ${y} L${x - h * .07} ${y} L${x - h * .11} ${y - h * .42} Z"/></g>`;
};
const rect = (x, y, w, h, f, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${extra}/>`;
const cielo = (a, b, extra = "") => `<div class="capa-completa" style="background:linear-gradient(180deg,${a},${b})">${extra}</div>`;
function edificios(az, base, hMin, hMax, wMin, wMax, fill, ventanas) {
  let s = "", x = -20;
  while (x < W) {
    const w = Math.round(wMin + az() * (wMax - wMin)), h = Math.round(hMin + az() * (hMax - hMin));
    s += rect(x, base - h, w, h + 400, fill);
    if (ventanas) for (let vy = base - h + 30; vy < base - 30; vy += 46) for (let vx = x + 14; vx < x + w - 24; vx += 32) if (az() < 0.22) s += rect(vx, vy, 14, 22, "#ffd27a", 'opacity=".85"');
    x += w + Math.round(az() * 10);
  }
  return s;
}
function pinos(az, base, hMin, hMax, fill, paso) {
  let s = "";
  for (let x = -40; x < W + 40; x += paso * (0.7 + az() * 0.6)) {
    const h = hMin + az() * (hMax - hMin), w = h * 0.38, y = base;
    s += `<polygon fill="${fill}" points="${x},${y - h} ${x + w * .5},${y - h * .55} ${x + w * .28},${y - h * .55} ${x + w * .7},${y - h * .22} ${x + w * .4},${y - h * .22} ${x + w},${y} ${x - w},${y} ${x - w * .4},${y - h * .22} ${x - w * .7},${y - h * .22} ${x - w * .28},${y - h * .55} ${x - w * .5},${y - h * .55}"/>`;
  }
  return s + rect(0, base - 2, W, 500, fill);
}
const colinas = (az, base, amp, fill) => {
  const p = [];
  for (let x = 0; x <= W; x += 140) p.push(`${x},${Math.round(base - az() * amp)}`);
  return `<polygon fill="${fill}" points="${p.join(" ")} ${W},1920 0,1920"/>`;
};
const svg = (inner) => `<svg viewBox="0 0 ${W} 1920" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

export function escena(c) {
  const { i, amb, azar: az, capa, T, ini, dur, r2 } = c;
  const luna = (x, y, r, col) => `<circle cx="${x}" cy="${y}" r="${r * 2.2}" fill="${col}" opacity=".12"/><circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`;
  let h = "";
  if (amb === "ciudad") {
    h += cielo("#12183a", "#8a4a62") + capa("luna", svg(luna(900, 560, 80, "#ffe9c4")), 20);
    h += capa("lejos", svg(edificios(az, 1400, 260, 620, 70, 130, "#2c2c5a", false)), 70);
    h += capa("medio", svg(edificios(az, 1560, 360, 900, 90, 170, "#14152e", true)), 150);
    h += capa("cerca", svg(rect(0, 1560, W, 400, "#05050c") + rect(1000, 1500, 150, 60, "#05050c") + rect(1030, 1420, 6, 80, "#05050c") + persona(520, 1560, 330, "#05050c")), 260);
  } else if (amb === "bosque") {
    h += cielo("#06131a", "#255c60") + capa("luna", svg(luna(300, 520, 90, "#dff7f0")), 20);
    h += capa("lejos", svg(pinos(az, 1380, 420, 620, "#12383d", 60)), 60);
    h += capa("niebla", svg(rect(0, 1250, W, 220, "rgba(190,230,230,.10)") + rect(0, 1420, W, 160, "rgba(190,230,230,.08)")), 120);
    h += capa("medio", svg(pinos(az, 1540, 560, 900, "#0a2227", 90)), 160);
    h += capa("cerca", svg(pinos(az, 1920, 900, 1300, "#03080a", 260) + persona(780, 1760, 330, "#000")), 280);
  } else if (amb === "habitacion") {
    h += cielo("#1b1424", "#2d2336");
    h += capa("fondo", svg(rect(0, 1480, W, 500, "#120d19") + rect(560, 420, 330, 470, "#5f86b8", 'opacity=".55"') + rect(560, 420, 330, 470, "none", 'stroke="#0d0a14" stroke-width="14"') + rect(718, 420, 14, 470, "#0d0a14") + rect(560, 640, 330, 14, "#0d0a14") + `<polygon points="560,890 890,890 1100,1760 330,1760" fill="#9ec3ee" opacity=".10"/>` + rect(1010, 560, 180, 920, "#0b0810") + rect(1190, 580, 10, 880, "#ffd9a0", 'opacity=".7"')), 60);
    h += capa("medio", svg(rect(120, 1300, 600, 190, "#0a0710") + rect(120, 1230, 130, 90, "#241a30") + rect(100, 1480, 20, 100, "#0a0710") + rect(720, 1380, 130, 110, "#0a0710") + `<circle cx="785" cy="1290" r="70" fill="#ffc46b" opacity=".18"/>` + `<polygon points="750,1380 820,1380 800,1290 770,1290" fill="#ffc46b" opacity=".85"/>` + persona(930, 1480, 360, "#05030a")), 130);
    h += capa("cerca", svg(rect(0, 1700, W, 300, "#040208") + rect(160, 1420, 70, 500, "#040208") + rect(160, 1420, 300, 60, "#040208")), 220);
  } else { // carretera
    let est = ""; for (let k = 0; k < 40; k++) est += `<circle cx="${Math.round(az() * W)}" cy="${Math.round(az() * 900)}" r="${r2(1 + az() * 1.8)}" fill="#fff" opacity="${r2(0.3 + az() * 0.6)}"/>`;
    h += cielo("#080c22", "#4a3556");
    h += capa("lejos", svg(est + colinas(az, 1130, 160, "#151a38")), 40);
    h += capa("medio", svg(colinas(az, 1180, 120, "#0b0f26")), 90);
    const cx = 700; let ruta = `<polygon points="${cx - 18},1130 ${cx + 18},1130 ${cx + 760},1920 ${cx - 760},1920" fill="#17171f"/>`;
    for (let k = 0; k < 9; k++) { const t0 = Math.pow(k / 9, 1.8), t1 = Math.pow((k + 0.5) / 9, 1.8), y0 = 1130 + t0 * 790, y1 = 1130 + t1 * 790; ruta += `<polygon points="${cx - 2 - t0 * 14},${y0} ${cx + 2 + t0 * 14},${y0} ${cx + 2 + t1 * 14},${y1} ${cx - 2 - t1 * 14},${y1}" fill="#e8d9a0"/>`; }
    for (const lado of [-1, 1]) for (let k = 1; k < 6; k++) { const t = Math.pow(k / 6, 1.7), y = 1130 + t * 790, x = cx + lado * (40 + t * 640), a = 60 + t * 520; ruta += rect(x - 4 - t * 10, y - a, 8 + t * 20, a, "#05060c"); }
    ruta += `<circle cx="${cx}" cy="1128" r="60" fill="#ffd27a" opacity=".16"/>` + persona(cx + 230, 1390, 150, "#05060c");
    h += capa("ruta", svg(ruta), 0, { origen: "50% 62%", zoom: 1.12 });
  }
  return h;
}
