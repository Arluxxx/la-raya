// El personaje del probador. Es original: parte del cuerpo base libre de MakeHuman (CC0),
// se le da forma de cliente joven y se le pinta la piel, los ojos, las cejas, el pelo y la barba por código.
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { tijeras } from "./tres.js";

const FUENTE = "https://cdn.jsdelivr.net/gh/makehumancommunity/makehuman@a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/";

const FORMA = {
  "macrodetails/caucasian-male-young": 1,
  "macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions": 0.7,
  "head/head-oval": 0.35,
  "chin/chin-bones-incr": 0.55,
  "chin/chin-prominent-incr": 0.25,
  "chin/chin-width-incr": 0.2,
  "cheek/l-cheek-bones-incr": 0.4,
  "cheek/r-cheek-bones-incr": 0.4,
  "cheek/l-cheek-volume-decr": 0.3,
  "cheek/r-cheek-volume-decr": 0.3,
  "nose/nose-volume-decr": 0.3,
  "nose/nose-width1-decr": 0.2,
  "eyes/l-eye-scale-incr": 0.18,
  "eyes/r-eye-scale-incr": 0.18,
  "mouth/mouth-upperlip-volume-incr": 0.2,
  "mouth/mouth-lowerlip-volume-incr": 0.15,
  "expression/units/caucasian/mouth-corner-puller": 0.24,
};
const LABIOS = ["mouth/mouth-upperlip-volume-incr", "mouth/mouth-lowerlip-volume-incr"];
const PARPADEO = ["expression/units/caucasian/eye-left-closure", "expression/units/caucasian/eye-right-closure"];

const acotar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mezcla = (a, b, t) => a + (b - a) * t;
const suave = (a, b, x) => {
  const t = acotar((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const gauss = (d2, s) => Math.exp(-d2 / (2 * s * s));

function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ───────────── Lectura del modelo ───────────── */
async function texto(ruta) {
  const r = await fetch(FUENTE + ruta);
  if (!r.ok) throw new Error(`No se pudo leer ${ruta} (${r.status})`);
  return r.text();
}

function leerObj(s) {
  const v = [];
  const vt = [];
  const grupos = {};
  let g = "";
  for (const l of s.split("\n")) {
    if (l.startsWith("v ")) {
      const p = l.split(/\s+/);
      v.push(+p[1], +p[2], +p[3]);
    } else if (l.startsWith("vt ")) {
      const p = l.split(/\s+/);
      vt.push(+p[1], +p[2]);
    } else if (l.startsWith("g ")) g = l.slice(2).trim();
    else if (l.startsWith("f ")) {
      const cara = l.trim().split(/\s+/).slice(1).map((c) => {
        const [a, b] = c.split("/");
        return [a - 1, b - 1];
      });
      (grupos[g] ??= []).push(cara);
    }
  }
  return { v: Float32Array.from(v), vt, grupos };
}

function leerDeltas(s) {
  const d = [];
  for (const l of s.split("\n")) {
    const p = l.trim().split(/\s+/);
    if (p.length >= 4 && p[0] !== "#") d.push([+p[0], +p[1], +p[2], +p[3]]);
  }
  return d;
}

/* ───────────── Suavizado (Catmull-Clark) ───────────── */
function topologia(caras, nV) {
  const mapa = new Map();
  const aristasCara = caras.map((c, f) =>
    c.map((a, i) => {
      const b = c[(i + 1) % c.length];
      const k = a < b ? a * 1e6 + b : b * 1e6 + a;
      let e = mapa.get(k);
      if (!e) mapa.set(k, (e = { a, b, caras: [], i: mapa.size }));
      e.caras.push(f);
      return e;
    }),
  );
  const aristas = [...mapa.values()];
  const deV = Array.from({ length: nV }, () => ({ caras: [], aristas: [] }));
  caras.forEach((c, f) => c.forEach((v) => deV[v].caras.push(f)));
  aristas.forEach((e) => {
    deV[e.a].aristas.push(e);
    deV[e.b].aristas.push(e);
  });
  return { caras, aristasCara, aristas, deV, nV };
}

function suavizar(t, P, k = 3) {
  const { caras, aristas, deV, nV } = t;
  const f0 = nV + aristas.length;
  const out = new Float32Array((f0 + caras.length) * k);
  caras.forEach((c, f) => {
    for (let j = 0; j < k; j++) {
      let s = 0;
      for (const v of c) s += P[v * k + j];
      out[(f0 + f) * k + j] = s / c.length;
    }
  });
  aristas.forEach((e, i) => {
    const o = (nV + i) * k;
    for (let j = 0; j < k; j++)
      out[o + j] =
        e.caras.length === 2
          ? (P[e.a * k + j] + P[e.b * k + j] + out[(f0 + e.caras[0]) * k + j] + out[(f0 + e.caras[1]) * k + j]) / 4
          : (P[e.a * k + j] + P[e.b * k + j]) / 2;
  });
  for (let v = 0; v < nV; v++) {
    const d = deV[v];
    const borde = d.aristas.filter((e) => e.caras.length !== 2);
    const n = d.aristas.length;
    for (let j = 0; j < k; j++) {
      let val = P[v * k + j];
      if (borde.length === 2) {
        const o0 = borde[0].a === v ? borde[0].b : borde[0].a;
        const o1 = borde[1].a === v ? borde[1].b : borde[1].a;
        val = (6 * val + P[o0 * k + j] + P[o1 * k + j]) / 8;
      } else if (!borde.length && n >= 3) {
        let f = 0;
        for (const c of d.caras) f += out[(f0 + c) * k + j];
        f /= d.caras.length;
        let r = 0;
        for (const e of d.aristas) r += (P[e.a * k + j] + P[e.b * k + j]) / 2;
        r /= n;
        val = (f + 2 * r + (n - 3) * val) / n;
      }
      out[v * k + j] = val;
    }
  }
  return out;
}

function normales(quads, P) {
  const N = new Float32Array(P.length);
  for (const q of quads) {
    const [a, b, c, d] = q;
    const ux = P[c * 3] - P[a * 3], uy = P[c * 3 + 1] - P[a * 3 + 1], uz = P[c * 3 + 2] - P[a * 3 + 2];
    const vx = P[d * 3] - P[b * 3], vy = P[d * 3 + 1] - P[b * 3 + 1], vz = P[d * 3 + 2] - P[b * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const v of q) {
      N[v * 3] += nx;
      N[v * 3 + 1] += ny;
      N[v * 3 + 2] += nz;
    }
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
    N[i] /= l;
    N[i + 1] /= l;
    N[i + 2] /= l;
  }
  return N;
}

/* ───────────── Cuerpo base ───────────── */
async function cuerpo() {
  const rutas = [...new Set([...Object.keys(FORMA), ...LABIOS, ...PARPADEO])];
  const [obj, ...deltas] = await Promise.all([texto("3dobjs/base.obj"), ...rutas.map((r) => texto(`targets/${r}.target`))]);
  const { v, vt, grupos } = leerObj(obj);
  const porRuta = Object.fromEntries(rutas.map((r, i) => [r, leerDeltas(deltas[i])]));
  for (const [r, peso] of Object.entries(FORMA))
    for (const [i, x, y, z] of porRuta[r]) {
      v[i * 3] += x * peso;
      v[i * 3 + 1] += y * peso;
      v[i * 3 + 2] += z * peso;
    }
  const cerrado = Float32Array.from(v);
  for (const r of PARPADEO)
    for (const [i, x, y, z] of porRuta[r]) {
      cerrado[i * 3] += x;
      cerrado[i * 3 + 1] += y;
      cerrado[i * 3 + 2] += z;
    }
  const labio = new Float32Array(v.length / 3);
  for (const r of LABIOS) for (const [i, x, y, z] of porRuta[r]) labio[i] = Math.max(labio[i], Math.hypot(x, y, z));
  const max = labio.reduce((m, x) => Math.max(m, x), 0) || 1;
  for (let i = 0; i < labio.length; i++) labio[i] = acotar((labio[i] / max) * 1.8);
  return { v, vt, grupos, cerrado, labio };
}

function cajaDe(v, caras) {
  const mn = [1e9, 1e9, 1e9];
  const mx = [-1e9, -1e9, -1e9];
  for (const c of caras)
    for (const [i] of c)
      for (let k = 0; k < 3; k++) {
        mn[k] = Math.min(mn[k], v[i * 3 + k]);
        mx[k] = Math.max(mx[k], v[i * 3 + k]);
      }
  return { centro: mn.map((n, k) => (n + mx[k]) / 2), medio: mn.map((n, k) => (mx[k] - n) / 2) };
}

/* Cabeza y cuello, suavizados. */
function cabezaDe(base) {
  const { v, vt, cerrado, labio, grupos } = base;
  const ojoI = cajaDe(v, grupos["helper-l-eye"]);
  const ojoD = cajaDe(v, grupos["helper-r-eye"]);
  const E = new THREE.Vector3(0, ojoI.centro[1], ojoI.centro[2]);
  const elegidas = grupos.body.filter((c) => c.every(([i]) => v[i * 3 + 1] > E.y - 3.0 && Math.abs(v[i * 3]) < 2.3));
  const nuevo = new Map();
  const origen = [];
  const caras = elegidas.map((c) =>
    c.map(([i]) => {
      if (!nuevo.has(i)) {
        nuevo.set(i, origen.length);
        origen.push(i);
      }
      return nuevo.get(i);
    }),
  );
  const uvCara = elegidas.map((c) => c.map(([, t]) => [vt[t * 2], vt[t * 2 + 1]]));
  const sacar = (arr, k) => {
    const out = new Float32Array(origen.length * k);
    origen.forEach((i, j) => {
      for (let q = 0; q < k; q++) out[j * k + q] = arr[i * k + q];
    });
    return out;
  };
  const top = topologia(caras, origen.length);
  const P = suavizar(top, sacar(v, 3));
  const Pc = suavizar(top, sacar(cerrado, 3));
  const W = suavizar(top, sacar(labio, 1), 1);
  const nV = top.nV;
  const nE = top.aristas.length;
  const quads = [];
  const uvQuad = [];
  caras.forEach((c, f) => {
    const uv = uvCara[f];
    const n = c.length;
    const centro = [uv.reduce((s, p) => s + p[0], 0) / n, uv.reduce((s, p) => s + p[1], 0) / n];
    const medio = (a, b) => [(uv[a][0] + uv[b][0]) / 2, (uv[a][1] + uv[b][1]) / 2];
    c.forEach((vi, i) => {
      const sig = top.aristasCara[f][i];
      const ant = top.aristasCara[f][(i + n - 1) % n];
      quads.push([vi, nV + sig.i, nV + nE + f, nV + ant.i]);
      uvQuad.push([uv[i], medio(i, (i + 1) % n), centro, medio((i + n - 1) % n, i)]);
    });
  });
  const N = normales(quads, P);
  const Nc = normales(quads, Pc);
  // Un vértice por cada pareja posición + coordenada de textura.
  const indice = new Map();
  const de = [];
  const uvs = [];
  const tris = [];
  quads.forEach((q, f) => {
    const ids = q.map((vi, k) => {
      const [u, w] = uvQuad[f][k];
      const clave = `${vi}/${Math.round(u * 1e5)}/${Math.round(w * 1e5)}`;
      let id = indice.get(clave);
      if (id === undefined) {
        id = de.length;
        indice.set(clave, id);
        de.push(vi);
        uvs.push(u, w);
      }
      return id;
    });
    tris.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
  });
  const n = de.length;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const dPos = new Float32Array(n * 3);
  const dNor = new Float32Array(n * 3);
  const lab = new Float32Array(n);
  de.forEach((vi, j) => {
    for (let k = 0; k < 3; k++) {
      pos[j * 3 + k] = P[vi * 3 + k];
      nor[j * 3 + k] = N[vi * 3 + k];
      dPos[j * 3 + k] = Pc[vi * 3 + k] - P[vi * 3 + k];
      dNor[j * 3 + k] = Nc[vi * 3 + k] - N[vi * 3 + k];
    }
    lab[j] = W[vi];
  });
  return { E, ojoI, ojoD, pos, nor, dPos, dNor, uv: Float32Array.from(uvs), tris, lab };
}

/* ───────────── Zonas de la cara y del cráneo ───────────── */
// Todo se mide desde el punto entre los ojos (E), en decímetros.
const CENTRO = [0, 0.2, -0.85];
const RADIOS = [0.77, 0.94, 1.03];

function interpolar(tabla, x) {
  if (x <= tabla[0][0]) return tabla[0][1];
  for (let i = 1; i < tabla.length; i++)
    if (x <= tabla[i][0]) {
      const [a, va] = tabla[i - 1];
      const [b, vb] = tabla[i];
      return mezcla(va, vb, (x - a) / (b - a));
    }
  return tabla[tabla.length - 1][1];
}
// Altura del nacimiento del pelo según se rodea la cabeza (0 = frente, π = nuca).
const LINEA = [[0, 0.7], [0.45, 0.68], [0.8, 0.54], [1.0, 0.3], [1.14, -0.2], [1.27, -0.22], [1.36, 0.16], [1.6, 0.24], [1.9, 0.08], [2.2, -0.42], [2.7, -0.66], [3.15, -0.68]];

function zonaPelo(x, y, z) {
  const phi = Math.abs(Math.atan2(x, z - CENTRO[2]));
  const linea = interpolar(LINEA, phi);
  const oreja = suave(0.7, 0.76, Math.abs(x)) * suave(-0.66, -0.58, y) * (1 - suave(0.14, 0.24, y)) * suave(-1.3, -1.18, z) * (1 - suave(-0.55, -0.42, z));
  return { d: suave(linea - 0.035, linea + 0.045, y) * (1 - oreja), linea, phi };
}

// Barba: bigote, mentón, mandíbula, mejilla y patilla, sin tocar los labios.
function zonaBarba(x, y, z, labio) {
  const ax = Math.abs(x);
  const sinLabio = 1 - suave(0.08, 0.3, labio);
  const frente = suave(-0.95, -0.72, z);
  const borde = mezcla(-1.34, -0.98, suave(-0.35, -0.9, z));
  const cuello = suave(borde - 0.06, borde + 0.05, y);
  const bigote = suave(-0.7, -0.66, y) * (1 - suave(-0.57, -0.53, y)) * (1 - suave(0.24, 0.34, ax)) * suave(-0.12, 0.02, z) * sinLabio;
  const techo = -0.66 + 0.46 * suave(0.42, 0.72, ax);
  const mejilla = (1 - suave(techo - 0.06, techo + 0.05, y)) * cuello * frente * sinLabio * suave(0.16, 0.3, ax + Math.max(0, -0.82 - y));
  const menton = (1 - suave(-0.9, -0.84, y)) * cuello * (1 - suave(0.3, 0.45, ax)) * suave(-0.45, -0.25, z) * sinLabio;
  return { bigote, menton, resto: Math.max(mejilla, 0) };
}

/* ───────────── Piel ───────────── */
function ruido(x, y, z) {
  const h = (i, j, k) => {
    let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  return mezcla(
    mezcla(mezcla(h(xi, yi, zi), h(xi + 1, yi, zi), u), mezcla(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    mezcla(mezcla(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), mezcla(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v),
    w,
  );
}

function pintarPiel(cab, ancho) {
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = ancho;
  const ctx = lienzo.getContext("2d", { willReadFrequently: true });
  const BASE = [203, 151, 122];
  ctx.fillStyle = `rgb(${BASE})`;
  ctx.fillRect(0, 0, ancho, ancho);
  const img = ctx.getImageData(0, 0, ancho, ancho);
  const px = img.data;
  const { pos, uv, tris, lab, E } = cab;
  const c = [0, 0, 0];
  const tinte = (r, g, b, f) => {
    if (f <= 0) return;
    c[0] = mezcla(c[0], r, f);
    c[1] = mezcla(c[1], g, f);
    c[2] = mezcla(c[2], b, f);
  };
  const color = (x, y, z, w) => {
    const ax = Math.abs(x);
    const n1 = ruido(x * 5, y * 5, z * 5) - 0.5;
    const n2 = ruido(x * 22, y * 22, z * 22) - 0.5;
    const n3 = ruido(x * 70, y * 70, z * 70) - 0.5;
    const n4 = ruido(x * 160, y * 160, z * 160) - 0.5;
    const g = n1 * 18 + n2 * 11 + n3 * 13 + n4 * 14;
    c[0] = BASE[0] + g;
    c[1] = BASE[1] + g * 0.92;
    c[2] = BASE[2] + g * 0.82;
    tinte(196, 108, 96, 0.3 * gauss((ax - 0.44) ** 2 + (y + 0.42) ** 2, 0.17) * suave(-0.5, -0.2, z));
    tinte(198, 106, 94, 0.3 * gauss(x * x + (y + 0.4) ** 2 + (z - 0.45) ** 2, 0.12));
    tinte(196, 112, 100, 0.35 * suave(0.72, 0.8, ax) * suave(-0.65, -0.5, y) * (1 - suave(0.15, 0.3, y)));
    tinte(150, 102, 100, 0.22 * gauss((ax - 0.29) ** 2 * 0.55 + (y + 0.15) ** 2 * 2.4, 0.09) * suave(-0.2, 0, z));
    tinte(128, 80, 72, 0.3 * gauss((ax - 0.28) ** 2 * 0.3 + (y - 0.105) ** 2 * 3, 0.055) * suave(-0.2, 0, z));
    const b = zonaBarba(x, y, z, w);
    tinte(150, 122, 116, 0.16 * Math.max(b.bigote, b.menton, b.resto));
    const l = suave(0.14, 0.42, w) * suave(-0.1, 0.05, z);
    tinte(176, 98, 94, 0.82 * l);
    tinte(112, 58, 56, 0.75 * l * gauss((y + 0.72) ** 2, 0.014));
    tinte(122, 70, 62, 0.55 * gauss((ax - 0.085) ** 2 + (y + 0.555) ** 2 * 3 + (z - 0.3) ** 2 * 0.4, 0.035));
    tinte(120, 78, 66, 0.3 * gauss((ax - 0.3) ** 2 * 0.45 + (y - 0.02) ** 2 * 1.6 - 0, 0.075) * suave(-0.25, -0.02, z) * suave(0.1, 0.2, Math.abs(ax - 0.29) + Math.abs(y) * 1.4));
    tinte(150, 100, 84, 0.34 * suave(-1.18, -1.42, y) * suave(-0.9, -0.4, z));
    if (y < -1.3) tinte(170, 122, 104, 0.25 * suave(-1.3, -1.7, y));
    return c;
  };
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t], b = tris[t + 1], d = tris[t + 2];
    const x0 = uv[a * 2] * ancho, y0 = (1 - uv[a * 2 + 1]) * ancho;
    const x1 = uv[b * 2] * ancho, y1 = (1 - uv[b * 2 + 1]) * ancho;
    const x2 = uv[d * 2] * ancho, y2 = (1 - uv[d * 2 + 1]) * ancho;
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(area) < 1e-6) continue;
    const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)) - 1), maxX = Math.min(ancho - 1, Math.ceil(Math.max(x0, x1, x2)) + 1);
    const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)) - 1), maxY = Math.min(ancho - 1, Math.ceil(Math.max(y0, y1, y2)) + 1);
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) {
        const qx = x + 0.5, qy = y + 0.5;
        const w0 = ((x1 - qx) * (y2 - qy) - (x2 - qx) * (y1 - qy)) / area;
        const w1 = ((x2 - qx) * (y0 - qy) - (x0 - qx) * (y2 - qy)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < -0.04 || w1 < -0.04 || w2 < -0.04) continue;
        const col = color(
          w0 * pos[a * 3] + w1 * pos[b * 3] + w2 * pos[d * 3] - E.x,
          w0 * pos[a * 3 + 1] + w1 * pos[b * 3 + 1] + w2 * pos[d * 3 + 1] - E.y,
          w0 * pos[a * 3 + 2] + w1 * pos[b * 3 + 2] + w2 * pos[d * 3 + 2] - E.z,
          w0 * lab[a] + w1 * lab[b] + w2 * lab[d],
        );
        const o = (y * ancho + x) * 4;
        px[o] = col[0];
        px[o + 1] = col[1];
        px[o + 2] = col[2];
        px[o + 3] = 255;
      }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(lienzo);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function ojoTextura() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const x = c.getContext("2d");
  x.fillStyle = "#e4ded8";
  x.fillRect(0, 0, 1024, 512);
  const cx = 256, cy = 256;
  const sombra = x.createRadialGradient(cx, cy, 90, cx, cy, 260);
  sombra.addColorStop(0, "rgba(0,0,0,0)");
  sombra.addColorStop(1, "rgba(120,60,50,.45)");
  x.fillStyle = sombra;
  x.fillRect(0, 0, 1024, 512);
  const r = 78;
  const iris = x.createRadialGradient(cx, cy, 14, cx, cy, r);
  iris.addColorStop(0, "#6b4a2c");
  iris.addColorStop(0.45, "#5d7182");
  iris.addColorStop(1, "#34424f");
  x.fillStyle = iris;
  x.beginPath();
  x.arc(cx, cy, r, 0, 7);
  x.fill();
  const d = azar(9);
  for (let i = 0; i < 260; i++) {
    const a = d() * 7, r0 = 22 + d() * 16, r1 = r0 + 14 + d() * 30;
    x.strokeStyle = d() > 0.5 ? "rgba(190,210,220,.28)" : "rgba(15,20,28,.3)";
    x.lineWidth = 1 + d() * 2;
    x.beginPath();
    x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    x.lineTo(cx + Math.cos(a) * Math.min(r1, r - 3), cy + Math.sin(a) * Math.min(r1, r - 3));
    x.stroke();
  }
  x.lineWidth = 7;
  x.strokeStyle = "rgba(20,24,30,.85)";
  x.beginPath();
  x.arc(cx, cy, r - 2, 0, 7);
  x.stroke();
  x.fillStyle = "#07070a";
  x.beginPath();
  x.arc(cx, cy, 30, 0, 7);
  x.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ───────────── Muestreo de la superficie ───────────── */
function superficie(cab) {
  const { pos, nor, tris, lab, E } = cab;
  const nT = tris.length / 3;
  const centros = new Float32Array(nT * 4);
  const areas = new Float32Array(nT);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let t = 0; t < nT; t++) {
    const [a, b, c] = [tris[t * 3], tris[t * 3 + 1], tris[t * 3 + 2]];
    A.fromArray(pos, a * 3);
    B.fromArray(pos, b * 3);
    C.fromArray(pos, c * 3);
    centros.set([(A.x + B.x + C.x) / 3 - E.x, (A.y + B.y + C.y) / 3 - E.y, (A.z + B.z + C.z) / 3 - E.z, (lab[a] + lab[b] + lab[c]) / 3], t * 4);
    areas[t] = B.sub(A).cross(C.sub(A)).length() / 2;
  }
  // n puntos repartidos donde peso(x, y, z, labio) > 0
  return function muestrear(n, peso, semilla) {
    const acum = new Float32Array(nT);
    let total = 0;
    for (let t = 0; t < nT; t++) {
      const o = t * 4;
      total += areas[t] * peso(centros[o], centros[o + 1], centros[o + 2], centros[o + 3]);
      acum[t] = total;
    }
    const d = azar(semilla);
    const salida = [];
    let intentos = 0;
    while (salida.length < n && intentos < n * 4) {
      intentos++;
      const r = d() * total;
      let lo = 0, hi = nT - 1;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (acum[m] < r) lo = m + 1;
        else hi = m;
      }
      const [a, b, c] = [tris[lo * 3], tris[lo * 3 + 1], tris[lo * 3 + 2]];
      let u = d(), v = d();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const w = 1 - u - v;
      const p = [0, 1, 2].map((k) => w * pos[a * 3 + k] + u * pos[b * 3 + k] + v * pos[c * 3 + k]);
      const q = [0, 1, 2].map((k) => w * nor[a * 3 + k] + u * nor[b * 3 + k] + v * nor[c * 3 + k]);
      const l = Math.hypot(...q) || 1;
      const x = p[0] - E.x, y = p[1] - E.y, z = p[2] - E.z;
      const lw = w * lab[a] + u * lab[b] + v * lab[c];
      if (d() > peso(x, y, z, lw)) continue;
      salida.push({ x, y, z, nx: q[0] / l, ny: q[1] / l, nz: q[2] / l, lw, r1: d(), r2: d(), r3: d() });
    }
    return salida;
  };
}

/* ───────────── Peinados ───────────── */
// Cada peinado dice, para cada raíz: largo, hacia dónde va, cuánto se levanta, cuánto cae, rizo y desorden.
const V = (x, y, z) => [x, y, z];
const ESTILOS = {
  degradado(r, z) {
    const alto = suave(0.1, 0.62, r.y);
    return {
      L: mezcla(0.012 + 0.11 * alto, 0.3 + 0.2 * z.frente, z.arriba),
      flujo: z.arriba > 0.5 ? V(-0.35, 0.95, 0.45) : V(0, -1, -0.3),
      alza: mezcla(0.3, 0.62, z.arriba),
      curva: 0.6,
      desorden: 0.16,
    };
  },
  clasico(r, z) {
    const lado = r.x > 0.34 ? 1 : -1;
    if (z.arriba > 0.35 && Math.abs(r.x - 0.34) < 0.028) return { L: 0 };
    return {
      L: mezcla(0.16, lado < 0 ? 0.66 : 0.34, z.arriba),
      flujo: z.arriba > 0.4 ? V(lado, -0.12, -0.38) : V(0, -1, -0.35),
      alza: mezcla(0.12, 0.2 + 0.3 * z.frente, z.arriba),
      curva: 0.75,
      desorden: 0.06,
    };
  },
  pompadour(r, z) {
    return {
      L: mezcla(0.04 + 0.1 * suave(0.25, 0.65, r.y), 0.42 + 0.34 * z.frente, z.arriba),
      flujo: z.arriba > 0.5 ? V(0, -0.1, -1) : V(0, -0.45, -1),
      alza: mezcla(0.14, 0.34 + 0.5 * z.frente, z.arriba),
      curva: 0.9,
      desorden: 0.05,
    };
  },
  crop(r, z) {
    const alto = suave(0.15, 0.65, r.y);
    return {
      L: mezcla(0.012 + 0.09 * alto, 0.26 + 0.08 * z.frente, z.arriba),
      flujo: z.arriba > 0.5 ? V(0.15, -0.35, 1) : V(0, -1, -0.2),
      alza: mezcla(0.3, 0.34, z.arriba),
      curva: 0.6,
      desorden: 0.3,
    };
  },
  atras(r, z) {
    return {
      L: mezcla(0.28, 0.85, z.arriba),
      flujo: V(r.x * 0.1, -0.45, -1),
      alza: mezcla(0.05, 0.08 + 0.16 * z.frente, z.arriba),
      curva: 0.85,
      desorden: 0.04,
    };
  },
  rizos(r, z) {
    const alto = suave(0.15, 0.65, r.y);
    return {
      L: mezcla(0.03 + 0.1 * alto, 0.24 + 0.12 * r.r2, z.arriba),
      flujo: V(r.x * 0.4, 0.1, z.arriba > 0.5 ? 0.7 : -0.3),
      alza: mezcla(0.35, 0.62, z.arriba),
      curva: 0.4,
      rizo: mezcla(0.01, 0.058, z.arriba),
      vueltas: mezcla(3, 10.5, z.arriba),
      grupo: z.arriba > 0.5 ? 0.13 : 0,
      desorden: 0.16,
    };
  },
  rapado() {
    return { L: 0.03, flujo: V(0, -0.5, -1), alza: 0.75, curva: 0, desorden: 0.1 };
  },
  largo(r, z) {
    const lado = r.x >= 0 ? 1 : -1;
    const delante = suave(-0.95, -0.45, r.z);
    return {
      L: mezcla(1.25, 1.85, z.arriba) * (0.85 + 0.25 * r.r2),
      flujo: V(lado * (0.3 + delante * 0.35), -0.55, -0.7),
      alza: mezcla(0.05, 0.14, z.arriba),
      caida: 1.5,
      curva: 0.9,
      desorden: 0.07,
      cae: true,
    };
  },
  antes(r, z) {
    return {
      L: mezcla(0.4, 0.7, z.arriba) * (0.6 + 0.8 * r.r2),
      flujo: V(r.x * 0.55 + (r.r1 - 0.5) * 0.5, -0.85 + r.r3 * 0.4, 0.45 * z.frente - 0.35),
      alza: 0.26,
      caida: 0.9,
      curva: 0.55,
      rizo: 0.022,
      desorden: 0.42,
      cae: true,
    };
  },
};

const BARBAS = {
  ninguna: () => ({ L: 0 }),
  sombra: (r, b) => ({ L: Math.max(b.bigote, b.menton, b.resto) > 0.3 ? 0.022 : 0 }),
  corta: (r, b) => ({ L: Math.max(b.bigote * 0.07, b.menton * 0.085, b.resto * 0.055), alza: 0.45 }),
  completa: (r, b) => ({ L: Math.max(b.bigote * 0.17, b.menton * 0.48, b.resto * (0.13 + 0.2 * suave(-0.85, -1.2, r.y))), alza: 0.38, caida: 0.9, rizo: 0.012 }),
  bigote: (r, b) => ({ L: b.bigote * 0.17, alza: 0.35, caida: 0.6 }),
  candado: (r, b) => {
    const boca = Math.abs(r.x) < 0.34 ? 1 : 0;
    return { L: Math.max(b.bigote * 0.14, b.menton * boca * 0.2, b.resto * boca * (r.y < -0.7 ? 0.08 : 0)), alza: 0.4, caida: 0.5 };
  },
  antes: (r, b) => ({ L: Math.max(b.bigote * 0.2, b.menton * 0.62, b.resto * (0.2 + 0.25 * suave(-0.85, -1.2, r.y))), alza: 0.45, caida: 1, rizo: 0.025 }),
};

/* Densidad que se pinta sobre la piel (sombra del pelo muy corto). */
function densidadPelo(estilo, x, y, z) {
  const zona = zonaPelo(x, y, z);
  if (zona.d <= 0) return 0;
  const arriba = suave(0.5, 0.82, y);
  const alto = suave(-0.35, 0.62, y);
  if (estilo === "rapado") return 0.84 * zona.d;
  if (estilo === "degradado" || estilo === "crop" || estilo === "rizos") return mezcla(0.06 + 0.8 * alto, 0.95, arriba) * zona.d;
  if (estilo === "clasico") return (arriba > 0.35 && Math.abs(x - 0.34) < 0.03 ? 0.05 : mezcla(0.45 + 0.35 * alto, 0.92, arriba)) * zona.d;
  if (estilo === "pompadour") return mezcla(0.2 + 0.6 * alto, 0.92, arriba) * zona.d;
  return 0.92 * zona.d;
}
function densidadBarba(barba, x, y, z, w) {
  const b = zonaBarba(x, y, z, w);
  const todo = Math.max(b.bigote, b.menton, b.resto);
  if (barba === "sombra") return 0.55 * todo;
  if (barba === "corta") return 0.82 * todo;
  if (barba === "completa" || barba === "antes") return 0.9 * todo;
  if (barba === "bigote") return 0.75 * b.bigote;
  if (barba === "candado") return Math.abs(x) < 0.34 ? 0.82 * Math.max(b.bigote, b.menton, y < -0.7 ? b.resto : 0) : 0;
  return 0;
}

const NP = 6;
function peinar(raices, receta, info, E) {
  const n = raices.length;
  const pos = new Float32Array(n * NP * 3);
  const tan = new Float32Array(n * NP * 3);
  const largo = new Float32Array(n);
  const p = [0, 0, 0];
  const d = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const r = raices[i];
    const e = receta(r, info(r));
    const L = e.L ?? 0;
    largo[i] = L;
    const alza = e.alza ?? 0.5;
    const curva = e.curva ?? 0.5;
    const caida = e.caida ?? 0;
    const desorden = e.desorden ?? 0.1;
    // La dirección del peine, apoyada sobre la superficie.
    let [fx, fy, fz] = e.flujo ?? [0, -1, 0];
    const k = fx * r.nx + fy * r.ny + fz * r.nz;
    fx -= r.nx * k;
    fy -= r.ny * k;
    fz -= r.nz * k;
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl;
    fy /= fl;
    fz /= fl;
    const ex = (r.x - CENTRO[0]) / RADIOS[0], ey = (r.y - CENTRO[1]) / RADIOS[1], ez = (r.z - CENTRO[2]) / RADIOS[2];
    const q0 = Math.hypot(ex, ey, ez);
    p[0] = r.x;
    p[1] = r.y;
    p[2] = r.z;
    const paso = L / (NP - 1);
    // En los rizos los pelos vecinos giran juntos y se buscan en la punta: así se ven bucles y no frizz.
    let fase = r.r1 * 6.283;
    let jx = 0, jy = 0, jz = 0;
    if (e.grupo) {
      const c = e.grupo;
      const ix = Math.floor(r.x / c), iy = Math.floor(r.y / c), iz = Math.floor(r.z / c);
      fase = (Math.abs(Math.sin(ix * 127.1 + iy * 311.7 + iz * 74.7) * 43758.5453) % 1) * 6.283 + r.r1 * 0.6;
      jx = (ix + 0.5) * c - r.x;
      jy = (iy + 0.5) * c - r.y;
      jz = (iz + 0.5) * c - r.z;
    }
    const sigueCraneo = r.y > -0.3;
    for (let j = 0; j < NP; j++) {
      const s = j / (NP - 1);
      const o = (i * NP + j) * 3;
      let ox = 0, oy = 0, oz = 0;
      if (e.rizo && j) {
        const a = fase + s * (e.vueltas ?? L * 11);
        ox = Math.cos(a) * e.rizo;
        oy = Math.sin(a * 1.3) * e.rizo * 0.6;
        oz = Math.sin(a) * e.rizo;
      }
      pos[o] = p[0] + ox + jx * s * 0.8 + E.x;
      pos[o + 1] = p[1] + oy + jy * s * 0.8 + E.y;
      pos[o + 2] = p[2] + oz + jz * s * 0.8 + E.z;
      if (j === NP - 1) break;
      const peso = alza * (1 - s * curva);
      let nx = r.nx, ny = r.ny, nz = r.nz, gx = fx, gy = fy, gz = fz;
      if (sigueCraneo && j && p[1] > -0.15) {
        nx = (p[0] - CENTRO[0]) / RADIOS[0] ** 2;
        ny = (p[1] - CENTRO[1]) / RADIOS[1] ** 2;
        nz = (p[2] - CENTRO[2]) / RADIOS[2] ** 2;
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl;
        ny /= nl;
        nz /= nl;
        const peine = e.flujo ?? [0, -1, 0];
        const kk = peine[0] * nx + peine[1] * ny + peine[2] * nz;
        gx = peine[0] - nx * kk;
        gy = peine[1] - ny * kk;
        gz = peine[2] - nz * kk;
        const gl = Math.hypot(gx, gy, gz) || 1;
        gx /= gl;
        gy /= gl;
        gz /= gl;
      }
      d[0] = nx * peso + gx * (1 - peso) + (r.r2 - 0.5) * desorden;
      d[1] = ny * peso + gy * (1 - peso) - caida * s * s + (r.r3 - 0.5) * desorden;
      d[2] = nz * peso + gz * (1 - peso) + (r.r1 - 0.5) * desorden;
      const dl = Math.hypot(...d) || 1;
      p[0] += (d[0] / dl) * paso;
      p[1] += (d[1] / dl) * paso;
      p[2] += (d[2] / dl) * paso;
      // Que no se meta dentro de la cabeza ni tape la cara.
      const ax = (p[0] - CENTRO[0]) / RADIOS[0], ay = (p[1] - CENTRO[1]) / RADIOS[1], az = (p[2] - CENTRO[2]) / RADIOS[2];
      const q = Math.hypot(ax, ay, az);
      const minimo = Math.min(q0, 1.08) + 0.04 * s * (e.cae ? 2.2 : 1);
      if (L > 0.05 && q < minimo && p[1] > -0.9) {
        const f = minimo / (q || 1);
        p[0] = CENTRO[0] + ax * f * RADIOS[0];
        p[1] = CENTRO[1] + ay * f * RADIOS[1];
        p[2] = CENTRO[2] + az * f * RADIOS[2];
      }
      if (e.cae && p[2] > -0.45 && p[1] < 0.55 && Math.abs(p[0]) < 0.82) p[0] = (p[0] >= 0 ? 1 : -1) * mezcla(Math.abs(p[0]), 0.84, suave(0.55, 0.2, p[1]));
      if (e.cae && p[1] < -1.55) {
        const h = Math.hypot(p[0], p[2] + 1.05);
        const min = 0.92 + (-1.55 - p[1]) * 0.7;
        if (h < min) {
          p[0] *= min / (h || 1);
          p[2] = -1.05 + (p[2] + 1.05) * (min / (h || 1));
        }
      }
    }
    for (let j = 0; j < NP; j++) {
      const a = (i * NP + Math.max(0, j - 1)) * 3, b = (i * NP + Math.min(NP - 1, j + 1)) * 3, o = (i * NP + j) * 3;
      const tx = pos[b] - pos[a], ty = pos[b + 1] - pos[a + 1], tz = pos[b + 2] - pos[a + 2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tan[o] = tx / tl;
      tan[o + 1] = ty / tl;
      tan[o + 2] = tz / tl;
    }
  }
  return { pos, tan, largo };
}

/* ───────────── Mechas como cintas que miran a la cámara ───────────── */
function mechones(raices, uni, ancho, semilla) {
  const n = raices.length;
  const nv = n * NP * 2;
  const geo = new THREE.BufferGeometry();
  const attr = (k) => new THREE.BufferAttribute(new Float32Array(nv * k), k);
  const at = { aA: attr(3), aB: attr(3), tA: attr(3), tB: attr(3), lA: attr(1), lB: attr(1), lado: attr(1), t: attr(1), azar: attr(1), llave: attr(1) };
  const d = azar(semilla);
  for (let i = 0; i < n; i++) {
    const a = d();
    const llave = acotar(0.5 - raices[i].x / 1.8 + (d() - 0.5) * 0.07);
    for (let j = 0; j < NP; j++)
      for (let s = 0; s < 2; s++) {
        const v = (i * NP + j) * 2 + s;
        at.lado.array[v] = s ? 1 : -1;
        at.t.array[v] = j / (NP - 1);
        at.azar.array[v] = a;
        at.llave.array[v] = llave;
      }
  }
  const idx = new Uint32Array(n * (NP - 1) * 6);
  let o = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < NP - 1; j++) {
      const v = (i * NP + j) * 2;
      idx.set([v, v + 1, v + 2, v + 1, v + 3, v + 2], o);
      o += 6;
    }
  for (const [k, a] of Object.entries(at)) geo.setAttribute(k, a);
  geo.setAttribute("position", at.aA);
  geo.setIndex(new THREE.BufferAttribute(idx, 1));

  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uMix: uni.uMix, uOla: uni.uOla, uModo: uni.uModo, uPelo: uni.uPelo, uAncho: { value: ancho } },
    vertexShader: `
      attribute vec3 aA; attribute vec3 aB; attribute vec3 tA; attribute vec3 tB;
      attribute float lA; attribute float lB; attribute float lado; attribute float t; attribute float azar; attribute float llave;
      uniform float uMix; uniform float uOla; uniform float uModo; uniform float uAncho;
      varying vec3 vTan; varying vec3 vPos; varying float vT; varying float vAzar; varying float vLargo;
      void main() {
        float m = uModo < 0.5 ? uMix : smoothstep(llave - 0.05, llave + 0.05, uOla);
        vec3 p = mix(aA, aB, m);
        vec3 tg = mix(tA, tB, m);
        float largo = mix(lA, lB, m);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vec3 tv = normalize(mat3(modelViewMatrix) * tg + vec3(0.0, 0.0001, 0.0));
        vec3 costado = normalize(cross(tv, -mv.xyz));
        float w = uAncho * (1.0 - 0.72 * t) * (0.75 + 0.5 * azar) * smoothstep(0.004, 0.018, largo);
        mv.xyz += costado * lado * w * 0.5;
        vTan = tv; vPos = mv.xyz; vT = t; vAzar = azar; vLargo = largo;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uPelo;
      varying vec3 vTan; varying vec3 vPos; varying float vT; varying float vAzar; varying float vLargo;
      float brillo(vec3 T, vec3 L) { float c = dot(T, L); return sqrt(max(0.0, 1.0 - c * c)); }
      void main() {
        vec3 T = normalize(vTan);
        vec3 V = normalize(-vPos);
        vec3 L = normalize(vec3(0.45, 0.65, 0.62));
        vec3 L2 = normalize(vec3(-0.75, 0.35, -0.2));
        float raiz = mix(0.38, 1.0, smoothstep(0.0, 0.8, vT));
        float d1 = brillo(T, L), d2 = brillo(T, L2);
        float h = brillo(T, normalize(L + V));
        float esp = pow(h, 70.0) * 0.5 + pow(h, 12.0) * 0.12;
        float claro = dot(uPelo, vec3(0.33));
        vec3 base = uPelo * (0.7 + 0.6 * vAzar);
        vec3 col = base * (0.2 + 0.95 * d1 * d1 + 0.45 * d2 * d2) * raiz;
        col += (uPelo * 1.6 + 0.035) * esp * raiz * (0.3 + 0.7 * vAzar) * (0.6 + claro) * smoothstep(0.02, 0.22, vLargo);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const malla = new THREE.Mesh(geo, mat);
  malla.frustumCulled = false;

  const poner = (ranura, datos) => {
    const P = at[`a${ranura}`].array, T = at[`t${ranura}`].array, Ls = at[`l${ranura}`].array;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < NP; j++) {
        const s = (i * NP + j) * 3;
        for (let lado = 0; lado < 2; lado++) {
          const v = (i * NP + j) * 2 + lado;
          P[v * 3] = datos.pos[s];
          P[v * 3 + 1] = datos.pos[s + 1];
          P[v * 3 + 2] = datos.pos[s + 2];
          T[v * 3] = datos.tan[s];
          T[v * 3 + 1] = datos.tan[s + 1];
          T[v * 3 + 2] = datos.tan[s + 2];
          Ls[v] = datos.largo[i];
        }
      }
    at[`a${ranura}`].needsUpdate = at[`t${ranura}`].needsUpdate = at[`l${ranura}`].needsUpdate = true;
  };
  return { malla, poner };
}

/* ───────────── Capa de barbero ───────────── */
// La tela cae sola, pero nunca por debajo de la piel: se apoya en los hombros del personaje.
function capa(E, cuerpoPos) {
  const S = 128, R = 40;
  const yc = E.y - 1.66, zc = E.z - 1.04;
  const RX = 0.69, RZ = 0.71;
  const celda = 0.11;
  const alturas = new Map();
  for (let i = 0; i < cuerpoPos.length; i += 3) {
    const x = cuerpoPos[i], y = cuerpoPos[i + 1], z = cuerpoPos[i + 2];
    if (y > yc + 0.34 || ((x / RX) ** 2 + ((z - zc) / RZ) ** 2) < 0.88) continue;
    const k = `${Math.round(x / celda)},${Math.round(z / celda)}`;
    if (!(alturas.get(k) > y)) alturas.set(k, y);
  }
  const altura = (x, z) => {
    let m = -Infinity;
    const cx = Math.round(x / celda), cz = Math.round(z / celda);
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const a = alturas.get(`${cx + dx},${cz + dz}`);
        if (a > m) m = a;
      }
    return m;
  };
  const perfil = (t) => {
    const a = acotar(t / 0.42);
    const e = 1 - (1 - a) * (1 - a);
    return {
      // La tela se abre hacia abajo: así no parece una caja cuando la pantalla es ancha.
      rx: mezcla(RX, 2.25, e) + Math.max(0, t - 0.42) * 1.9,
      rz: mezcla(RZ, 1.45, e) + Math.max(0, t - 0.42) * 1.1,
      y: yc - (t < 0.42 ? 0.8 * a ** 1.6 : 0.8 + ((t - 0.42) / 0.58) * 1.9),
    };
  };
  const pos = new Float32Array((R + 1) * (S + 1) * 3);
  const uv = [], idx = [];
  // El cuello sube por los lados (se apoya en el trapecio) con una curva lisa.
  let apoyo = 0;
  for (const a of [Math.PI / 2, -Math.PI / 2])
    for (let da = -0.5; da <= 0.5; da += 0.1) apoyo = Math.max(apoyo, altura(Math.sin(a + da) * RX, zc + Math.cos(a + da) * RZ) + 0.06 - yc);
  const yy = [];
  for (let i = 0; i <= R; i++) {
    const t = i / R;
    const { rx, rz, y } = perfil(t);
    const fila = new Float32Array(S);
    for (let j = 0; j < S; j++) {
      const a = (j / S) * Math.PI * 2;
      const pliegue = 1 + t * (0.05 * Math.sin(a * 11 + Math.sin(a * 3) * 2.2) + 0.022 * Math.sin(a * 23 + 1));
      const x = Math.sin(a) * rx * pliegue, z = zc + Math.cos(a) * rz * pliegue;
      const libre = y + apoyo * (0.5 + 0.5 * Math.sin(a) ** 2) * (1 - suave(0, 0.3, t));
      fila[j] = Math.max(libre, altura(x, z) + 0.08);
    }
    // Sin escalones alrededor del cuello.
    const lisa = Float32Array.from(fila, (_, j) => {
      let sum = 0, peso = 0;
      for (let k = -7; k <= 7; k++) {
        const w = Math.exp(-(k * k) / 18);
        sum += w * fila[(j + k + S) % S];
        peso += w;
      }
      return Math.max(sum / peso, fila[j] - 0.035);
    });
    yy.push(lisa);
  }
  // Se alisa sin bajar nunca de lo que ya había.
  for (let n = 0; n < 6; n++)
    for (let i = 0; i <= R; i++) {
      const copia = Float32Array.from(yy[i]);
      for (let j = 0; j < S; j++) {
        const m = (copia[(j + S - 1) % S] + copia[(j + 1) % S] + yy[Math.max(0, i - 1)][j] + yy[Math.min(R, i + 1)][j]) / 4;
        yy[i][j] = Math.max(copia[j], m);
      }
    }
  // El borde junto al cuello queda por encima de la tela que sigue y sin picos (de lado se veía un nudo).
  for (let j = 0; j < S; j++) yy[0][j] = Math.max(yy[0][j], yy[1][j] + 0.012);
  const alto = Float32Array.from(yy[0], (_, j) => {
    let m = -Infinity;
    for (let k = -6; k <= 6; k++) m = Math.max(m, yy[0][(j + k + S) % S]);
    return m;
  });
  yy[0] = Float32Array.from(alto, (_, j) => {
    let sum = 0, peso = 0;
    for (let k = -6; k <= 6; k++) {
      const w = Math.exp(-(k * k) / 12);
      sum += w * alto[(j + k + S) % S];
      peso += w;
    }
    return sum / peso;
  });
  const collar = [];
  for (let i = 0; i <= R; i++) {
    const t = i / R;
    const { rx, rz } = perfil(t);
    for (let j = 0; j <= S; j++) {
      const a = (j / S) * Math.PI * 2;
      const pliegue = 1 + t * (0.05 * Math.sin(a * 11 + Math.sin(a * 3) * 2.2) + 0.022 * Math.sin(a * 23 + 1));
      const o = (i * (S + 1) + j) * 3;
      pos[o] = Math.sin(a) * rx * pliegue;
      pos[o + 1] = yy[i][j % S];
      pos[o + 2] = zc + Math.cos(a) * rz * pliegue;
      uv.push((j / S) * 30, t * 6);
      if (i === 0 && j < S && j % 2 === 0) collar.push(new THREE.Vector3(pos[o], pos[o + 1] + 0.012, pos[o + 2]));
    }
  }
  for (let i = 0; i < R; i++)
    for (let j = 0; j < S; j++) {
      const a = i * (S + 1) + j, b = a + S + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  x.fillStyle = "#0c0d10";
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = "rgba(255,255,255,.035)";
  x.fillRect(30, 0, 2, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  const grupo = new THREE.Group();
  grupo.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0, envMapIntensity: 0.5, side: THREE.DoubleSide })));
  grupo.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(collar, true), 160, 0.042, 10, true), new THREE.MeshStandardMaterial({ color: 0xdedbd3, roughness: 0.75 })));
  return grupo;
}

/* ───────────── Rizos ───────────── */
// Bucles sueltos sobre la coronilla: con pelos rectos solo parecía pelo en punta.
function bucles(raices, E, cuantos) {
  const arriba = raices.filter((r) => r.y > 0.56);
  const salto = Math.max(1, arriba.length / cuantos);
  const elegidas = Array.from({ length: Math.min(cuantos, arriba.length) }, (_, i) => arriba[Math.floor(i * salto)]);
  const forma = new THREE.TorusGeometry(0.05, 0.0115, 5, 18, Math.PI * 1.7);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, envMapIntensity: 0.7 });
  const malla = new THREE.InstancedMesh(forma, mat, elegidas.length);
  malla.visible = false;
  malla.frustumCulled = false;
  const n = new THREE.Vector3(), t = new THREE.Vector3(), eje = new THREE.Vector3(), o = new THREE.Object3D();
  const Z = new THREE.Vector3(0, 0, 1);
  const sitios = elegidas.map((r) => {
    n.set(r.nx, r.ny, r.nz).normalize();
    t.set(Math.cos(r.r1 * 6.283), r.r2 - 0.5, Math.sin(r.r1 * 6.283));
    eje.crossVectors(n, t).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(Z, eje);
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(eje, r.r3 * 6.283));
    const fuera = 0.05 + 0.13 * r.r2;
    return { p: new THREE.Vector3(r.x + n.x * fuera, r.y + n.y * fuera, r.z + n.z * fuera).add(E), q, e: 0.75 + 0.6 * r.r3 };
  });
  let puesto = -1;
  return {
    malla,
    poner(k, color) {
      mat.color.copy(color).multiplyScalar(0.92);
      malla.visible = k > 0.01;
      if (!malla.visible || Math.abs(k - puesto) < 0.004) return;
      puesto = k;
      sitios.forEach((s, i) => {
        o.position.copy(s.p);
        o.quaternion.copy(s.q);
        o.scale.setScalar(s.e * k);
        o.updateMatrix();
        malla.setMatrixAt(i, o.matrix);
      });
      malla.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ───────────── Pelos que caen ───────────── */
function recortes(uni, cuantos) {
  const forma = new THREE.PlaneGeometry(0.012, 0.16, 1, 4);
  const p = forma.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getY(i) ** 2 * 2.4);
  forma.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 0.45, side: THREE.DoubleSide });
  const malla = new THREE.InstancedMesh(forma, mat, cuantos);
  malla.frustumCulled = false;
  const vivos = Array.from({ length: cuantos }, () => ({ vida: 0 }));
  const o = new THREE.Object3D();
  o.scale.setScalar(0);
  o.updateMatrix();
  for (let i = 0; i < cuantos; i++) malla.setMatrixAt(i, o.matrix);
  let sig = 0;
  return {
    malla,
    soltar(x, y, z, vx, vy, vz, escala) {
      const r = vivos[sig];
      sig = (sig + 1) % cuantos;
      Object.assign(r, { x, y, z, vx, vy, vz, vida: 1.5, e: escala, a: Math.random() * 6, b: Math.random() * 6, ga: (Math.random() - 0.5) * 9, gb: (Math.random() - 0.5) * 9 });
    },
    mover(dt) {
      let hay = false;
      mat.color.copy(uni.uPelo.value).multiplyScalar(1.3);
      for (let i = 0; i < cuantos; i++) {
        const r = vivos[i];
        if (r.vida <= 0) continue;
        hay = true;
        r.vida -= dt;
        r.vy -= 6.5 * dt;
        r.vx *= 1 - 1.4 * dt;
        r.vz *= 1 - 1.4 * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.z += r.vz * dt;
        r.a += r.ga * dt;
        r.b += r.gb * dt;
        o.position.set(r.x, r.y, r.z);
        o.rotation.set(r.a, r.b, r.a * 0.4);
        o.scale.setScalar(r.vida > 0 ? r.e * Math.min(1, r.vida * 2.5) : 0);
        o.updateMatrix();
        malla.setMatrixAt(i, o.matrix);
      }
      if (hay) malla.instanceMatrix.needsUpdate = true;
      return hay;
    },
  };
}

/* ───────────── El personaje armado ───────────── */
export async function crearPersona({ movil = false } = {}) {
  const lienzo = document.createElement("canvas");
  lienzo.className = "persona-lienzo";
  if (!lienzo.getContext("webgl2")) throw new Error("Sin 3D en este equipo");
  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  render.toneMapping = THREE.AgXToneMapping;
  render.toneMappingExposure = 1.18;
  render.setPixelRatio(Math.min(devicePixelRatio, movil ? 1.6 : 2));

  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(render);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.24;
  const luz = (color, i, x, y, z) => {
    const l = new THREE.DirectionalLight(color, i);
    l.position.set(x, y, z);
    escena.add(l);
  };
  luz(0xfff0e4, 3.4, 3.2, 3.2, 3.4);
  luz(0xdbe6ff, 0.6, -4, 0.6, 2);
  luz(0xffffff, 2.6, -2.6, 2.2, -3.4);
  luz(0xffd9b0, 1.3, 3.2, 1, -2.6);

  const base = await cuerpo();
  const cab = cabezaDe(base);
  const E = cab.E;

  const uni = {
    uMix: { value: 0 },
    uOla: { value: 0 },
    uModo: { value: 0 },
    uPelo: { value: new THREE.Color("#2b1c12") },
  };

  const busto = new THREE.Group();
  const eje = new THREE.Vector3(0, E.y, E.z - 0.85);
  busto.position.copy(eje);
  const dentro = new THREE.Group();
  dentro.position.copy(eje).negate();
  busto.add(dentro);
  escena.add(busto);

  /* Piel */
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(cab.pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(cab.nor, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(cab.uv, 2));
  geo.setIndex(cab.tris);
  geo.morphAttributes.position = [new THREE.BufferAttribute(cab.dPos, 3)];
  geo.morphAttributes.normal = [new THREE.BufferAttribute(cab.dNor, 3)];
  geo.morphTargetsRelative = true;
  const nv = cab.pos.length / 3;
  const dA = new THREE.BufferAttribute(new Float32Array(nv), 1);
  const dB = new THREE.BufferAttribute(new Float32Array(nv), 1);
  const llave = new Float32Array(nv);
  for (let i = 0; i < nv; i++) llave[i] = acotar(0.5 - cab.pos[i * 3] / 1.8);
  geo.setAttribute("dA", dA);
  geo.setAttribute("dB", dB);
  geo.setAttribute("llave", new THREE.BufferAttribute(llave, 1));
  const piel = new THREE.MeshPhysicalMaterial({
    map: pintarPiel(cab, movil ? 1024 : 2048),
    roughness: 0.55,
    metalness: 0,
    sheen: 0.45,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color("#b5533f"),
    specularIntensity: 0.45,
  });
  piel.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uMix: uni.uMix, uOla: uni.uOla, uModo: uni.uModo, uPelo: uni.uPelo });
    s.vertexShader =
      "attribute float dA; attribute float dB; attribute float llave; uniform float uMix; uniform float uOla; uniform float uModo; varying float vDens; varying vec3 vObj;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n float m = uModo < 0.5 ? uMix : smoothstep(llave - 0.05, llave + 0.05, uOla); vDens = mix(dA, dB, m); vObj = position;",
      );
    s.fragmentShader =
      "uniform vec3 uPelo; varying float vDens; varying vec3 vObj;\nfloat h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }\n" +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float grano = h13(floor(vObj * 95.0)) * 0.5 + h13(floor(vObj * 210.0) + 7.0) * 0.5;
        float d = clamp(vDens, 0.0, 1.0);
        float mota = smoothstep(0.98 - d, 1.12 - d * 0.7, grano + 0.12);
        float cubre = max(d * 0.5 + mota * d * 0.55, smoothstep(0.7, 0.9, d) * 0.95);
        cubre = clamp(cubre, 0.0, 0.97);
        diffuseColor.rgb = mix(diffuseColor.rgb, uPelo * 0.75 + diffuseColor.rgb * 0.06, cubre);`,
      ).replace(
        "#include <lights_physical_fragment>",
        `#include <lights_physical_fragment>
        material.specularColor *= 1.0 - cubre;
        material.specularColorBlended *= 1.0 - cubre;
        material.specularF90 *= 1.0 - cubre;
        #ifdef USE_SHEEN
        material.sheenColor *= 1.0 - cubre;
        #endif`,
      );
  };
  const malla = new THREE.Mesh(geo, piel);
  malla.morphTargetInfluences = [0];
  dentro.add(malla);

  /* Ojos */
  const ojoMat = new THREE.MeshPhysicalMaterial({ map: ojoTextura(), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.02 });
  const ojos = [cab.ojoI, cab.ojoD].map((o) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(o.medio[0] * 0.985, 40, 28), ojoMat);
    m.position.fromArray(o.centro);
    m.rotation.order = "YXZ";
    dentro.add(m);
    return m;
  });

  /* Pestañas */
  const pestanaMat = new THREE.MeshStandardMaterial({ color: 0x1a120e, roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.6, depthWrite: false });
  const pestanas = [];
  // Se pegan al globo del ojo: enteras sobresalían de la cara al verla de lado.
  const pegada = (x, y, z) => {
    const o = x * cab.ojoI.centro[0] > 0 ? cab.ojoI : cab.ojoD;
    const [cx, cy, cz] = o.centro;
    const tope = o.medio[0] * 1.09;
    const d = Math.hypot(x - cx, y - cy, z - cz);
    const k = d > tope ? tope / d : 1;
    return [cx + (x - cx) * k, cy + (y - cy) * k, cz + (z - cz) * k];
  };
  for (const nombre of ["helper-l-eyelashes-2", "helper-r-eyelashes-2"]) {
    const caras = base.grupos[nombre] ?? [];
    const p = [], c = [];
    for (const cara of caras) {
      const ids = cara.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
      for (const k of ids) {
        const i = cara[k][0];
        const abierta = pegada(base.v[i * 3], base.v[i * 3 + 1], base.v[i * 3 + 2]);
        const cerrada = pegada(base.cerrado[i * 3], base.cerrado[i * 3 + 1], base.cerrado[i * 3 + 2]);
        p.push(abierta[0], abierta[1], abierta[2] + 0.004);
        c.push(cerrada[0] - abierta[0], cerrada[1] - abierta[1], cerrada[2] - abierta[2]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    g.morphAttributes.position = [new THREE.Float32BufferAttribute(c, 3)];
    g.morphTargetsRelative = true;
    const m = new THREE.Mesh(g, pestanaMat);
    m.morphTargetInfluences = [0];
    dentro.add(m);
    pestanas.push(m);
  }

  /* Cejas, pelo y barba */
  const muestrear = superficie(cab);
  const ceja = (x, y, z) => {
    const ax = Math.abs(x);
    if (z < -0.12 || ax < 0.1 || ax > 0.56) return 0;
    const s = (ax - 0.1) / 0.46;
    const centro = 0.188 + 0.032 * Math.sin(Math.min(1, s * 1.2) * Math.PI * 0.62) - 0.038 * suave(0.7, 1, s);
    const medio = 0.031 - 0.018 * s;
    return 1 - suave(medio * 0.6, medio * 1.3, Math.abs(y - centro));
  };
  const raicesCejas = muestrear(movil ? 700 : 1100, ceja, 5);
  const uCeja = { value: new THREE.Color() };
  const cejas = mechones(raicesCejas, { ...uni, uPelo: uCeja, uMix: { value: 0 }, uModo: { value: 0 } }, 0.0046, 6);
  const datosCejas = peinar(
    raicesCejas,
    (r) => ({ L: 0.045 + 0.022 * r.r2, flujo: [Math.sign(r.x), Math.abs(r.x) < 0.2 ? 0.7 : 0.05, 0], alza: 0.07, curva: 0.6, desorden: 0.09 }),
    () => ({}),
    E,
  );
  cejas.poner("A", datosCejas);
  cejas.poner("B", datosCejas);
  dentro.add(cejas.malla);

  const raicesPelo = muestrear(movil ? 8000 : 17000, (x, y, z) => zonaPelo(x, y, z).d, 11);
  const raicesBarba = muestrear(movil ? 4500 : 9500, (x, y, z, w) => {
    const b = zonaBarba(x, y, z, w);
    return Math.max(b.bigote, b.menton, b.resto);
  }, 23);
  const pelo = mechones(raicesPelo, uni, movil ? 0.016 : 0.012, 3);
  const barba = mechones(raicesBarba, uni, movil ? 0.012 : 0.0095, 4);
  dentro.add(pelo.malla, barba.malla);
  const rizado = bucles(raicesPelo, E, movil ? 420 : 620);
  dentro.add(rizado.malla);

  const cortePorId = new Map();
  const barbaPorId = new Map();
  const densPorId = new Map();
  const peinado = (id) => {
    if (!cortePorId.has(id))
      cortePorId.set(id, peinar(raicesPelo, ESTILOS[id], (r) => ({ arriba: suave(0.52, 0.8, r.y + (r.r3 - 0.5) * 0.05), frente: suave(-0.75, -0.05, r.z) }), E));
    return cortePorId.get(id);
  };
  const barbado = (id) => {
    if (!barbaPorId.has(id))
      barbaPorId.set(
        id,
        peinar(raicesBarba, (r, b) => {
          const e = BARBAS[id](r, b);
          return { flujo: [r.x * 0.5, -1, 0.25], alza: 0.5, curva: 0.5, desorden: 0.28, ...e };
        }, (r) => zonaBarba(r.x, r.y, r.z, r.lw), E),
      );
    return barbaPorId.get(id);
  };
  const densidad = (corte, b) => {
    const clave = `${corte}/${b}`;
    if (!densPorId.has(clave)) {
      const out = new Float32Array(nv);
      for (let i = 0; i < nv; i++) {
        const x = cab.pos[i * 3] - E.x, y = cab.pos[i * 3 + 1] - E.y, z = cab.pos[i * 3 + 2] - E.z;
        out[i] = Math.max(densidadPelo(corte, x, y, z), densidadBarba(b, x, y, z, cab.lab[i]));
      }
      densPorId.set(clave, out);
    }
    return densPorId.get(clave);
  };
  const ponerRanura = (ranura, corte, b) => {
    pelo.poner(ranura, peinado(corte));
    barba.poner(ranura, barbado(b));
    const d = ranura === "A" ? dA : dB;
    d.array.set(densidad(corte, b));
    d.needsUpdate = true;
  };

  const ropa = capa(E, cab.pos);
  dentro.add(ropa);

  const pelusa = recortes(uni, movil ? 130 : 260);
  dentro.add(pelusa.malla);

  const tj = tijeras();
  tj.visible = false;
  escena.add(tj);

  /* Cámara */
  const camara = new THREE.PerspectiveCamera(22, 1, 0.5, 60);
  const mira = new THREE.Vector3(0, E.y - 0.46, E.z - 0.7);
  let distancia = 10.8;
  const colocarCamara = () => {
    camara.position.set(mira.x, mira.y + 0.25, mira.z + distancia);
    camara.lookAt(mira);
  };

  const estado = { corte: "degradado", barba: "corta", color: "#2b1c12" };
  const colorMeta = new THREE.Color(estado.color);
  uni.uPelo.value.copy(colorMeta);
  let transicion = null;
  let tijeraDesde = -1;
  let giro = 0.32;
  let giroMeta = 0.32;
  let autoGiro = false;
  const puntero = { x: 0, y: 0, sx: 0, sy: 0 };
  let parpadeoEn = 1.2;
  let reloj = 0;
  let modo = "libre";
  let olaAntes = 0;

  ponerRanura("A", estado.corte, estado.barba);
  ponerRanura("B", estado.corte, estado.barba);
  uCeja.value.copy(colorMeta).multiplyScalar(0.68);

  const asentar = () => {
    if (!transicion) return;
    ponerRanura("A", estado.corte, estado.barba);
    uni.uMix.value = 0;
    transicion = null;
  };

  // Cuánto se ven los bucles: aparecen o se van junto con el cambio de peinado.
  const pesoRizos = () => {
    const ahora = estado.corte === "rizos" ? 1 : 0;
    if (modo === "ola") return ahora * acotar(uni.uOla.value);
    if (!transicion) return ahora;
    return mezcla(transicion.antes === "rizos" ? 1 : 0, ahora, uni.uMix.value);
  };

  const soltarCerca = (cuantos, filtro) => {
    let sueltos = 0;
    for (let k = 0; k < cuantos * 6 && sueltos < cuantos; k++) {
      const r = raicesPelo[(Math.random() * raicesPelo.length) | 0];
      if (filtro && !filtro(r)) continue;
      sueltos++;
      const fuera = 0.2 + Math.random() * 0.25;
      pelusa.soltar(E.x + r.x + r.nx * fuera, E.y + r.y + r.ny * fuera, E.z + r.z + r.nz * fuera, r.nx * 0.9, 0.3 + r.ny * 0.6, r.nz * 0.9, 0.6 + Math.random() * 0.9);
    }
  };

  const persona = {
    lienzo,
    estado,
    elegir(nuevo, { animar = true } = {}) {
      asentar();
      const cambiaPelo = nuevo.corte !== undefined && nuevo.corte !== estado.corte;
      const cambiaBarba = nuevo.barba !== undefined && nuevo.barba !== estado.barba;
      if (nuevo.color) {
        estado.color = nuevo.color;
        colorMeta.set(nuevo.color);
        if (!animar) uni.uPelo.value.copy(colorMeta);
      }
      if (!cambiaPelo && !cambiaBarba && modo === "libre") return;
      const corteAnterior = estado.corte;
      Object.assign(estado, { corte: nuevo.corte ?? estado.corte, barba: nuevo.barba ?? estado.barba });
      if (modo === "ola") tj.visible = false;
      modo = "libre";
      uni.uModo.value = 0;
      if (!animar) {
        ponerRanura("A", estado.corte, estado.barba);
        uni.uMix.value = 0;
        return;
      }
      ponerRanura("B", estado.corte, estado.barba);
      uni.uMix.value = 0;
      transicion = { t: 0, antes: corteAnterior };
      if (cambiaPelo) {
        tijeraDesde = reloj;
        soltarCerca(90, (r) => r.y > 0.2);
      }
    },
    // De «antes» (crecido) a «después»: una ola de corte que cruza la cabeza.
    prepararTransformacion(despues = { corte: "degradado", barba: "corta" }) {
      asentar();
      modo = "ola";
      ponerRanura("A", "antes", "antes");
      ponerRanura("B", despues.corte, despues.barba);
      Object.assign(estado, despues);
      uni.uModo.value = 1;
      uni.uOla.value = -0.12;
      olaAntes = -0.12;
    },
    transformar(p) {
      if (modo !== "ola") return;
      uni.uOla.value = -0.1 + acotar(p) * 1.2;
    },
    arrastrar(dx) {
      giroMeta += dx * 0.011;
      autoGiro = false;
    },
    vista(angulo) {
      // El camino más corto hasta el ángulo pedido.
      giroMeta = angulo + Math.PI * 2 * Math.round((giroMeta - angulo) / (Math.PI * 2));
      autoGiro = false;
    },
    girarSolo(si) {
      autoGiro = si;
    },
    apuntar(x, y) {
      puntero.x = x;
      puntero.y = y;
    },
    angulo(a) {
      giro = giroMeta = a;
    },
    tamano(ancho, alto) {
      render.setSize(ancho, alto, false);
      camara.aspect = ancho / alto;
      distancia = 10.8 * Math.max(1, 0.82 / camara.aspect);
      camara.updateProjectionMatrix();
      colocarCamara();
    },
    cuadro(dt) {
      reloj += dt;
      if (transicion) {
        transicion.t += dt / 0.95;
        const t = acotar(transicion.t);
        uni.uMix.value = t * t * (3 - 2 * t);
        if (t >= 1) asentar();
      }
      if (modo === "ola") {
        const ola = uni.uOla.value;
        if (ola > olaAntes + 0.004 && ola < 1.05) {
          const x = (0.5 - ola) * 1.8;
          soltarCerca(Math.min(14, Math.ceil((ola - olaAntes) * 260)), (r) => Math.abs(r.x - x) < 0.16);
        }
        olaAntes = ola;
        const activa = ola > -0.04 && ola < 1.04;
        tj.visible = activa;
        if (activa) {
          const x = (0.5 - ola) * 1.8;
          const s = tijeraEscala * (1 + 0.04 * Math.sin(reloj * 3));
          tj.scale.setScalar(s);
          tj.userData.abrir(0.08 + 0.42 * Math.abs(Math.cos(reloj * 9)));
          tj.position.set(x * 1.15, E.y + 0.95 - Math.abs(x) * 0.45, E.z + 0.35);
          tj.rotation.set(0.25, -0.5 - x * 0.5, -1.95 + x * 0.35, "ZYX");
        }
      } else if (tijeraDesde >= 0) {
        const k = (reloj - tijeraDesde) / 1.25;
        if (k >= 1) {
          tijeraDesde = -1;
          tj.visible = false;
        } else {
          const a = -1.4 + k * 2.8;
          tj.visible = true;
          tj.scale.setScalar(tijeraEscala * Math.min(1, k * 6, (1 - k) * 6));
          tj.userData.abrir(0.08 + 0.42 * Math.abs(Math.cos(reloj * 11)));
          tj.position.set(Math.sin(a) * 1.55, E.y + 0.95 + Math.cos(a) * 0.25, E.z - 0.7 + Math.cos(a) * 1.35);
          tj.rotation.set(0.3, a * 0.5, -1.6 - a * 0.45, "ZYX");
        }
      }
      uni.uPelo.value.lerp(colorMeta, 1 - Math.pow(0.001, dt));
      rizado.poner(pesoRizos(), uni.uPelo.value);
      uCeja.value.copy(uni.uPelo.value).multiplyScalar(0.68);
      if (autoGiro) giroMeta += dt * 0.42;
      giro += (giroMeta - giro) * (1 - Math.pow(0.002, dt));
      puntero.sx += (puntero.x - puntero.sx) * (1 - Math.pow(0.01, dt));
      puntero.sy += (puntero.y - puntero.sy) * (1 - Math.pow(0.01, dt));
      busto.rotation.y = giro + puntero.sx * 0.12 + Math.sin(reloj * 0.55) * 0.025;
      busto.rotation.x = puntero.sy * 0.05 + Math.sin(reloj * 0.8) * 0.006;
      // Los ojos miran a quien mira.
      for (const o of ojos) {
        o.rotation.y = acotar(-busto.rotation.y * 0.55 + puntero.sx * 0.18, -0.28, 0.28);
        o.rotation.x = acotar(puntero.sy * 0.14, -0.14, 0.14);
      }
      // Parpadeo
      parpadeoEn -= dt;
      let cierre = 0;
      if (parpadeoEn < 0.17) cierre = Math.sin((1 - Math.max(0, parpadeoEn) / 0.17) * Math.PI);
      if (parpadeoEn <= 0) parpadeoEn = 2.2 + Math.random() * 3.6;
      malla.morphTargetInfluences[0] = cierre;
      for (const p of pestanas) p.morphTargetInfluences[0] = cierre;
      pelusa.mover(dt);
      render.render(escena, camara);
    },
    // Una foto del peinado actual (o de otro), sin cambiar lo que se ve.
    // Si el personaje no está en pantalla no hay cambio que esperar.
    ocupado() {
      return !!transicion && lienzo.isConnected;
    },
    foto({ corte, barba: b, color: tinte, ancho = 480, alto = 560, angulo = 0.45 } = {}) {
      const tono = uni.uPelo.value.clone();
      if (tinte) uni.uPelo.value.set(tinte);
      uCeja.value.copy(uni.uPelo.value).multiplyScalar(0.68);
      const previo = { modo, ola: uni.uOla.value, mix: uni.uMix.value, modoU: uni.uModo.value, rx: busto.rotation.x, ry: busto.rotation.y, tj: tj.visible, pelusa: pelusa.malla.visible };
      const tam = render.getSize(new THREE.Vector2());
      const pr = render.getPixelRatio();
      asentar();
      uni.uModo.value = 0;
      uni.uMix.value = 0;
      ponerRanura("A", corte ?? estado.corte, b ?? estado.barba);
      tj.visible = false;
      pelusa.malla.visible = false;
      malla.morphTargetInfluences[0] = 0;
      for (const p of pestanas) p.morphTargetInfluences[0] = 0;
      rizado.poner((corte ?? estado.corte) === "rizos" ? 1 : 0, uni.uPelo.value);
      busto.rotation.set(0, angulo, 0);
      for (const o of ojos) o.rotation.set(0, -angulo * 0.55, 0);
      render.setPixelRatio(1);
      render.setSize(ancho, alto, false);
      camara.aspect = ancho / alto;
      camara.updateProjectionMatrix();
      const d = distancia;
      distancia = 10.8 * Math.max(1, 0.82 / camara.aspect);
      colocarCamara();
      render.render(escena, camara);
      const url = lienzo.toDataURL("image/webp", 0.86);
      render.setPixelRatio(pr);
      render.setSize(tam.x, tam.y, false);
      camara.aspect = tam.x / tam.y;
      camara.updateProjectionMatrix();
      distancia = d;
      colocarCamara();
      tj.visible = previo.tj;
      pelusa.malla.visible = previo.pelusa;
      busto.rotation.set(previo.rx, previo.ry, 0);
      if (previo.modo === "ola") {
        ponerRanura("A", "antes", "antes");
        ponerRanura("B", estado.corte, estado.barba);
      } else ponerRanura("A", estado.corte, estado.barba);
      uni.uModo.value = previo.modoU;
      uni.uOla.value = previo.ola;
      uni.uMix.value = previo.mix;
      uni.uPelo.value.copy(tono);
      uCeja.value.copy(tono).multiplyScalar(0.68);
      rizado.poner(pesoRizos(), tono);
      render.render(escena, camara);
      return url;
    },
  };
  // El largo de las tijeras de tres.js es de unas 3 unidades; aquí miden 1 decímetro largo.
  const caja = new THREE.Box3().setFromObject(tj);
  const tijeraEscala = 1.25 / Math.max(0.001, caja.getSize(new THREE.Vector3()).x);
  persona.tamano(600, 700);
  return persona;
}
