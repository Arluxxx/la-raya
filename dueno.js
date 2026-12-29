// La vista del dueño: su día, con lo que pidió cada cliente.
import { $, $$, quieto, suave, esc, foto, reanimar } from "./comun.js";
import { AGENDA_EJEMPLO, SEMANA_EJEMPLO, BARBEROS, SERVICIOS, barbero, servicio, corte, barbaDe, soles, hora12, fechaCorta, dias, total, ahora, estado, guardar } from "./datos.js";
import { pintarMiniaturas } from "./estudio.js";
import { cabeza } from "./cabeza.js";

export function citas() {
  const e = estado();
  const hoy = ahora().fecha;
  const ejemplo = AGENDA_EJEMPLO.map((c) => ({ ...c, fecha: hoy }));
  const sinCita = e.sinCita.map((c) => ({ ...c, sinCita: true }));
  const mias = e.reservas.map((r) => ({ ...r, estado: "por confirmar", nueva: true }));
  return [...ejemplo, ...sinCita, ...mias]
    .map((c) => ({ ...c, estado: e.atendidas.includes(c.id) ? "atendida" : e.confirmadas.includes(c.id) ? "confirmada" : c.estado }))
    .filter((c) => c.fecha >= hoy)
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
}

const precioDe = (c) => total(c.servicio, c.extras ?? []).precio;

function fila(c, i, recien) {
  const hoy = ahora().fecha;
  const e = c.estilo;
  const pide = e ? [corte(e.corte)?.nombre, e.barba && e.barba !== "ninguna" ? `barba ${barbaDe(e.barba)?.nombre.toLowerCase()}` : ""].filter(Boolean).join(", ") : "";
  const accion =
    c.estado === "atendida"
      ? '<span class="cita-ok">Atendido</span>'
      : c.estado === "confirmada"
        ? `<button type="button" class="boton chico" data-atender="${c.id}">Atendido</button>`
        : `<button type="button" class="boton chico hueco" data-confirmar="${c.id}">Confirmar</button>`;
  return `<li class="cita ${c.id === recien ? "recien" : ""} ${c.estado === "atendida" ? "hecha" : ""}" style="--n:${recien ? 0 : i}">
    <span class="cita-hora">${hora12(c.hora)}${c.fecha !== hoy ? `<small>${fechaCorta(c.fecha)}</small>` : ""}</span>
    ${e ? `<img class="cita-look" data-mini="${e.corte}|${e.barba ?? "corta"}|${e.color ?? "oscuro"}" width="96" height="112" alt="Cómo quiere quedar">` : `<span class="cita-look vacio-look" aria-hidden="true">${esc([...c.nombre.trim()][0] ?? "")}</span>`}
    <span class="cita-quien"><b>${esc(c.nombre)}</b> ${c.nueva ? "<em>Nueva</em>" : c.sinCita ? "<em>Sin cita</em>" : ""}<small>${servicio(c.servicio).nombre} con ${barbero(c.barbero).nombre} · ${soles(precioDe(c))}</small>${pide ? `<small>Quiere: ${pide}</small>` : ""}</span>
    ${accion}
  </li>`;
}

function htmlTablero(recien) {
  const todas = citas();
  const hoy = ahora().fecha;
  const deHoy = todas.filter((c) => c.fecha === hoy);
  const luego = todas.filter((c) => c.fecha !== hoy);
  const caja = deHoy.filter((c) => c.estado === "atendida").reduce((s, c) => s + precioDe(c), 0);
  return `
  <div class="cifras">
    <div class="cifra"><b data-contar="${deHoy.length}">${deHoy.length}</b><span>citas hoy</span></div>
    <div class="cifra"><b data-contar="${todas.filter((c) => c.estado === "por confirmar").length}">0</b><span>por confirmar</span></div>
    <div class="cifra"><b data-contar="${caja}" data-antes="S/ ">0</b><span>cobrado hoy</span></div>
    <ul class="semana" aria-label="Citas de los próximos siete días">
      ${dias(7)
        .map((d, i) => {
          const n = todas.filter((c) => c.fecha === d.fecha).length + SEMANA_EJEMPLO[i];
          return `<li><span class="bloques">${Array.from({ length: Math.min(n, 7) }, (_, j) => `<i style="--n:${j}"></i>`).join("")}</span><span>${d.texto === "Mañana" ? "Mañ" : d.texto.split(" ")[0]}<br><b>${n}</b></span></li>`;
        })
        .join("")}
    </ul>
    <form class="sin-cita" novalidate>
      <h3>Llegó sin cita</h3>
      <label class="campo">Nombre<input name="nombre" autocomplete="off" maxlength="30"></label>
      <div class="par">
        <label class="campo">Servicio<select name="servicio">${SERVICIOS.map((s) => `<option value="${s.id}">${s.nombre}</option>`).join("")}</select></label>
        <label class="campo">Barbero<select name="barbero">${BARBEROS.map((b) => `<option value="${b.id}">${b.nombre}</option>`).join("")}</select></label>
      </div>
      <button type="submit" class="boton chico hueco">Anotar</button>
      <p class="error" role="alert"></p>
    </form>
  </div>
  <div class="agenda" data-ui>
    <h3>Hoy</h3>
    <ul>${deHoy.length ? deHoy.map((c, i) => fila(c, i, recien)).join("") : '<li class="vacio">Sin citas hoy.</li>'}</ul>
    ${luego.length ? `<h3>Más adelante</h3><ul>${luego.map((c, i) => fila(c, i, recien)).join("")}</ul>` : ""}
  </div>`;
}

function contar(raiz) {
  for (const el of $$("[data-contar]", raiz)) {
    const hasta = Number(el.dataset.contar);
    const antes = el.dataset.antes ?? "";
    if (quieto) {
      el.textContent = antes + hasta;
      continue;
    }
    const t0 = performance.now();
    const paso = (t) => {
      const k = suave((t - t0) / 900);
      el.textContent = antes + Math.round(hasta * k);
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
}

function html() {
  return `
  <header class="cabecera-pagina"><h1><span class="linea"><span>El dueño</span></span></h1></header>
  <section class="historia">
    <div class="retrato-cap" data-in="zoom" style="--piel:#c98a63;--pelo:#8d949b">${cabeza({ pelo: "pompadour", barba: true })}</div>
    <div class="historia-texto">
      <p data-in><strong>Ernesto Salas</strong> abrió La Raya en 2016 con una silla y un peine de carey.</p>
      <p data-in style="--d:90ms">Hoy son cuatro. La primera raya de cada aprendiz todavía la marca él.</p>
    </div>
  </section>
  <figure class="grabado" data-in="cortina">${foto("grabado")}</figure>
  <section class="su-dia claro">
    <h2 data-in>Así ve su día</h2>
    <p data-in style="--d:80ms">Haz una reserva y mírala llegar, con el corte que pediste.</p>
    <div class="tablero" data-in>${htmlTablero()}</div>
  </section>`;
}

function iniciar() {
  const tablero = $(".tablero");
  const repintar = (recien) => {
    tablero.innerHTML = htmlTablero(recien);
    contar(tablero);
    pintarMiniaturas(tablero);
  };
  tablero.addEventListener("visto", () => contar(tablero));
  pintarMiniaturas(tablero);
  tablero.addEventListener("click", (e) => {
    const confirmar = e.target.closest("[data-confirmar]");
    const atender = e.target.closest("[data-atender]");
    if (confirmar) {
      guardar({ confirmadas: [...estado().confirmadas, confirmar.dataset.confirmar] });
      repintar(confirmar.dataset.confirmar);
    } else if (atender) {
      guardar({ atendidas: [...estado().atendidas, atender.dataset.atender] });
      repintar(atender.dataset.atender);
      reanimar($(".cifras .cifra:nth-child(3)"));
    }
  });
  tablero.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const nombre = f.nombre.value.trim();
    if (nombre.length < 2) return ($(".error", f).textContent = "Escribe el nombre.");
    const { fecha, minutos } = ahora();
    const m = Math.min(19 * 60 + 30, Math.max(10 * 60, Math.round(minutos / 30) * 30));
    const hora = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    const c = { id: `s${Date.now()}`, fecha, hora, nombre, servicio: f.servicio.value, barbero: f.barbero.value, estado: "confirmada" };
    guardar({ sinCita: [...estado().sinCita, c] });
    repintar(c.id);
  });
}

export default { palabra: "El dueño", titulo: "El dueño · La Raya", html, iniciar };
