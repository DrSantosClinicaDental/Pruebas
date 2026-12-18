// Animaciones de procedimientos dentales: corte 3D (estilo caricatura limpia) de un
// premolar inferior con encía y hueso. Todo se modela en el plano (r, y) del corte
// y se gira alrededor del eje del diente. Unidades: mm. y = 0 en la unión amelocementaria.
import * as THREE from 'three';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PC = window.polygonClipping;
const W = 1080, H = 1920;

// ---------- utilidades ----------
const ss = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = k => 1 - Math.pow(1 - k, 3);
const spl = (pts, n) => new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getSpacedPoints(n).map(v => [Math.max(0, v.x), v.y]);
const MP = ring => [[ring]];
const RECT = (r0, y0, r1, y1) => MP([[r0, y0], [r1, y0], [r1, y1], [r0, y1]]);
const BAND = (y0, y1) => RECT(0, y0, 30, y1);
const vacio = m => !m || !m.length;
// polygon-clipping a veces falla con segmentos casi alineados: se reintenta redondeando y, si no, con un desplazamiento mínimo
const redondear = (m, q, dx = 0) => m.map(poly => poly.map(ring => ring.map(([x, y]) => [Math.round((x + (x > 1e-6 ? dx : 0)) * q) / q, Math.round((y + dx) * q) / q])));
function seguro(op, args) {
  try { return op(...args); } catch (e) {}
  for (const [q, dx] of [[1e5, 0], [1e4, 0], [1e4, 3e-4], [1e3, 0]]) { try { return op(...args.map((m, i) => redondear(m, q, i ? dx : 0))); } catch (e) {} }
  console.warn('boolean falló'); return op === PC.difference || op === PC.intersection ? args[0] : [].concat(...args);
}
const U = (...a) => { a = a.filter(x => !vacio(x)); return a.length ? seguro(PC.union, a) : []; };
const I = (a, b) => vacio(a) || vacio(b) ? [] : seguro(PC.intersection, [a, b]);
const D = (a, ...b) => { if (vacio(a)) return []; b = b.filter(x => !vacio(x)); return b.length ? seguro(PC.difference, [a, ...b]) : a; };
function resample(pts, n) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const out = []; let k = 0;
  for (let i = 0; i < n; i++) { const s = L[L.length - 1] * i / (n - 1); while (k < L.length - 2 && L[k + 1] < s) k++; const f = (s - L[k]) / ((L[k + 1] - L[k]) || 1); out.push([lerp(pts[k][0], pts[k + 1][0], f), lerp(pts[k][1], pts[k + 1][1], f)]); }
  return out;
}
function offset(pts, d) { // desplaza una polilínea hacia su derecha (afuera, para contornos que suben por r > 0)
  return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [Math.max(0, p[0] + d * dy / l), p[1] - d * dx / l]; });
}
function enPoligono(pt, mp) {
  for (const poly of mp) { let dentro = false;
    for (const ring of poly) { for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) dentro = !dentro; } }
    if (dentro) return true; }
  return false;
}

// ---------- anatomía (premolar inferior; medidas de referencia de Wheeler) ----------
const ROOT = spl([[0, -14.5], [0.45, -14.3], [0.95, -13.4], [1.6, -11], [2.3, -7.5], [2.95, -4], [3.3, -1.6], [3.5, 0]], 90);
const CROWN = spl([[3.5, 0], [3.65, 0.8], [3.92, 2.0], [3.9, 3.4], [3.6, 4.9], [3.1, 6.3], [2.5, 7.5], [2.05, 8.0], [1.55, 7.75], [0.95, 6.8], [0.4, 6.0], [0, 5.8]], 130);
const DEJ = spl([[3.5, 0], [3.35, 1.0], [3.15, 2.4], [2.95, 3.8], [2.6, 5.0], [2.15, 5.9], [1.85, 6.05], [1.45, 5.8], [0.8, 4.95], [0, 4.75]], 90);
const PULP = spl([[0, -14.0], [0.12, -13.9], [0.22, -12.5], [0.4, -9], [0.58, -5], [0.72, -1.5], [0.92, 0.2], [1.18, 1.3], [1.3, 2.3], [1.16, 3.0], [0.85, 2.65], [0.4, 2.42], [0, 2.4]], 110);
const TOOTH = MP([...ROOT, ...CROWN.slice(1)]);
const DCORE = MP([...ROOT, ...DEJ.slice(1)]);
const PULPA = MP(PULP);
const ENAMEL = D(TOOTH, DCORE);
const DENTIN = D(DCORE, PULPA);
const ROOTDIL = MP([[0, -14.75], ...offset(ROOT, 0.24).slice(1), [3.8, 0], [0, 0]]);
const BONEBLK = MP([[0, -17], [8.5, -17], [8.5, -1.5], [6.2, -1.6], [4.4, -1.9], [3.5, -2.0], [0, -2.0]]);
const BONE = D(BONEBLK, ROOTDIL);
const PDL = D(I(ROOTDIL, BONEBLK), TOOTH);
const GUM = D(MP(spl([[0, -2.4], [8.5, -2.4], [8.5, 0.3], [6.8, 0.45], [5.2, 0.75], [4.3, 1.1], [3.7, 1.35], [0, 1.35]], 80)), TOOTH, BONEBLK, PDL);

// Procedimientos
const ACCESS = MP(spl([[0, 1.5], [0.9, 1.55], [1.3, 1.9], [1.42, 2.6], [1.48, 4.5], [1.68, 6.6], [1.95, 9.5], [0, 9.5]], 60));
const CARIES = MP(spl([[0, 6.0], [0.55, 5.95], [0.9, 5.35], [1.02, 4.4], [0.95, 3.5], [0.62, 2.85], [0, 2.5]], 50));
const SHAPED = MP(spl([[0, -13.8], [0.2, -13.8], [0.32, -12], [0.5, -8.5], [0.72, -4.5], [0.92, -1.0], [1.15, 0.6], [1.32, 1.6], [0, 1.6]], 70));
const AMAL = MP(spl([[0, 3.8], [1.3, 3.85], [1.95, 4.5], [2.25, 6.0], [2.45, 9.5], [0, 9.5]], 50));
const BROKEN = MP(spl([[0, -0.2], [1.0, -0.15], [1.35, 0.3], [1.5, 1.5], [1.55, 2.6], [1.9, 3.1], [2.6, 3.3], [3.3, 2.9], [4.6, 2.7], [4.6, 20], [0, 20]], 70));
const POSTSPACE = MP([[0, -9.0], [0.6, -9.0], [0.66, -8.6], [0.8, -3], [0.92, 0.5], [0.95, 9], [0, 9]]);
const POST = MP([[0, -9.0], [0.5, -9.0], [0.58, -8.6], [0.7, -3], [0.8, 0.5], [0.8, 3.0], [0.62, 3.4], [0, 3.4]]);

// Preparación para corona (margen en chaflán a y = 0.6; reducción oclusal ~1.5 mm, axial ~1.2-1.5 mm, ~6° por pared)
const MARGEN = 0.6;
const rCorona = y => { for (let i = 0; i < CROWN.length - 1; i++) if ((CROWN[i][1] - y) * (CROWN[i + 1][1] - y) <= 0) return lerp(CROWN[i][0], CROWN[i + 1][0], (y - CROWN[i][1]) / ((CROWN[i + 1][1] - CROWN[i][1]) || 1)); return 3.5; };
const PREP_FIN = resample(spl([[rCorona(MARGEN) + 0.02, MARGEN], [3.25, MARGEN + 0.01], [2.85, 0.68], [2.64, 0.95], [2.6, 1.6], [2.28, 4.6], [2.08, 5.6], [1.8, 6.15], [1.42, 6.42], [0.9, 5.4], [0.4, 4.6], [0, 4.4]], 160), 200);
const CROWN_ARRIBA = CROWN.filter(p => p[1] > MARGEN);
const PREP_INI = resample([[rCorona(MARGEN) + 0.32, MARGEN], ...offset(CROWN_ARRIBA, 0.3)], 200);
const prepCurva = k => PREP_INI.map((p, i) => [lerp(p[0], PREP_FIN[i][0], k), lerp(p[1], PREP_FIN[i][1], k)]);
const prepSolid = k => MP([[0, -30], [9, -30], [9, MARGEN], ...prepCurva(k), [0, -30]].slice(0, -1));
const rEnCurva = (curva, y) => { for (let i = 4; i < curva.length - 1; i++) if ((curva[i][1] - y) * (curva[i + 1][1] - y) <= 0) return lerp(curva[i][0], curva[i + 1][0], (y - curva[i][1]) / ((curva[i + 1][1] - curva[i][1]) || 1)); return 2.5; };
const CORONA = D(I(TOOTH, BAND(MARGEN, 30)), prepSolid(1));

// ---------- colores ----------
const C = {
  esmalte: '#FBFDFF', dentina: '#F8DC97', pulpa: '#F5A3AE', pulpaRoja: '#E25563', caries: '#9A6A48', encia: '#EF8C9E', hueso: '#E6DCCF', ligamento: '#E59AA8',
  gp: '#F08A5D', resina: '#CFE3F2', amalgama: '#A9B2BA', poste: '#FAFAF5', nucleo: '#BCD7EC', corona: '#FFFFFF', cemento: '#EEE7D2',
};
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

// ---------- render ----------
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
const effect = new OutlineEffect(renderer, { defaultThickness: 0.0032, defaultColor: [0.16, 0.2, 0.23], defaultAlpha: 1 });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, W / H, 1, 500);
scene.add(new THREE.HemisphereLight(0xffffff, 0xd8cfc4, 1.6));
const sol = new THREE.DirectionalLight(0xffffff, 2.2); sol.position.set(-30, 50, 60); scene.add(sol);
const grad = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const matLathe = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad, side: THREE.DoubleSide });
const matCap = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
matCap.userData.outlineParameters = { visible: false };
const matLine = new LineMaterial({ color: 0x2c3940, linewidth: 2.4, worldUnits: false, transparent: true, opacity: 0.85 });
matLine.resolution.set(W, H); matLine.userData.outlineParameters = { visible: false };

const Y0 = 5.0; // las cúspides vestibular/lingual y los rebordes marginales tienen alturas distintas
const sPhi = phi => 0.91 + 0.09 * Math.sin(phi) - 0.14 * Math.cos(phi) ** 2;
const yS = (y, phi) => y > Y0 ? Y0 + (y - Y0) * sPhi(phi) : y;
const P3 = (r, y, phi) => [r * Math.sin(phi), yS(y, phi), r * Math.cos(phi)];
const PHI0 = Math.PI / 2;

// Construye malla (superficie girada + caras del corte + contornos) para un conjunto de regiones
function construir(regiones, L) {
  regiones = regiones.filter(r => !vacio(r.mp));
  const col = regiones.map(r => new THREE.Color(r.color));
  const A = Math.max(24, Math.round(64 * L / Math.PI));
  const pos = [], cols = [], idx = [];
  const union = U(...regiones.map(r => r.mp));
  for (const poly of union) for (const ring of poly) {
    // tramos continuos del mismo material y sin esquinas marcadas
    let tramo = null; const tramos = [];
    for (let k = 0; k < ring.length - 1; k++) {
      const a = ring[k], b = ring[k + 1];
      if (a[0] < 1e-6 && b[0] < 1e-6) { tramo = null; continue; }
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-7) continue;
      const m = [(a[0] + b[0]) / 2 - 0.03 * dy / l, (a[1] + b[1]) / 2 + 0.03 * dx / l];
      let c = regiones.findIndex(r => enPoligono(m, r.mp)); if (c < 0) c = 0;
      const dir = [dx / l, dy / l];
      if (tramo && tramo.c === c && tramo.dir[0] * dir[0] + tramo.dir[1] * dir[1] > 0.82) { tramo.pts.push(b); tramo.dir = dir; }
      else { tramo = { c, dir, pts: [a, b] }; tramos.push(tramo); }
    }
    for (const t of tramos) {
      const base = pos.length / 3, n = t.pts.length, cc = col[t.c];
      for (let j = 0; j <= A; j++) { const phi = PHI0 + L * j / A;
        for (const p of t.pts) { pos.push(...P3(p[0], p[1], phi)); cols.push(cc.r, cc.g, cc.b); } }
      for (let j = 0; j < A; j++) for (let i = 0; i < n - 1; i++) { const a = base + j * n + i, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
  }
  const gL = new THREE.BufferGeometry();
  gL.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gL.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); gL.setIndex(idx); gL.computeVertexNormals();

  // caras del corte
  const cerrado = L >= 2 * Math.PI - 1e-3;
  const cp = [], cc = [], cn = [], lin = [];
  if (!cerrado) for (const [phi, sign] of [[PHI0, -1], [PHI0 + L, 1]]) {
    const nrm = [sign * Math.cos(phi), 0, -sign * Math.sin(phi)];
    regiones.forEach((r, ri) => {
      for (const poly of r.mp) {
        const shape = new THREE.Shape(poly[0].map(p => new THREE.Vector2(p[0], p[1])));
        poly.slice(1).forEach(h => shape.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))));
        const g = new THREE.ShapeGeometry(shape); const pa = g.attributes.position, ix = g.index.array;
        for (let q = 0; q < ix.length; q += 3) for (const v of (sign > 0 ? [ix[q], ix[q + 2], ix[q + 1]] : [ix[q], ix[q + 1], ix[q + 2]])) { cp.push(...P3(pa.getX(v), pa.getY(v), phi)); cc.push(col[ri].r, col[ri].g, col[ri].b); cn.push(...nrm); }
        g.dispose();
        for (const ring of poly) for (let k = 0; k < ring.length - 1; k++) {
          const a = ring[k], b = ring[k + 1]; if (a[0] < 1e-6 && b[0] < 1e-6) continue;
          const pa3 = P3(a[0], a[1], phi), pb3 = P3(b[0], b[1], phi);
          lin.push(pa3[0] + nrm[0] * 0.03, pa3[1], pa3[2] + nrm[2] * 0.03, pb3[0] + nrm[0] * 0.03, pb3[1], pb3[2] + nrm[2] * 0.03);
        }
      }
    });
  }
  const gC = new THREE.BufferGeometry();
  gC.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); gC.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); gC.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3));
  const g = new THREE.Group();
  g.add(new THREE.Mesh(gL, matLathe), new THREE.Mesh(gC, matCap));
  if (lin.length) { const lg = new LineSegmentsGeometry(); lg.setPositions(lin); g.add(new LineSegments2(lg, matLine)); }
  return g;
}
function liberar(o) { o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); scene.remove(o); }

// ---------- instrumentos ----------
function tornear(perfil, colorFn, seg = 48) {
  const g = new THREE.LatheGeometry(perfil.map(p => new THREE.Vector2(p[0], p[1])), seg);
  const pa = g.attributes.position, c = [];
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); const k = new THREE.Color(colorFn(y, Math.atan2(x, z))); c.push(k.r, k.g, k.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad }));
}
const raya = (phi, y, n, giro) => (Math.floor(((phi + Math.PI) + y * giro) / (2 * Math.PI / n)) % 2) === 0;
function fresa() { // fresa de diamante de alta velocidad
  return tornear([[0, 0], [0.3, 0.04], [0.5, 0.25], [0.55, 0.6], [0.55, 4.0], [0.46, 4.3], [0.36, 4.7], [0.36, 5.6], [0.8, 6.1], [0.8, 19], [0.6, 19.2], [0, 19.2]],
    (y, phi) => y < 4.35 ? (raya(phi, y, 10, 0) ? '#C3CBD2' : '#A7B1B9') : (y > 6.6 && y < 7.5 ? '#2F6FD6' : '#DEE4E9'));
}
function lima() { // lima K (mango ISO 20, amarillo)
  return tornear([[0, 0], [0.07, 0.12], [0.1, 0.3], [0.17, 16], [0.2, 16.3], [0.2, 25.0], [1.0, 25.2], [1.1, 26], [1.1, 30], [0.9, 30.4], [0, 30.4]],
    (y, phi) => y < 16.2 ? (raya(phi, y, 6, 2.2) ? '#D9DFE4' : '#98A3AD') : y < 25.1 ? '#C9D0D6' : (y > 29.2 ? '#E5B21F' : '#F4C430'), 32);
}
function broca() { // fresa para espacio de poste
  return tornear([[0, 0], [0.42, 0.12], [0.6, 0.5], [0.6, 9.5], [0.48, 9.9], [0.48, 15], [0.9, 15.3], [0.9, 27], [0, 27]],
    (y, phi) => y < 9.6 ? (raya(phi, y, 6, 1.4) ? '#DCE2E7' : '#9EA9B2') : (y > 17 && y < 18 ? '#E0483E' : '#DCE2E7'), 40);
}
const inst = { fresa: fresa(), lima: lima(), broca: broca() };
const pivoteFresa = new THREE.Group(); pivoteFresa.add(inst.fresa);
scene.add(pivoteFresa, inst.lima, inst.broca);
Object.values(inst).forEach(m => (m.visible = false));

// ---------- escenas ----------
const regionesBase = () => [{ mp: GUM, color: C.encia, tejido: true }, { mp: PDL, color: C.ligamento, tejido: true }, { mp: BONE, color: C.hueso, tejido: true }];
function recorridoMin(f, t0, t) { let m = 99; for (let s = t0; s <= t; s += 0.02) m = Math.min(m, f(s)); return m; }

const ESCENAS = {
  endodoncia: {
    dur: 20,
    etiquetas: [['Caries profunda', 1.2, 4.6], ['Limpieza del conducto', 9.4, 13.6], ['Sellado', 14.2, 18.4]],
    camara: t => ({ az: lerp(34, 22, ss(0, 9, t)) + 16 * ss(16, 19.5, t), el: 12 }),
    estado(t) {
      const fresaY = t < 5.4 ? lerp(19, 9.5, ss(4.6, 5.4, t)) : t < 7.9 ? lerp(9.5, 1.5, ss(5.4, 7.8, t)) : lerp(1.5, 19, ss(7.9, 8.6, t));
      const acceso = t < 5.4 ? 99 : lerp(9.5, 1.5, ss(5.4, 7.8, t));
      const limaY = s => s < 9.4 ? lerp(30, 2, ss(8.8, 9.4, s)) : s < 10.2 ? lerp(2, -5, ss(9.4, 10.2, s)) : s < 10.6 ? lerp(-5, -1, ss(10.2, 10.6, s))
        : s < 11.4 ? lerp(-1, -10, ss(10.6, 11.4, s)) : s < 11.8 ? lerp(-10, -6, ss(11.4, 11.8, s)) : s < 12.6 ? lerp(-6, -13.8, ss(11.8, 12.6, s))
        : s < 12.9 ? lerp(-13.8, -10, ss(12.6, 12.9, s)) : s < 13.2 ? lerp(-10, -13.8, ss(12.9, 13.2, s)) : lerp(-13.8, 30, ss(13.2, 13.9, s));
      const limpio = t < 9.4 ? 99 : recorridoMin(limaY, 9.4, t);
      const hueco = U(I(ACCESS, BAND(acceso, 30)), I(SHAPED, BAND(limpio, 30)));
      const caries = t < 0.8 ? [] : D(I(CARIES, BAND(lerp(6.05, 2.5, ss(0.8, 3.6, t)), 30)), hueco);
      const gpY = lerp(-13.8, -0.3, ss(14.2, 16.2, t)), resY = lerp(-0.3, 9.5, ss(16.6, 18.2, t));
      return {
        regiones: [
          { mp: t > 16.6 ? I(I(TOOTH, U(ACCESS, SHAPED, PULPA)), BAND(-0.3, resY)) : [], color: C.resina },
          { mp: t > 14.2 ? I(SHAPED, BAND(-13.8, gpY)) : [], color: C.gp },
          { mp: caries, color: C.caries },
          { mp: D(I(PULPA, BAND(-30, limpio)), hueco), color: mix(C.pulpa, C.pulpaRoja, ss(2.8, 4.4, t)) },
          { mp: D(ENAMEL, hueco, caries), color: C.esmalte },
          { mp: D(DENTIN, hueco, caries), color: C.dentina },
          ...regionesBase()],
        fresa: t > 4.6 && t < 8.6 ? { y: fresaY, giro: t * 14 } : null,
        lima: t > 8.8 && t < 13.9 ? { y: limaY(t) } : null,
      };
    },
  },
  corona: {
    dur: 15,
    etiquetas: [['Diente debilitado', 0.6, 2.8], ['Preparación', 3.0, 7.6], ['Corona', 8.0, 10.8]],
    camara: t => ({ az: lerp(32, 24, ss(0, 7, t)) + 30 * ss(10.8, 13.8, t), el: 12 + 6 * ss(10.8, 13.8, t) }),
    estado(t) {
      const k = ss(3.0, 7.4, t), clip = prepSolid(k), amal = I(TOOTH, AMAL);
      const cy = lerp(16, 0, easeOut(ss(8.0, 10.2, t)));
      const fy = 0.9 + 1.4 * (0.5 - 0.5 * Math.cos(t * 3.1)), curva = prepCurva(k);
      return {
        regiones: [
          { mp: I(amal, clip), color: C.amalgama },
          { mp: I(PULPA, clip), color: C.pulpa },
          { mp: I(D(ENAMEL, amal), clip), color: C.esmalte },
          { mp: I(D(DENTIN, amal), clip), color: C.dentina },
          ...regionesBase()],
        partes: t > 7.8 ? [{ regiones: [{ mp: CORONA, color: C.corona }], y: cy }] : [],
        fresaLado: t > 2.6 && t < 7.9 ? { y: fy + 6 * (1 - ss(2.6, 3.0, t)) + 8 * ss(7.4, 7.9, t), r: rEnCurva(curva, fy + 2.2) + 0.55, phi: PHI0 + 0.35 + 0.5 * Math.sin(t * 1.7), giro: t * 14 } : null,
        L: Math.PI * (1 + ss(11.0, 13.6, t)),
      };
    },
  },
  poste: {
    dur: 23,
    etiquetas: [['Poca estructura dental', 0.5, 3.4], ['Poste', 6.8, 10.0], ['Reconstrucción', 10.2, 12.8], ['Corona', 16.2, 18.8]],
    camara: t => ({ az: lerp(34, 22, ss(0, 9, t)) + 30 * ss(18.8, 21.8, t), el: 12 + 6 * ss(18.8, 21.8, t) }),
    estado(t) {
      const by = t < 3.9 ? lerp(26, 4, ss(3.4, 3.9, t)) : t < 6.0 ? lerp(4, -9.0, ss(3.9, 5.9, t)) : lerp(-9.0, 26, ss(6.0, 6.6, t));
      const corte = t < 3.9 ? 99 : lerp(4, -9.0, ss(3.9, 5.9, t));
      const hueco = U(BROKEN, I(POSTSPACE, BAND(corte, 30)));
      const py = lerp(18, 0, easeOut(ss(6.8, 8.8, t)));
      const k = ss(12.8, 15.6, t), clip = prepSolid(k);
      const restante = D(I(TOOTH, BAND(-0.3, 30)), BROKEN, PULPA, SHAPED);
      const nucleo = t < 10.2 ? [] : I(D(I(I(prepSolid(0.55), TOOTH), BAND(-0.3, lerp(-0.3, 7.5, ss(10.2, 12.4, t)))), restante, POST), clip);
      const cy = lerp(16, 0, easeOut(ss(16.2, 18.4, t)));
      const fy = 0.9 + 1.4 * (0.5 - 0.5 * Math.cos(t * 3.1)), curva = prepCurva(k);
      return {
        regiones: [
          { mp: nucleo, color: C.nucleo },
          { mp: t > 8.8 ? D(I(POSTSPACE, BAND(-9.0, 0.5)), POST) : [], color: C.cemento },
          { mp: D(I(SHAPED, BAND(-13.8, -0.3)), hueco), color: C.gp },
          { mp: I(D(ENAMEL, hueco, PULPA, SHAPED), clip), color: C.esmalte },
          { mp: I(D(DENTIN, hueco, SHAPED), clip), color: C.dentina },
          ...regionesBase()],
        partes: [...(t > 6.6 ? [{ regiones: [{ mp: POST, color: C.poste }], y: py }] : []), ...(t > 16.0 ? [{ regiones: [{ mp: CORONA, color: C.corona }], y: cy }] : [])],
        broca: t > 3.4 && t < 6.6 ? { y: by, giro: t * 6 } : null,
        fresaLado: t > 12.4 && t < 16.0 ? { y: fy + 6 * (1 - ss(12.4, 12.8, t)) + 8 * ss(15.6, 16.0, t), r: rEnCurva(curva, fy + 2.2) + 0.55, phi: PHI0 + 0.35 + 0.5 * Math.sin(t * 1.7), giro: t * 14 } : null,
        L: Math.PI * (1 + ss(19.0, 21.6, t)),
      };
    },
  },
};


// ---------- Alineadores y attachments: arcada inferior de 35 a 45 (vista 3/4) ----------
// Anchos mesiodistales aproximados (mm): incisivo central 5.4, lateral 6.0, canino 7.0, premolares 7.0-7.2.
const DIENTES_INF = [
  { tipo: 'inc', w: 5.4, h: 8.0, d: 5.8 }, { tipo: 'inc', w: 6.0, h: 8.5, d: 6.2 }, { tipo: 'can', w: 7.0, h: 10.0, d: 7.4 },
  { tipo: 'pm', cus: 'pm4', w: 7.0, h: 8.0, d: 7.6 }, { tipo: 'pm', cus: 'pm5', w: 7.2, h: 7.6, d: 8.0 }, { tipo: 'mol', cus: 'mol', w: 11.0, h: 7.4, d: 10.2 }];
// Premolares y molares: pared lateral + mesa oclusal con cúspides (función de altura), sin pliegues en la malla.
const CUSPIDES = { // [x/hw, z/hd, altura mm, radio relativo]; +z = vestibular
  pm4: [[0, 0.3, 2.0, 0.45], [0, -0.55, 0.7, 0.3]],                       // 1er premolar inf.: cúspide vestibular grande, lingual pequeña
  pm5: [[0, 0.3, 1.7, 0.42], [-0.35, -0.5, 0.9, 0.28], [0.35, -0.5, 0.8, 0.28]], // 2º premolar inf.: vestibular y dos linguales
  mol: [[-0.6, 0.5, 1.2, 0.27], [0.05, 0.55, 1.15, 0.27], [0.68, 0.35, 0.8, 0.22], [-0.45, -0.52, 1.5, 0.28], [0.4, -0.52, 1.45, 0.28]], // 3 vestibulares, 2 linguales (más altas)
};
function coronaPost({ tipo, w, h, d, cus }, extra) {
  const NA = 72, NW = 22, NC = 14, hw = u => w / 2 * lerp(0.76, 1, ss(0, 0.55, u)) * lerp(1, 0.93, ss(0.8, 1, u)), hd = u => d / 2 * lerp(0.86, 1, ss(0, 0.5, u)) * lerp(1, 0.92, ss(0.8, 1, u));
  const ex = 2.6, rim = h - 1.7, C = CUSPIDES[cus];
  const sup = (cx, cz) => Math.sign(cx) * Math.pow(Math.abs(cx), 2 / ex); // superelipse (rectángulo redondeado)
  const H = (x, z) => { const W = hw(1), D = hd(1); let v = 0; for (const [cx, cz, a, r] of C) v += a * Math.exp(-(((x - cx * W) / (r * w)) ** 2 + ((z - cz * D) / (r * w)) ** 2));
    return v - 0.35 * Math.exp(-((z / (0.18 * D)) ** 2)) * (tipo === 'mol' ? 1 : 0.6); };
  const P = [], idx = [];
  for (let r = 0; r <= NW + NC; r++) for (let a = 0; a < NA; a++) {
    const th = 2 * Math.PI * a / NA, cx = sup(Math.cos(th)), cz = sup(Math.sin(th));
    let x, y, z;
    if (r <= NW) { const u = r / NW; x = cx * (hw(u) + extra); z = cz * (hd(u) + extra); y = -2.5 + u * (rim + 2.5) + ss(0.55, 1, u) * H(cx * hw(1), cz * hd(1)) + extra * u; }
    else { const k = 1 - (r - NW) / NC, kk = Math.pow(k, 0.85); x = cx * hw(1) * kk; z = cz * hd(1) * kk; y = rim + H(x, z) + extra; x *= (hw(1) + extra) / hw(1); z *= (hd(1) + extra) / hd(1); }
    P.push(x, y, z);
  }
  for (let r = 0; r < NW + NC; r++) for (let a = 0; a < NA; a++) { const i = r * NA + a, j = r * NA + (a + 1) % NA; idx.push(i, i + NA, j, j, i + NA, j + NA); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const caraVestibular = (t, u) => t.tipo === 'pm' || t.tipo === 'mol' ? t.d / 2 * lerp(0.86, 1, ss(0, 0.5, u)) * lerp(1, 0.92, ss(0.8, 1, u))
  : t.d / 2 * (t.tipo === 'inc' ? lerp(1, 0.28, Math.pow(u, 1.2)) : lerp(1, 0.45, Math.pow(u, 1.3))) - (t.tipo === 'inc' ? 0.6 : 0.5) * u;
function coronaGeo(t, extra = 0) {
  if (t.tipo === 'pm' || t.tipo === 'mol') return coronaPost(t, extra);
  const { tipo, w, h, d } = t;
  const g = new THREE.SphereGeometry(1, 44, 30), pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
    const u = (Math.sign(y) * Math.pow(Math.abs(y), 0.55) + 1) / 2; // 0 cervical, 1 incisal
    const xs = Math.sign(x) * Math.pow(Math.abs(x), 0.7), zs = Math.sign(z) * Math.pow(Math.abs(z), 0.75);
    let hw, hd, zc = 0, Y = -2.5 + u * (h + 2.5);
    if (tipo === 'inc') { hw = w / 2 * lerp(0.7, 1, ss(0, 0.7, u)); hd = d / 2 * lerp(1, 0.28, Math.pow(u, 1.2)); zc = -0.6 * u; Y -= 0.3 * Math.pow(Math.abs(xs), 6) * ss(0.85, 1, u); }
    else { hw = w / 2 * lerp(0.7, 1, ss(0, 0.55, u)) * lerp(1, 0.55, ss(0.75, 1, u)); hd = d / 2 * lerp(1, 0.45, Math.pow(u, 1.3)); zc = -0.5 * u; Y -= 2.2 * Math.abs(xs) * ss(0.72, 1, u); }
    pa.setXYZ(i, xs * (hw + extra), Y + (u > 0.97 ? extra : extra * (2 * u - 1) * 0.6), zc + zs * (hd + extra));
  }
  g.computeVertexNormals(); return g;
}
const archCurve = (() => { // curva de la arcada (frente en z = 0, hacia atrás z negativa)
  const A = 19, B = 15, pts = []; let s = 0, prev = null;
  for (let th = 0; th <= 1.6; th += 0.002) { const p = [A * Math.sin(th), -B * (1 - Math.cos(th))]; if (prev) s += Math.hypot(p[0] - prev[0], p[1] - prev[1]); pts.push({ s, x: p[0], z: p[1], th }); prev = p; }
  return pts;
})();
function enArco(s) { // posición y orientación en la arcada a una distancia s de la línea media (s < 0: lado izquierdo de la imagen)
  const a = Math.abs(s); let q = archCurve.find(p => p.s >= a) || archCurve[archCurve.length - 1];
  const tx = 19 * Math.cos(q.th), tz = -15 * Math.sin(q.th), l = Math.hypot(tx, tz);
  const ang = Math.atan2(15 * Math.sin(q.th) / l, 19 * Math.cos(q.th) / l); // giro de la normal labial hacia afuera
  return { x: Math.sign(s || 1) * q.x, z: q.z, rot: Math.sign(s || 1) * ang };
}
// Mal posición inicial (rotación en grados, desplazamiento labial/lingual en mm, extrusión en mm) por posición: ±1 centrales ... ±5 segundos premolares
const MAL = { 6: [0, 0, 0], '-6': [0, 0, 0], 1: [12, 0.8, 0], '-1': [-8, -0.5, 0], 2: [-26, -1.5, 0], '-2': [16, 0.4, 0], 3: [9, 0.3, 0.7], '-3': [-11, 0, 0], 4: [12, 0, 0], '-4': [-9, 0, 0], 5: [5, 0, 0], '-5': [-6, 0, 0] };
const CON_ATTACH = { 2: 'rot', 3: 'v', '-3': 'v', 4: 'h', '-4': 'h', 5: 'h', '-5': 'h' };
const ALI = { piezas: [], encia: null, listo: false };
const matEsm = new THREE.MeshToonMaterial({ color: '#FBFBF6', gradientMap: grad });
const matAtt = new THREE.MeshToonMaterial({ color: '#F1E4C6', gradientMap: grad });
const matAli = new THREE.MeshToonMaterial({ color: '#BFE4FA', gradientMap: grad, transparent: true, opacity: 0.38, depthWrite: false });
const matEnc = new THREE.MeshToonMaterial({ color: C.encia, gradientMap: grad });
function crearArcada() {
  if (ALI.listo) return; ALI.listo = true;
  const raiz = new THREE.Group(); ALI.raiz = raiz;
  let s = 0;
  for (let k = 1; k <= 6; k++) { const t = DIENTES_INF[k - 1]; const centro = s + t.w / 2; s += t.w + 0.05;
    for (const lado of [1, -1]) {
      const idx = k * lado, pos = enArco(lado * centro);
      const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
      cuerpo.add(new THREE.Mesh(coronaGeo(t), matEsm));
      let att = null;
      if (CON_ATTACH[idx]) { const tipo = CON_ATTACH[idx], u = 0.5;
        const [aw, ah] = tipo === 'v' ? [1.9, 3.2] : tipo === 'h' ? [3.2, 1.9] : [2.6, 2.0];
        const hd = caraVestibular(t, u);
        att = new THREE.Mesh(new RoundedBoxGeometry(aw, ah, 1.6, 3, 0.35), matAtt); att.position.set(0, -2.5 + u * ((t.tipo === 'pm' || t.tipo === 'mol' ? t.h - 1.7 : t.h) + 2.5), hd + 0.05);
        if (tipo === 'rot') att.rotation.z = 0.35;
        cuerpo.add(att);
      }
      const shell = new THREE.Group(); shell.add(new THREE.Mesh(coronaGeo(t, 0.45), matAli));
      if (att) { const sa = new THREE.Mesh(new RoundedBoxGeometry(att.geometry.parameters.width + 0.9, att.geometry.parameters.height + 0.9, 2.5, 3, 0.6), matAli); sa.position.copy(att.position); sa.rotation.copy(att.rotation); shell.add(sa); }
      cuerpo.add(shell);
      g.position.set(pos.x, 0, pos.z); g.rotation.y = pos.rot;
      raiz.add(g); ALI.piezas.push({ idx, g, cuerpo, att, shell, mal: MAL[idx] });
    }
  }
  // encía: cinta a lo largo de la arcada, con papilas entre los dientes
  const inter = [0]; { let a = 0; for (const t of DIENTES_INF) { a += t.w + 0.05; inter.push(a, -a); } }
  const S = s + 4, NS = 260, perfil = [[-8.2, -9], [-8.0, -3.5], [-7.0, -1.0], [-5.2, 0.0], [-3.4, 0.3], [-1.5, 0.45], [0, 0.5], [1.5, 0.45], [3.4, 0.3], [5.2, -0.3], [6.4, -2.5], [6.7, -9]];
  const P = [], idx = [];
  for (let i = 0; i <= NS; i++) { const sv = -S + 2 * S * i / NS, a = enArco(sv); const nx = Math.sin(a.rot), nz = Math.cos(a.rot);
    const pap = Math.max(...inter.map(p => Math.exp(-(((Math.abs(sv) - Math.abs(p)) / 1.0) ** 2)))) * (Math.abs(sv) < s ? 1 : 0.4);
    for (const [n, y] of perfil) { const yy = y + (y > -0.5 && Math.abs(n) < 4 ? 1.1 * pap - 0.2 : 0); P.push(a.x + nx * n, yy, a.z + nz * n); } }
  const m = perfil.length; for (let i = 0; i < NS; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setIndex(idx); ge.computeVertexNormals();
  ALI.encia = new THREE.Mesh(ge, new THREE.MeshToonMaterial({ color: C.encia, gradientMap: grad, side: THREE.DoubleSide }));
  raiz.add(ALI.encia);
}
ESCENAS.alineadores = {
  dur: 21, custom: true,
  etiquetas: [['Apiñamiento', 0.5, 2.6], ['Attachments', 2.9, 6.0], ['Alineador', 6.3, 8.8], ['Movimiento gradual', 9.2, 15.2], ['Resultado', 17.6, 20.8]],
  camara: t => ({ az: lerp(8, -4, ss(0, 15, t)) + 10 * ss(16.5, 20.5, t), el: lerp(57, 52, ss(0, 15, t)), d: 166, ty: 0, tz: -11 }),
  aplicar(t) {
    crearArcada();
    const pasos = 4, k0 = 9.2, k1 = 15.0, f = Math.min(1, Math.max(0, (t - k0) / (k1 - k0))) * pasos;
    const prog = Math.min(pasos, Math.floor(f) + ss(0.15, 0.85, f - Math.floor(f))) / pasos; // avanza por etapas: un alineador a la vez
    const baja = 1 - easeOut(ss(6.3, 8.0, t)), sube = ss(15.4, 16.6, t);
    matAli.opacity = 0.38 * ss(6.3, 7.3, t) * (1 - ss(15.6, 16.6, t));
    ALI.piezas.forEach((p, n) => {
      const [rot, lab, ext] = p.mal, k = 1 - prog;
      p.cuerpo.rotation.y = rot * k * Math.PI / 180; p.cuerpo.position.set(0, ext * k, lab * k);
      if (p.att) { const ti = 3.0 + 0.35 * (CON_ATTACH[p.idx] === 'rot' ? 0 : n % 6); const e = ss(ti, ti + 0.5, t) * (1 - ss(16.8, 17.6, t)); p.att.scale.setScalar(Math.max(0.001, e)); p.att.visible = e > 0.01; }
      p.shell.visible = t > 6.2 && t < 16.7; p.shell.position.y = 6 * baja + 6 * sube;
    });
    return ALI.raiz;
  },
};

// ---------- cuadro ----------
let actual = null, objetos = [];
const out = document.getElementById('o'), ctx = out.getContext('2d');
function fondo() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FDF8F1'); g.addColorStop(1, '#F1E6D6');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function etiqueta(texto, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.font = '700 58px "Poppins", "Montserrat", "DejaVu Sans", sans-serif';
  const w = ctx.measureText(texto).width + 90, x = (W - w) / 2, y = H - 250 + 18 * (1 - a);
  ctx.fillStyle = '#123F4B'; ctx.beginPath(); ctx.roundRect(x, y, w, 104, 52); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texto, W / 2, y + 54); ctx.restore();
}
window.cargar = nombre => { actual = ESCENAS[nombre]; return actual.dur; };
window.cuadro = t => {
  objetos.forEach(liberar); objetos = [];
  if (actual.custom) {
    Object.values(inst).forEach(m => (m.visible = false));
    const raiz = actual.aplicar(t); if (!raiz.parent) scene.add(raiz);
    const cam = window.camAli || actual.camara(t), az = cam.az * Math.PI / 180, el = cam.el * Math.PI / 180;
    camera.position.set(cam.d * Math.sin(az) * Math.cos(el), cam.ty + cam.d * Math.sin(el), cam.tz + cam.d * Math.cos(az) * Math.cos(el)); camera.lookAt(0, cam.ty, cam.tz);
    effect.render(scene, camera); fondo(); ctx.drawImage(renderer.domElement, 0, 0);
    for (const [txt, a, b] of actual.etiquetas) etiqueta(txt, Math.min(ss(a, a + 0.4, t), 1 - ss(b - 0.4, b, t)));
    return out.toDataURL('image/jpeg', 0.92);
  }
  const e = actual.estado(t), L = e.L || Math.PI;
  // el diente se cierra al final; la encía y el hueso siempre quedan en corte
  const diente = construir(e.regiones.filter(r => !r.tejido), L), tejido = construir(e.regiones.filter(r => r.tejido), Math.PI);
  scene.add(diente, tejido); objetos.push(diente, tejido);
  for (const p of e.partes || []) { const o = construir(p.regiones, L); o.position.y = p.y; scene.add(o); objetos.push(o); }
  inst.fresa.visible = !!(e.fresa || e.fresaLado); inst.lima.visible = !!e.lima; inst.broca.visible = !!e.broca;
  if (e.fresa) { pivoteFresa.rotation.set(0, 0, 0); inst.fresa.position.set(0, e.fresa.y, 0); inst.fresa.rotation.set(0, e.fresa.giro, 0); }
  if (e.fresaLado) { const f = e.fresaLado; pivoteFresa.rotation.set(0, f.phi - PHI0, 0); inst.fresa.position.set(f.r, f.y, 0); inst.fresa.rotation.set(0, f.giro, 0.1, 'ZYX'); }
  if (e.lima) inst.lima.position.set(0, e.lima.y, 0);
  if (e.broca) { inst.broca.position.set(0, e.broca.y, 0); inst.broca.rotation.set(0, e.broca.giro, 0); }
  const cam = actual.camara(t), az = cam.az * Math.PI / 180, el = cam.el * Math.PI / 180, d = 61, ty = -3.4;
  camera.position.set(d * Math.sin(az) * Math.cos(el), ty + d * Math.sin(el), d * Math.cos(az) * Math.cos(el)); camera.lookAt(0, ty, 0);
  effect.render(scene, camera);
  fondo(); ctx.drawImage(renderer.domElement, 0, 0);
  for (const [txt, a, b] of actual.etiquetas) etiqueta(txt, Math.min(ss(a, a + 0.4, t), 1 - ss(b - 0.4, b, t)));
  return out.toDataURL('image/jpeg', 0.92);
};
window.camAli = null;
window.listo = true;
