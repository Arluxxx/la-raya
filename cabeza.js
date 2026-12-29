// Una cabeza de perfil dibujada con las tintas de la web. El pelo es UN trazo que cambia de forma: todos los cortes
// tienen la misma cantidad de curvas, así que se puede pasar de uno a otro moviendo sus puntos.

export const PELO = {
  degradado: "M312 132C320 96 300 64 262 60C230 52 180 58 152 82C122 104 112 132 112 150C112 162 114 170 118 176C132 172 150 164 170 160C196 154 214 152 238 150C258 148 274 140 286 136C296 132 304 131 312 132Z",
  clasico: "M314 134C330 92 300 56 248 54C200 48 140 66 112 110C84 152 92 210 110 250C120 276 128 292 146 300C156 286 166 268 178 240C190 214 200 204 222 200C232 196 236 178 250 166C266 150 296 136 314 134Z",
  pompadour: "M316 136C356 92 330 22 262 30C196 28 140 58 114 108C88 150 94 206 110 246C120 272 130 288 146 296C158 280 166 262 176 238C190 210 200 202 222 198C232 194 236 174 248 162C266 144 296 134 316 136Z",
  rizos: "M318 140C340 100 322 52 270 50C236 30 176 40 144 66C100 88 84 140 88 190C90 240 110 280 140 296C154 280 168 262 180 240C192 214 204 204 224 200C236 196 240 176 254 164C272 150 300 140 318 140Z",
  rapado: "M310 136C316 108 290 82 248 76C200 68 150 80 122 112C98 140 96 176 100 210C104 250 116 280 144 296C154 280 166 262 178 240C190 214 200 204 222 200C232 196 236 178 250 166C268 150 292 138 310 136Z",
  melena: "M326 176C362 96 316 30 244 40C170 26 104 60 86 124C66 184 72 260 96 330C106 356 128 372 152 364C156 330 166 296 180 262C190 230 200 216 224 208C240 200 246 186 262 174C286 160 308 178 326 176Z",
  bob: "M318 150C340 90 300 44 240 46C170 44 110 78 96 150C82 220 84 300 96 340C112 360 150 356 170 340C166 300 172 268 182 244C192 218 204 206 224 200C240 192 240 170 262 156C282 146 300 148 318 150Z",
};

const PEINE = {
  clasico: ["M118 160C158 116 230 100 304 122", "M112 194C146 152 204 132 272 140", "M108 226C132 198 164 180 204 170", "M126 128C160 102 196 92 236 90"],
  pompadour: ["M140 104C196 56 282 40 332 96", "M128 136C186 90 262 80 318 122", "M116 176C156 142 218 128 266 138", "M110 214C130 192 160 176 204 168"],
  degradado: ["M168 88C200 76 244 74 284 86", "M150 110C190 98 244 94 292 104", "M138 134C180 124 232 120 282 126"],
  melena: ["M150 80C104 150 126 250 100 330", "M200 54C142 120 170 240 140 350", "M254 54C200 100 226 160 186 236", "M300 80C272 110 282 150 262 172"],
  bob: ["M214 54C140 110 128 230 132 336", "M256 62C190 128 172 214 172 300", "M300 92C262 124 236 160 224 198"],
};

const BARBA = "M224 258C236 300 262 330 300 330C312 326 318 312 322 312C322 316 320 328 318 344C312 368 290 376 262 374C232 370 214 346 208 316C206 296 210 272 224 258Z";

// El degradado: puntos que se van apagando hacia abajo, como en la piel de verdad.
function azar(semilla) {
  let s = semilla;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
function dentro(x, y, pts) {
  let v = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) v = !v;
  }
  return v;
}
function puntos(region, cantidad, caida, semilla, radio) {
  const r = azar(semilla);
  const xs = region.map((p) => p[0]);
  const ys = region.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let salida = "";
  for (let n = 0, i = 0; n < cantidad && i < cantidad * 6; i++) {
    const x = x0 + r() * (x1 - x0);
    const y = y0 + r() * (y1 - y0);
    const peso = caida ? 1 - (y - y0) / (y1 - y0) : 1;
    if (!dentro(x, y, region) || r() > peso * peso + 0.04) continue;
    salida += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(radio * (0.6 + peso * 0.6)).toFixed(2)}"/>`;
    n++;
  }
  return salida;
}
const LADO = [[112, 168], [170, 156], [240, 146], [232, 196], [222, 202], [198, 208], [180, 244], [162, 276], [146, 300], [122, 284], [104, 240], [100, 190]];
const CRANEO = [[310, 130], [262, 70], [180, 70], [116, 120], [98, 190], [112, 270], [148, 298], [182, 236], [224, 198], [252, 164]];
const DEGRADADO = puntos(LADO, 620, true, 11, 1.9);
const RAPADO = puntos(CRANEO, 420, false, 29, 1.7);
const RIZOS = [[142, 82, 24], [172, 60, 25], [208, 48, 26], [246, 46, 25], [281, 56, 23], [306, 80, 21], [320, 110, 16], [112, 106, 23], [97, 142, 21], [93, 182, 19], [101, 220, 17], [118, 254, 15]];

let serie = 0;
export function cabeza({ pelo = "clasico", barba = false, clase = "", titulo = "" } = {}) {
  const id = `pelo-${++serie}`;
  const activo = (estilo) => (estilo === pelo ? " on" : "");
  const textura = Object.entries(PEINE)
    .map(([estilo, lineas]) => `<g class="est${activo(estilo)}" data-est="${estilo}">${lineas.map((d) => `<path d="${d}"/>`).join("")}</g>`)
    .join("");
  return `<svg class="cabeza ${clase}" viewBox="40 0 340 480" ${titulo ? `role="img" aria-label="${titulo}"` : 'aria-hidden="true"'}>
    <clipPath id="${id}"><path class="pelo-clip" d="${PELO[pelo]}"/></clipPath>
    <path class="polo" d="M62 480C82 416 136 398 168 396C196 430 236 430 262 392C306 402 352 434 364 480Z"/>
    <path class="piel" d="M152 440C154 408 158 384 140 350C110 320 90 262 96 200C102 110 160 70 220 74C280 78 318 120 322 170C323 186 318 192 322 200C330 216 350 240 352 250C354 259 340 262 330 264C328 272 334 278 332 286C330 290 324 291 324 294C330 300 330 308 322 312C318 318 322 330 318 344C312 362 292 370 262 368C246 367 236 374 234 392C232 410 236 424 246 436C226 458 180 462 152 440Z"/>
    <g class="trazo"><path d="M288 188C298 182 312 182 321 189"/><path d="M297 204C303 201 308 201 313 204"/><path class="oreja" d="M194 220C214 206 230 222 225 245C221 265 212 279 200 279C192 279 189 271 193 262"/><path d="M204 234C214 233 215 250 204 259"/></g>
    <g class="barba${barba ? " on" : ""}"><path d="${BARBA}"/><path d="M312 268C326 265 340 276 335 286C328 282 321 284 312 279Z"/></g>
    <g class="puntos est${activo("degradado")}" data-est="degradado">${DEGRADADO}</g>
    <g class="rizos est${activo("rizos")}" data-est="rizos">${RIZOS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>
    <path class="pelo${pelo === "rapado" ? " corto" : ""}" d="${PELO[pelo]}"/>
    <g class="puntos est${activo("rapado")}" data-est="rapado">${RAPADO}</g>
    <g class="peine" clip-path="url(#${id})">${textura}<g class="est${activo("clasico")}" data-est="clasico"><path class="raya" d="M140 96C196 80 250 86 308 118"/></g></g>
    <g class="ricitos est${activo("rizos")}" data-est="rizos">${RIZOS.map(([x, y, r]) => `<path d="M${x - r / 2} ${y}a${r / 2} ${r / 2} 0 1 1 ${r / 2} ${r / 2}"/>`).join("")}</g>
  </svg>`;
}

const NUMERO = /-?\d+(?:\.\d+)?/g;

/** Cambia el corte de una cabeza ya dibujada, moviendo el trazo. */
export function ponerPelo(svg, pelo, barba = false) {
  if (!svg) return;
  const trazo = svg.querySelector(".pelo");
  const recorte = svg.querySelector(".pelo-clip");
  const desde = trazo.getAttribute("d").match(NUMERO).map(Number);
  const hasta = PELO[pelo].match(NUMERO).map(Number);
  svg.querySelectorAll("[data-est]").forEach((g) => g.classList.toggle("on", g.dataset.est === pelo));
  svg.querySelector(".barba").classList.toggle("on", barba);
  trazo.classList.toggle("corto", pelo === "rapado");
  cancelAnimationFrame(svg.dataset.anim);
  const inicio = performance.now();
  const paso = (t) => {
    const k = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : Math.min(1, (t - inicio) / 620);
    const e = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
    let i = 0;
    const d = PELO[pelo].replace(NUMERO, () => (desde[i] + (hasta[i] - desde[i++]) * e).toFixed(1));
    trazo.setAttribute("d", d);
    recorte.setAttribute("d", d);
    if (k < 1) svg.dataset.anim = requestAnimationFrame(paso);
  };
  svg.dataset.anim = requestAnimationFrame(paso);
}
