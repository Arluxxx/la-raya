// Reservar en cuatro pasos, con el corte elegido en el probador, añadidos y ticket.
import { $, $$, quieto, esperar, esc, alSalir } from "./comun.js";
import { SERVICIOS, EXTRAS, BARBEROS, servicio, barbero, corte, barbaDe, color, soles, hora12, fechaCorta, dias, horarios, proximoLibre, primerTurno, total, estado, guardar } from "./datos.js";
import { pintarMiniaturas } from "./estudio.js";
import { retrato } from "./retratos.js";
import { efectos } from "./efectos.js";

const PASOS = ["Corte", "Barbero", "Hora", "Tus datos"];

const describir = (e) => (e ? [corte(e.corte)?.nombre, e.barba === "ninguna" ? "sin barba" : `barba ${barbaDe(e.barba)?.nombre.toLowerCase()}`, color(e.color)?.nombre.toLowerCase()].filter(Boolean).join(" · ") : "");

function html(q) {
  const u = estado().usuario;
  const cambiando = q.cambiar && estado().reservas.find((r) => r.id === q.cambiar);
  return `
  <section class="reserva">
    <h1><span class="linea"><span>${cambiando ? "Cambiar hora" : "Reservar"}</span></span></h1>
    <div class="look" hidden></div>
    <div class="pasos">${PASOS.map((p, i) => `<button type="button" data-paso="${i}">${p}</button>`).join("")}</div>
    <div class="avance" aria-hidden="true"><i></i></div>
    <div class="deck">
      <div class="pista-r">
        <section class="lamina-r">
          <h2>¿Qué te haces?</h2>
          <div class="opciones">${SERVICIOS.map((s) => `<button type="button" class="opcion" data-servicio="${s.id}" aria-pressed="false"><span><b>${s.nombre}</b>${s.min} min</span><span class="monto">${soles(s.precio)}</span></button>`).join("")}</div>
        </section>
        <section class="lamina-r">
          <h2>¿Con quién?</h2>
          <div class="opciones">
            <button type="button" class="opcion" data-barbero="cualquiera" aria-pressed="false"><span><b>El primero libre</b>Para no esperar</span></button>
            ${BARBEROS.map((b) => `<button type="button" class="opcion barbero" data-barbero="${b.id}" aria-pressed="false">${retrato(b.id)}<span><b>${b.nombre}</b>${proximoLibre(b.id)?.texto ?? "Sin turnos"}</span></button>`).join("")}
          </div>
        </section>
        <section class="lamina-r">
          <h2>¿Cuándo?</h2>
          <div class="dias">${dias(7).map((d) => `<button type="button" data-fecha="${d.fecha}" aria-pressed="false">${d.texto}</button>`).join("")}</div>
          <div class="horas"></div>
        </section>
        <section class="lamina-r">
          <h2>¿A nombre de quién?</h2>
          <div class="datos-r">
            <form class="campos" novalidate>
              <label class="campo">Nombre<input name="nombre" autocomplete="off" maxlength="40" value="${esc(u?.nombre ?? "")}"></label>
              <label class="campo">Celular<input name="celular" inputmode="numeric" autocomplete="off" maxlength="11" placeholder="999 999 999" value="${esc(u?.celular ?? "")}"></label>
              <fieldset class="extras"><legend>Añade si quieres</legend>${EXTRAS.map((x) => `<label class="extra"><input type="checkbox" name="extra" value="${x.id}"><span>${x.nombre}</span><b>+${soles(x.precio)}</b></label>`).join("")}</fieldset>
              ${u ? "" : '<label class="casilla"><input type="checkbox" name="cuenta"> Crear mi cuenta con estos datos</label>'}
              <p class="error" role="alert"></p>
              <button type="submit" class="boton grande confirmar">${cambiando ? "Guardar el cambio" : "Confirmar reserva"}</button>
              <p><small>Maqueta: tus datos se quedan en este navegador. No se envían a nadie.</small></p>
            </form>
            <div class="resumen" aria-live="polite"></div>
          </div>
        </section>
      </div>
    </div>
    <div class="pie-reserva"><button type="button" class="boton hueco chico" data-atras>Atrás</button><p class="vivo" aria-live="polite"></p></div>
  </section>`;
}

function iniciar(q) {
  const cambiando = q.cambiar ? estado().reservas.find((r) => r.id === q.cambiar) : null;
  const estilo = q.estilo ? estado().miEstilo : (cambiando?.estilo ?? null);
  const sel = {
    servicio: servicio(cambiando?.servicio ?? q.corte)?.id ?? null,
    barbero: barbero(cambiando?.barbero ?? q.barbero)?.id ?? null,
    fecha: null,
    hora: null,
    extras: new Set(cambiando?.extras ?? (estilo && estilo.barba !== "ninguna" ? ["barba"] : [])),
  };
  sel.fecha = (sel.barbero && proximoLibre(sel.barbero)?.fecha) || dias().find((d) => horarios(d.fecha, "marco").some((t) => t.libre))?.fecha || dias()[0].fecha;

  const deck = $(".deck");
  const pista = $(".pista-r");
  const laminas = $$(".lamina-r");
  let paso = 0;
  const alto = new ResizeObserver(() => (deck.style.height = `${laminas[paso].offsetHeight}px`));
  laminas.forEach((l) => alto.observe(l));
  alSalir(() => alto.disconnect());

  if (estilo && corte(estilo.corte)) {
    const look = $(".look");
    look.hidden = false;
    look.innerHTML = `<img data-mini="${estilo.corte}|${estilo.barba}|${estilo.color}" width="150" height="175" alt="El corte que elegiste"><div><p><b>Tu corte del probador</b></p><p>${describir(estilo)}</p><p><a href="#/probador">Cambiarlo</a></p></div>`;
    pintarMiniaturas(look);
  }
  $$('input[name="extra"]').forEach((c) => (c.checked = sel.extras.has(c.value)));

  const marcar = (atributo, valor) => $$(`[data-${atributo}]`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[atributo] === valor)));
  const resumen = () => {
    const s = sel.servicio && servicio(sel.servicio);
    const b = sel.barbero && barbero(sel.barbero);
    const cuando = sel.hora && `${fechaCorta(sel.fecha)}, ${hora12(sel.hora)}`;
    const t = s && total(sel.servicio, [...sel.extras]);
    $(".vivo").textContent = [s?.nombre, b && `con ${b.nombre}`, cuando].filter(Boolean).join(" · ");
    // El total va también en el botón: en el celular se ve antes de confirmar.
    $(".confirmar").textContent = `${cambiando ? "Guardar el cambio" : "Confirmar"}${t ? ` · ${soles(t.precio)}` : ""}`;
    $(".resumen").innerHTML =
      s && b && cuando
        ? `<p class="resumen-hora">${cuando}</p><p>${s.nombre} con ${b.nombre}</p>${estilo ? `<p class="resumen-look">${describir(estilo)}</p>` : ""}
           <ul><li><span>${s.nombre}</span><span>${soles(s.precio)}</span></li>${t.añadidos.map((x) => `<li><span>${x.nombre}</span><span>${soles(x.precio)}</span></li>`).join("")}</ul>
           <p class="resumen-total"><span>Total · ${t.min} min</span><b>${soles(t.precio)}</b></p><p><small>Pagas en el local.</small></p>`
        : "<p>Falta elegir corte, barbero y hora.</p>";
  };
  const pintarHoras = () => {
    marcar("fecha", sel.fecha);
    // Las horas de hoy que ya pasaron no se enseñan.
    const lista = horarios(sel.fecha, sel.barbero ?? "marco", cambiando?.id).filter((t) => !t.pasado);
    $(".horas").innerHTML = lista.some((t) => t.libre)
      ? lista.map((t, i) => `<button type="button" data-hora="${t.hora}" style="--n:${i}" aria-pressed="${t.hora === sel.hora}" ${t.libre ? "" : `disabled aria-label="${hora12(t.hora)}, ocupado"`}>${hora12(t.hora)}</button>`).join("")
      : "<p>Ese día ya no quedan turnos. Prueba otro.</p>";
  };
  const puede = (n) => n === 0 || (n === 1 && sel.servicio) || (n === 2 && sel.servicio && sel.barbero) || (n === 3 && sel.servicio && sel.barbero && sel.hora);
  const ir = (n, foco = true) => {
    paso = n;
    if (n === 2) pintarHoras();
    pista.style.transform = `translateX(${-n * 100}%)`;
    laminas.forEach((l, i) => {
      l.classList.toggle("activa", i === n);
      l.inert = i !== n;
    });
    $$("[data-paso]").forEach((b, i) => {
      b.setAttribute("aria-current", i === n ? "step" : "false");
      b.disabled = !puede(i);
    });
    $(".avance i").style.transform = `scaleX(${(n + 1) / 4})`;
    $("[data-atras]").style.visibility = n ? "visible" : "hidden";
    resumen();
    deck.style.height = `${laminas[n].offsetHeight}px`;
    if (foco && $(".reserva").getBoundingClientRect().top < -40) scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" });
  };

  $$("[data-paso]").forEach((b) => b.addEventListener("click", () => ir(Number(b.dataset.paso))));
  $("[data-atras]").addEventListener("click", () => ir(Math.max(0, paso - 1)));
  $$("[data-servicio]").forEach((b) =>
    b.addEventListener("click", async () => {
      sel.servicio = b.dataset.servicio;
      marcar("servicio", sel.servicio);
      await esperar(220);
      ir(sel.barbero ? 2 : 1);
    }),
  );
  $$("[data-barbero]").forEach((b) =>
    b.addEventListener("click", async () => {
      const t = b.dataset.barbero === "cualquiera" ? primerTurno() : null;
      sel.barbero = t ? t.id : b.dataset.barbero;
      sel.fecha = proximoLibre(sel.barbero)?.fecha ?? sel.fecha;
      sel.hora = null;
      marcar("barbero", b.dataset.barbero);
      await esperar(220);
      ir(2);
    }),
  );
  $(".dias").addEventListener("click", (e) => {
    const b = e.target.closest("[data-fecha]");
    if (!b) return;
    sel.fecha = b.dataset.fecha;
    sel.hora = null;
    pintarHoras();
    resumen();
    deck.style.height = `${laminas[2].offsetHeight}px`;
  });
  $(".horas").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-hora]");
    if (!b) return;
    sel.hora = b.dataset.hora;
    marcar("hora", sel.hora);
    await esperar(220);
    ir(3);
  });
  $(".extras").addEventListener("change", (e) => {
    if (e.target.checked) sel.extras.add(e.target.value);
    else sel.extras.delete(e.target.value);
    resumen();
    deck.style.height = `${laminas[3].offsetHeight}px`;
  });

  $("form.campos").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const nombre = f.nombre.value.trim().slice(0, 40);
    const celular = f.celular.value.replace(/\D/g, "");
    const error = $(".error", f);
    if (nombre.length < 2) return (error.textContent = "Escribe tu nombre.");
    if (!/^9\d{8}$/.test(celular)) return (error.textContent = "El celular tiene 9 números y empieza en 9.");
    if (!puede(3)) return ir(0);
    const codigo = cambiando?.codigo ?? `LR-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const reserva = {
      id: cambiando?.id ?? `r${Date.now()}`,
      codigo,
      servicio: sel.servicio,
      barbero: sel.barbero,
      fecha: sel.fecha,
      hora: sel.hora,
      extras: [...sel.extras],
      estilo: estilo ? { corte: estilo.corte, barba: estilo.barba, color: estilo.color } : null,
      nombre,
      celular,
    };
    const otras = estado().reservas.filter((r) => r.id !== reserva.id);
    guardar({ reservas: [...otras, reserva], ...(f.cuenta?.checked ? { usuario: { nombre, celular } } : {}) });
    alto.disconnect();
    mostrarTicket(reserva, Boolean(cambiando));
  });

  marcar("servicio", sel.servicio);
  marcar("barbero", sel.barbero);
  ir(sel.servicio ? (sel.barbero ? 2 : 1) : 0, false);
}

export function archivoCalendario(r) {
  const s = servicio(r.servicio);
  const t = total(r.servicio, r.extras ?? []);
  const inicio = new Date(`${r.fecha}T${r.hora}:00-05:00`);
  const fin = new Date(inicio.getTime() + t.min * 60e3);
  const f = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const texto = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SYVEX//Maqueta//ES", "BEGIN:VEVENT", `UID:${r.id}@laraya.example`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(inicio)}`, `DTEND:${f(fin)}`, `SUMMARY:La Raya: ${s.nombre} (ejemplo)`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: "text/calendar" }));
  a.download = "cita-la-raya.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function mostrarTicket(r, cambiada) {
  const s = servicio(r.servicio);
  const b = barbero(r.barbero);
  const t = total(r.servicio, r.extras);
  $(".reserva").innerHTML = `
  <div class="listo">
    <h1><span class="linea"><span>${cambiada ? "Cambiada" : "Listo"}</span></span></h1>
    <div class="ticket">
      <div class="ticket-arriba">
        <p><b>La Raya</b> · ${esc(r.nombre)}</p>
        <p class="ticket-hora">${hora12(r.hora)}</p>
        <p>${fechaCorta(r.fecha)} · ${s.nombre} con ${b.nombre}</p>
        ${r.estilo ? `<div class="ticket-look"><img data-mini="${r.estilo.corte}|${r.estilo.barba}|${r.estilo.color}" width="96" height="112" alt="El corte elegido"><p>${describir(r.estilo)}<br><small>Tu barbero ya lo ve.</small></p></div>` : ""}
      </div>
      <div class="perforado" aria-hidden="true">${"<i></i>".repeat(18)}</div>
      <div class="ticket-abajo"><span>Código ${r.codigo}</span><span>${soles(t.precio)} en el local</span></div>
    </div>
    <div class="acciones">
      <button type="button" class="boton" data-calendario>Guardar en mi calendario</button>
      <button type="button" class="boton hueco" data-wa>Ver el aviso de WhatsApp</button>
      <a class="boton hueco" href="#/dueno">Así le llega al dueño</a>
      <a class="boton hueco" href="#/cuenta">Mi cuenta</a>
    </div>
  </div>`;
  pintarMiniaturas($(".listo"));
  scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" });
  $("[data-calendario]").addEventListener("click", () => archivoCalendario(r));
  $("[data-wa]").addEventListener("click", () => dispatchEvent(new CustomEvent("asistente", { detail: `Así te llegaría el aviso: “Hola ${r.nombre}, tu cita en La Raya es ${fechaCorta(r.fecha).toLowerCase()} a las ${hora12(r.hora)} con ${b.nombre}. Código ${r.codigo}.” En la maqueta no se envía nada.` })));
  efectos.ticket = { t0: performance.now() + 900, el: $(".ticket") };
  if (quieto) efectos.ticket.el.classList.add("cortado");
}

export default { palabra: "Reserva", titulo: "Reservar · La Raya", html, iniciar };
