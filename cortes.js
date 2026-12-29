// El catálogo, los demás servicios y «¿qué corte te va?».
import { $, $$, reanimar } from "./comun.js";
import { CORTES, SERVICIOS, corte, soles, servicio } from "./datos.js";
import { pintarMiniaturas } from "./estudio.js";

const CARAS = [
  { id: "ovalada", nombre: "Ovalada", d: "M40 6C62 6 74 28 74 50C74 76 58 96 40 96C22 96 6 76 6 50C6 28 18 6 40 6Z" },
  { id: "redonda", nombre: "Redonda", d: "M40 14C64 14 78 32 78 54C78 76 62 92 40 92C18 92 2 76 2 54C2 32 16 14 40 14Z" },
  { id: "cuadrada", nombre: "Cuadrada", d: "M12 12C24 6 56 6 68 12C74 30 74 66 68 84C58 94 22 94 12 84C6 66 6 30 12 12Z" },
  { id: "alargada", nombre: "Alargada", d: "M40 1C58 1 66 22 66 50C66 80 54 99 40 99C26 99 14 80 14 50C14 22 22 1 40 1Z" },
];

const PREGUNTAS = [
  { id: "cara", titulo: "Tu cara", opciones: CARAS },
  { id: "pelo", titulo: "Tu pelo", opciones: [{ id: "liso", nombre: "Liso" }, { id: "ondulado", nombre: "Ondulado" }, { id: "rizado", nombre: "Rizado" }] },
  { id: "tiempo", titulo: "Cuánto te peinas", opciones: [{ id: "nada", nombre: "Nada" }, { id: "poco", nombre: "Un ratito" }, { id: "mucho", nombre: "Me gusta peinarme" }] },
];

const PUNTOS = {
  ovalada: { degradado: 2, pompadour: 2, crop: 2, atras: 2 },
  redonda: { degradado: 3, pompadour: 3 },
  cuadrada: { clasico: 3, crop: 2, rapado: 1 },
  alargada: { crop: 3, clasico: 2, rizos: 2, largo: 1, pompadour: -2 },
  liso: { atras: 2, clasico: 2, crop: 1 },
  ondulado: { pompadour: 2, largo: 2, degradado: 1 },
  rizado: { rizos: 6, crop: 1 },
  nada: { rapado: 4, crop: 3, degradado: 1, pompadour: -3, atras: -2 },
  poco: { degradado: 3, clasico: 2 },
  mucho: { pompadour: 3, atras: 3, largo: 1 },
};
const PORQUE = {
  ovalada: "tu forma de cara admite casi todo",
  redonda: "da altura y afina los lados",
  cuadrada: "marca bien la mandíbula",
  alargada: "no suma altura de más",
};

export function recomendar(r) {
  const puntos = Object.fromEntries(CORTES.map((c) => [c.id, 0]));
  for (const resp of Object.values(r)) for (const [id, n] of Object.entries(PUNTOS[resp] ?? {})) puntos[id] += n;
  return Object.entries(puntos).sort((a, b) => b[1] - a[1])[0][0];
}

function html() {
  const otros = SERVICIOS.filter((s) => ["barba", "combo", "nino"].includes(s.id));
  return `
  <header class="cabecera-pagina con-riel">
    <h1><span class="linea"><span>Cortes</span></span></h1>
    <p>Precio puesto, sin sorpresas.</p>
  </header>
  <section class="catalogo con-riel">
    ${CORTES.map((c, i) => {
      const s = servicio(c.id);
      return `<article data-in style="--d:${(i % 4) * 70}ms">
        <a class="catalogo-foto" href="#/probador?corte=${c.id}" aria-label="Probar ${c.nombre} en 3D"><img data-mini="${c.id}|corta" width="360" height="420" alt="Corte ${c.nombre.toLowerCase()}"><span>Probar en 3D</span></a>
        <h2>${c.nombre}</h2>
        <p>${c.linea}</p>
        <p class="precio-fila"><b>${soles(s.precio)}</b> ${s.min} min</p>
        <a class="boton chico hueco" href="#/reservar?corte=${c.id}">Reservar</a>
      </article>`;
    }).join("")}
  </section>
  <section class="otros claro con-riel">
    <h2 data-in>También</h2>
    <ul>${otros.map((s, i) => `<li data-in style="--d:${i * 60}ms"><a href="#/reservar?corte=${s.id}"><span>${s.nombre}</span><small>${s.min} min</small><i></i><span class="precio">${soles(s.precio)}</span></a></li>`).join("")}</ul>
  </section>
  <section class="quiz con-riel">
    <h2 data-in>¿Qué corte te va?</h2>
    <div class="quiz-cuerpo">
      <div class="quiz-preguntas">
        ${PREGUNTAS.map((p) => `<fieldset data-in><legend>${p.titulo}</legend><div class="chips">${p.opciones.map((o) => `<button type="button" data-preg="${p.id}" data-resp="${o.id}" aria-pressed="false">${o.d ? `<svg viewBox="0 0 80 100" aria-hidden="true"><path d="${o.d}"/></svg>` : ""}<span>${o.nombre}</span></button>`).join("")}</div></fieldset>`).join("")}
      </div>
      <div class="quiz-resultado" aria-live="polite">
        <p class="quiz-vacio">Responde las tres y te digo cuál.</p>
      </div>
    </div>
  </section>`;
}

function iniciar() {
  pintarMiniaturas($("#vista"));
  const respuestas = {};
  const salida = $(".quiz-resultado");
  $$("[data-preg]").forEach((b) =>
    b.addEventListener("click", () => {
      respuestas[b.dataset.preg] = b.dataset.resp;
      $$(`[data-preg="${b.dataset.preg}"]`).forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      const faltan = PREGUNTAS.length - Object.keys(respuestas).length;
      if (faltan) {
        salida.innerHTML = `<p class="quiz-vacio">Te ${faltan === 1 ? "falta 1" : `faltan ${faltan}`}.</p>`;
        return;
      }
      const id = recomendar(respuestas);
      const c = corte(id);
      const s = servicio(id);
      salida.innerHTML = `
        <img data-mini="${id}|corta" width="360" height="420" alt="${c.nombre}">
        <h3>${c.nombre}</h3>
        <p>Porque ${PORQUE[respuestas.cara]}${respuestas.tiempo === "nada" ? " y casi no se peina" : ""}.</p>
        <p class="precio-fila"><b>${soles(s.precio)}</b> ${s.min} min</p>
        <div class="botones"><a class="boton" href="#/probador?corte=${id}">Verlo en 3D</a><a class="boton hueco" href="#/reservar?corte=${id}">Reservar</a></div>`;
      pintarMiniaturas(salida);
      reanimar(salida);
    }),
  );
}

export default { palabra: "Cortes", titulo: "Cortes · La Raya", html, iniciar };
