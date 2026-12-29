// El equipo, como diapositivas.
import { $, $$, ICONO, alSalir, esc } from "./comun.js";
import { BARBEROS, proximoLibre } from "./datos.js";
import { retrato } from "./retratos.js";

const TONOS = { marco: "a", diego: "b", kevin: "c", lucia: "d" };

function html() {
  return `
  <h1 class="solo-lectores">El equipo de La Raya</h1>
  <section class="pase" aria-roledescription="carrusel" aria-label="Nuestro equipo">
    <div class="pista">
      ${BARBEROS.map((b, i) => {
        const t = proximoLibre(b.id);
        return `<article class="lamina tono-${TONOS[b.id]} ${i === 0 ? "activa" : ""}" aria-label="${esc(b.nombre)}">
          <div class="lamina-texto">
            <h2>${b.nombre}</h2>
            <p class="hace">${b.hace}</p>
            <p class="libre">${t ? `Libre ${t.texto}` : "Agenda llena esta semana"}</p>
            <a class="boton" href="#/reservar?barbero=${b.id}">Reservar con ${b.nombre}</a>
          </div>
          <div class="retrato">${retrato(b.id)}</div>
        </article>`;
      }).join("")}
    </div>
    <div class="pase-controles">
      <button type="button" class="boton cuadrado hueco" data-ant aria-label="Anterior">${ICONO.izquierda}</button>
      <div class="nombres">${BARBEROS.map((b, i) => `<button type="button" data-ir="${i}" aria-current="${i === 0}">${b.nombre}</button>`).join("")}</div>
      <button type="button" class="boton cuadrado hueco" data-sig aria-label="Siguiente">${ICONO.derecha}</button>
    </div>
  </section>`;
}

function iniciar() {
  const pase = $(".pase");
  const pista = $(".pista", pase);
  const laminas = $$(".lamina", pase);
  let n = 0;
  const ir = (i) => {
    n = (i + laminas.length) % laminas.length;
    pista.style.transform = `translateX(${-n * 100}%)`;
    laminas.forEach((l, j) => {
      l.classList.toggle("activa", j === n);
      l.inert = j !== n;
    });
    $$("[data-ir]", pase).forEach((b, j) => b.setAttribute("aria-current", String(j === n)));
  };
  ir(0);
  $("[data-ant]").addEventListener("click", () => ir(n - 1));
  $("[data-sig]").addEventListener("click", () => ir(n + 1));
  $$("[data-ir]").forEach((b) => b.addEventListener("click", () => ir(Number(b.dataset.ir))));
  let desde = null;
  pase.addEventListener("pointerdown", (e) => (desde = e.clientX));
  pase.addEventListener("pointerup", (e) => {
    if (desde === null) return;
    const d = e.clientX - desde;
    desde = null;
    if (Math.abs(d) > 50) ir(n + (d < 0 ? 1 : -1));
  });
  const teclas = (e) => {
    if (e.target instanceof Element && e.target.closest("input, #asistente")) return;
    if (e.key === "ArrowRight") ir(n + 1);
    if (e.key === "ArrowLeft") ir(n - 1);
  };
  addEventListener("keydown", teclas);
  alSalir(() => removeEventListener("keydown", teclas));
}

export default { palabra: "Equipo", titulo: "Equipo · La Raya", html, iniciar, sinPie: true };
