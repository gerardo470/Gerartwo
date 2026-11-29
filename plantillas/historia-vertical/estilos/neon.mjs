// Neón: trazos con glow (tres anchos transparentes superpuestos) sobre negro.
const W = 1400;
const COL = { ciudad: ["#ff3df0", "#19f0ff"], bosque: ["#3dff9a", "#19f0ff"], habitacion: ["#a56bff", "#ffb347"], carretera: ["#19f0ff", "#ff7a3d"] };
export function escena(c) {
  const { i, amb, azar: az, capa, T, ini, dur, r2 } = c;
  const [c1, c2] = COL[amb] || COL.ciudad;
  let n = 0;
  const trazo = (d, col, opts = {}) => {
    const id = `e${i}-n${n++}`;
    const p = (w, o) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-opacity="${o}" stroke-linejoin="round" stroke-linecap="round" ${opts.dash ? `stroke-dasharray="${opts.dash}"` : 'pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"'}/>`;
    const t0 = r2(ini + 0.1 + (opts.retraso ?? n * 0.12));
    if (opts.dash) T(`tl.fromTo("#${id}", {opacity: 0}, {opacity: 1, duration: 0.5}, ${t0});`);
    else T(`tl.to("#${id} path", {strokeDashoffset: 0, duration: ${r2(opts.dur ?? 0.9)}, ease: "power2.inOut"}, ${t0});`);
    return `<g id="${id}">${p(18, 0.10)}${p(8, 0.28)}${p(3, 1)}</g>`;
  };
  const sky = (a) => { let d = `M-20 ${a.base}`, x = -20; while (x < W) { const w = 60 + az() * 90, h = a.hMin + az() * (a.hMax - a.hMin); d += ` L${r2(x)} ${r2(a.base - h)} L${r2(x + w)} ${r2(a.base - h)}`; x += w; } return d + ` L${W + 20} ${a.base}`; };
  let h = `<div class="capa-completa" style="background:radial-gradient(90% 55% at 50% 55%, #0c0a22, #02020a 70%)"></div>`;
  const S = (inner) => `<svg viewBox="0 0 ${W} 1920" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  // Rejilla de suelo común (líneas hacia el punto de fuga)
  let suelo = "";
  for (let k = -8; k <= 8; k++) suelo += trazo(`M${700 + k * 40} 1240 L${700 + k * 190} 1920`, c2, { retraso: 0.2, dur: 0.7 });
  for (let k = 1; k <= 5; k++) { const y = 1240 + Math.pow(k / 5, 2) * 680; suelo += trazo(`M-20 ${r2(y)} L${W + 20} ${r2(y)}`, c2, { retraso: 0.3, dur: 0.7 }); }
  if (amb === "ciudad") {
    h += capa("a", S(trazo(sky({ base: 1240, hMin: 200, hMax: 520 }), c1) + trazo("M-20 1240 L1420 1240", c2)), 80);
    let v = ""; for (let k = 0; k < 14; k++) v += `<circle cx="${Math.round(60 + az() * 1280)}" cy="${Math.round(900 + az() * 320)}" r="4" fill="${c2}"/>`;
    h += capa("b", S(trazo(sky({ base: 1240, hMin: 450, hMax: 900 }), c2, { retraso: 0.5 }) + v), 170);
  } else if (amb === "bosque") {
    let d = "M-20 1240"; for (let x = -20; x < W; x += 110) { const t = 300 + az() * 420; d += ` L${x + 40} ${1240 - t} L${x + 80} ${1240 - t * 0.5} L${x + 60} ${1240 - t * 0.5} L${x + 100} ${1240 - t * 0.15} L${x} ${1240 - t * 0.15} L${x + 10} 1240`; }
    h += capa("a", S(trazo(d, c1) + trazo("M840 380 a90 90 0 1 0 0.1 0", c2, { retraso: 0 })), 120);
  } else if (amb === "habitacion") {
    h += capa("a", S(trazo("M560 420 L890 420 L890 890 L560 890 Z M725 420 L725 890 M560 655 L890 655", c2) + trazo("M120 1330 L720 1330 L720 1500 L120 1500 Z M120 1250 L120 1500 M120 1250 L260 1250", c1, { retraso: 0.5 }) + trazo("M1000 560 L1190 560 L1190 1240 L1000 1240 Z", c1, { retraso: 0.8 }) + trazo("M800 1330 L830 1260 L770 1260 Z", c2, { retraso: 1 })), 90);
  } else {
    let r = trazo("M690 1240 L-120 1920 M710 1240 L1520 1920", c1) + trazo("M700 1240 L700 1920", c2, { dash: "40 50" });
    for (const lado of [-1, 1]) for (let k = 1; k < 5; k++) { const t = Math.pow(k / 5, 1.7), y = 1240 + t * 650, x = 700 + lado * (60 + t * 700), a = 80 + t * 420; r += trazo(`M${r2(x)} ${r2(y)} L${r2(x)} ${r2(y - a)} L${r2(x - lado * (30 + t * 90))} ${r2(y - a)}`, c2, { retraso: 0.4 + k * 0.1, dur: 0.5 }); }
    h += capa("a", S(trazo("M-20 1240 L300 1000 L520 1160 L760 920 L1000 1140 L1420 980", c2, { retraso: 0 })), 60);
    h += capa("ruta", S(r), 0, { origen: "50% 65%", zoom: 1.1 });
    return h;
  }
  h += capa("suelo", S(suelo), 0);
  return h;
}
