// Registro, sellos, citas y los cortes guardados.
import { $, $$, ICONO, esc } from "./comun.js";
import { servicio, barbero, corte, barbaDe, hora12, fechaCorta, ahora, estado, guardar, total, soles } from "./datos.js";
import { pintarMiniaturas } from "./estudio.js";

const repintar = () => dispatchEvent(new CustomEvent("repintar"));

function html() {
  const u = estado().usuario;
  const mias = estado()
    .reservas.filter((r) => r.fecha >= ahora().fecha)
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const sellos = u ? Math.min(10, 2 + estado().reservas.length) : 2;
  const estilos = estado().estilos;
  const tarjeta = `
  <div class="tarjeta claro" data-in="der">
    <h2>El décimo corte va por la casa</h2>
    <ul class="sellos" aria-label="${sellos} de 10 sellos">
      ${Array.from({ length: 10 }, (_, i) => `<li class="${u && i < sellos ? "puesto" : ""}" style="--n:${i}">${u && i < sellos ? ICONO.tijera : i === 9 ? "Gratis" : ""}</li>`).join("")}
    </ul>
    <p>${u ? `Te faltan ${10 - sellos}. Cada reserva suma un sello.` : "Al crear tu cuenta te regalamos 2 sellos."}</p>
  </div>`;
  const guardados = `
  <section class="guardados">
    <h2 data-in>Tus cortes guardados</h2>
    ${
      estilos.length
        ? `<div class="guardados-fila">${estilos.map((e) => `<article data-in><img data-mini="${e.corte}|${e.barba}|${e.color}" width="240" height="280" alt="${corte(e.corte)?.nombre}"><p><b>${corte(e.corte)?.nombre}</b><br>${e.barba === "ninguna" ? "Sin barba" : `Barba ${barbaDe(e.barba)?.nombre.toLowerCase()}`}</p><div class="botones"><button type="button" class="boton chico" data-usar="${e.id}">Reservar</button><button type="button" class="enlace" data-quitar="${e.id}">Quitar</button></div></article>`).join("")}</div>`
        : `<p data-in>Aún no guardas ninguno. <a href="#/probador">Arma el tuyo en el probador</a>.</p>`
    }
  </section>`;
  if (!u)
    return `
    <header class="cabecera-pagina"><h1><span class="linea"><span>Tu cuenta</span></span></h1></header>
    <section class="cuenta">
      <form class="formulario" novalidate>
        <div class="campos">
          <label class="campo">Nombre<input name="nombre" autocomplete="off" maxlength="40"></label>
          <label class="campo">Celular<input name="celular" inputmode="numeric" autocomplete="off" maxlength="11" placeholder="999 999 999"></label>
          <label class="campo">Cumpleaños (opcional)<input name="cumple" type="date"></label>
        </div>
        <label class="casilla"><input type="checkbox" name="acepto"> Entiendo que es una maqueta y mis datos se quedan en este navegador.</label>
        <p class="error" role="alert"></p>
        <button type="submit" class="boton grande">Crear mi cuenta</button>
      </form>
      ${tarjeta}
    </section>
    ${guardados}`;
  return `
  <header class="cabecera-pagina"><h1><span class="linea"><span>Hola, ${esc(u.nombre.split(" ")[0])}</span></span></h1></header>
  <section class="cuenta">
    <div class="formulario">
      <h2 data-in>Tus citas</h2>
      <div class="mis-citas">
        ${
          mias.length
            ? mias
                .map(
                  (r) => `<div class="mi-cita"><p><b>${fechaCorta(r.fecha)}, ${hora12(r.hora)}</b><br>${servicio(r.servicio).nombre} con ${barbero(r.barbero).nombre} · ${soles(total(r.servicio, r.extras ?? []).precio)}</p><div class="botones"><a class="boton chico hueco" href="#/reservar?cambiar=${r.id}">Cambiar hora</a><button type="button" class="enlace" data-cancelar="${r.id}">Cancelar</button></div></div>`,
                )
                .join("")
            : "<p>Aún no tienes citas.</p>"
        }
      </div>
      <div class="botones"><a class="boton" href="#/reservar">Reservar otra</a><button type="button" class="enlace" data-salir>Cerrar sesión</button></div>
    </div>
    ${tarjeta}
  </section>
  ${guardados}`;
}

function iniciar() {
  pintarMiniaturas($("#vista"));
  const form = $("form.formulario");
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = form.nombre.value.trim().slice(0, 40);
    const celular = form.celular.value.replace(/\D/g, "");
    const error = $(".error", form);
    if (nombre.length < 2) return (error.textContent = "Escribe tu nombre.");
    if (!/^9\d{8}$/.test(celular)) return (error.textContent = "El celular tiene 9 números y empieza en 9.");
    if (!form.acepto.checked) return (error.textContent = "Marca la casilla para seguir.");
    guardar({ usuario: { nombre, celular, cumple: form.cumple.value } });
    repintar();
  });
  $$("[data-cancelar]").forEach((b) =>
    b.addEventListener("click", () => {
      if (b.dataset.seguro) {
        guardar({ reservas: estado().reservas.filter((r) => r.id !== b.dataset.cancelar) });
        repintar();
      } else {
        b.dataset.seguro = "1";
        b.textContent = "Sí, cancelar";
      }
    }),
  );
  $$("[data-quitar]").forEach((b) =>
    b.addEventListener("click", () => {
      guardar({ estilos: estado().estilos.filter((e) => e.id !== b.dataset.quitar) });
      repintar();
    }),
  );
  $$("[data-usar]").forEach((b) =>
    b.addEventListener("click", () => {
      const e = estado().estilos.find((x) => x.id === b.dataset.usar);
      if (!e) return;
      guardar({ miEstilo: { corte: e.corte, barba: e.barba, color: e.color } });
      location.hash = `#/reservar?corte=${e.corte}&estilo=1`;
    }),
  );
  $("[data-salir]")?.addEventListener("click", () => {
    guardar({ usuario: null });
    repintar();
  });
}

export default { palabra: "Tu cuenta", titulo: "Mi cuenta · La Raya", html, iniciar };
