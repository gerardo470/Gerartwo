// Papel recortado: formas con sombra suave y textura de grano hecha con CSS.
const PAL = {
  ciudad: { cielo: "#f2b66d", sol: "#e4572e", c: ["#d98c5f", "#8c4a4a", "#4a2c3d"], vent: "#fbe3a1" },
  bosque: { cielo: "#cfe3c2", sol: "#f6e7b4", c: ["#7fae8b", "#3f7a62", "#1f4a3f"], vent: "#fbe3a1" },
  habitacion: { cielo: "#e8d5b5", sol: "#f6e7b4", c: ["#b98b66", "#7c5a48", "#4a3430"], vent: "#a9cbe0" },
  carretera: { cielo: "#f0a58a", sol: "#fbe3a1", c: ["#b5655f", "#6f3d52", "#3a2540"], vent: "#fbe3a1" },
};
const div = (cls, x, y, w, h, bg, extra = "") => `<div class="p ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};${extra}"></div>`;
export function escena(c) {
  const { i, amb, azar: az, capa, T, ini, dur, r2 } = c;
  const P = PAL[amb] || PAL.ciudad;
  const L = (n, inner, dx) => `<div id="e${i}-${n}" class="capa-completa">${inner}</div>` + (T(`tl.fromTo("#e${i}-${n}", {x: ${-dx / 2}}, {x: ${dx / 2}, duration: ${dur}, ease: "none"}, ${ini});`), "");
  let h = `<div class="capa-completa" style="background:${P.cielo}"></div>`;
  // Sol/luna y nubes de papel
  let fondo = div("", 600 + Math.round(az() * 120), 480 + Math.round(az() * 80), 240, 240, P.sol, "border-radius:50%");
  for (let k = 0; k < 3; k++) fondo += div("", Math.round(az() * 900), 380 + Math.round(az() * 500), 220 + Math.round(az() * 120), 56, "#ffffff", "border-radius:30px;opacity:.7");
  h += L("fondo", fondo, 60);
  let medio = "", cerca = "";
  if (amb === "ciudad") {
    for (let x = -40, k = 0; x < 1100; k++) { const w = 120 + Math.round(az() * 90), alto = 380 + Math.round(az() * 520); medio += div("", x, 1500 - alto, w, alto + 300, P.c[k % 2], "border-radius:6px 6px 0 0");
      for (let vy = 1500 - alto + 30; vy < 1460; vy += 60) for (let vx = x + 18; vx < x + w - 30; vx += 40) if (az() < 0.35) medio += div("", vx, vy, 20, 30, P.vent, "box-shadow:none;border-radius:3px"); x += w + 10; }
    cerca = div("", -60, 1600, 1200, 400, P.c[2], "border-radius:60px 60px 0 0");
  } else if (amb === "bosque") {
    for (let k = 0; k < 8; k++) { const x = -40 + k * 150 + Math.round(az() * 60), alto = 500 + Math.round(az() * 400); medio += div("", x + 55, 1500 - 120, 24, 220, P.c[2]) + div("", x, 1500 - alto, 140, alto - 60, P.c[k % 2], "border-radius:50% 50% 45% 45% / 70% 70% 30% 30%"); }
    cerca = div("", -200, 1580, 1500, 600, P.c[2], "border-radius:50%") + div("", 700, 1160, 70, 500, "#2a1c1a") + div("", 560, 900, 350, 420, P.c[1], "border-radius:50%");
  } else if (amb === "habitacion") {
    medio = div("", 560, 420, 330, 470, P.vent, "border:16px solid #6b4a38") + div("", 560, 640, 330, 12, "#6b4a38") + div("", 718, 420, 12, 470, "#6b4a38") + div("", 0, 1450, 1080, 500, P.c[1]) + div("", 90, 1230, 620, 260, P.c[0], "border-radius:30px") + div("", 110, 1180, 180, 90, "#f7f0e1", "border-radius:40px");
    cerca = div("", 800, 1260, 120, 230, P.c[2], "border-radius:12px") + div("", 780, 1060, 160, 140, "#f6e7b4", "border-radius:50% 50% 12px 12px") + div("", -60, 1640, 1200, 360, P.c[2], "border-radius:40px 40px 0 0");
  } else {
    medio = div("", -300, 1000, 1000, 500, P.c[0], "border-radius:50%") + div("", 400, 1080, 1100, 460, P.c[1], "border-radius:50%");
    cerca = div("", -200, 1300, 1500, 900, P.c[2], "border-radius:50%") + div("", 380, 1250, 320, 700, "#2b2b36", "border-radius:140px 140px 0 0");
    for (let k = 0; k < 5; k++) cerca += div("", 530 + k * 6, 1330 + k * 120, 14 + k * 8, 60 + k * 14, "#f7f0e1", "box-shadow:none");
  }
  h += L("medio", medio, 140) + L("cerca", cerca, 240) + `<div class="p-grano"></div>`;
  return h;
}
