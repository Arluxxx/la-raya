// El armazón: rutas, transiciones, cabecera, pie, asistente, colores y las tijeras que siguen al desplazar.
import { crearEscena, tijeras, maquina } from "./tres.js";
import { crearRespaldo } from "./respaldo.js";
import { $, $$, quieto, movil, tope, lerp, suave, esperar, esc, ojo, limpiar, MARCA } from "./comun.js";
import { estado, guardar, abierto, primerTurno } from "./datos.js";
import { efectos } from "./efectos.js";
import { cargar } from "./estudio.js";
import inicio from "./inicio.js";
import probador from "./probador.js";
import cortes from "./cortes.js";
import equipo from "./equipo.js";
import dueno from "./dueno.js";
import reservar from "./reservar.js";
import cuenta from "./cuenta.js";

const VISTAS = { inicio, probador, cortes, equipo, dueno, reservar, cuenta };
const vista = $("#vista");

$(".marca").innerHTML = `${MARCA}<span>La Raya</span>`;

/* ───────────── Rutas y transición ───────────── */
function leerRuta() {
  const [camino, consulta] = location.hash.replace(/^#\/?/, "").split("?");
  return { nombre: Object.hasOwn(VISTAS, camino) ? camino : "inicio", q: Object.fromEntries(new URLSearchParams(consulta ?? "")) };
}

let actual = null;
let entradaEn = 0;

function pintar(nombre, q) {
  const v = VISTAS[nombre];
  limpiar();
  if (!menu.hidden) ponerMenu(false);
  efectos.ticket = null;
  actual = nombre;
  document.body.dataset.vista = nombre;
  vista.innerHTML = v.html(q);
  document.title = v.titulo;
  $("#pie").hidden = !!v.sinPie;
  $$(".enlaces a, .menu a").forEach((a) => (a.getAttribute("href") === `#/${nombre}` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  scrollTo({ top: 0, behavior: "instant" });
  v.iniciar(q);
  $$("[data-in]", vista).forEach((el) => ojo.observe(el));
  entradaEn = performance.now();
  prepararPelaje(nombre === "cortes");
}

// Entre una página y otra: dos hojas se cierran, las tijeras cortan por la raya y se abren.
const telon = $("#telon");
let ocupado = false;
let otraVez = false;
// Las reservas se hacen en la página de La Raya en SYVEX, así llegan a su panel.
const RESERVAS = "https://syvex-web.onrender.com/reservas/la-raya";

async function navegar() {
  // `replace`: al volver atrás se regresa a donde se estaba, sin rebotar otra vez a reservas.
  if (leerRuta().nombre === "reservar") return location.replace(RESERVAS);
  if (ocupado) return (otraVez = true);
  ocupado = true;
  const { nombre, q } = leerRuta();
  if (actual && actual !== nombre && !quieto) {
    $$(".tela-nombre", telon).forEach((p) => (p.innerHTML = `${MARCA}<span>${VISTAS[nombre].palabra}</span>`));
    telon.classList.add("activo");
    void telon.offsetWidth;
    telon.classList.add("cerrado");
    await esperar(500);
    pintar(nombre, q);
    telon.classList.add("cortando");
    await esperar(470);
    telon.classList.remove("cerrado");
    await esperar(560);
    telon.classList.remove("activo", "cortando");
  } else pintar(nombre, q);
  ocupado = false;
  if (otraVez) {
    otraVez = false;
    navegar();
  }
}
addEventListener("hashchange", navegar);
addEventListener("repintar", () => {
  const { nombre, q } = leerRuta();
  pintar(nombre, q);
});

/* ───────────── Pie y colores ───────────── */
const PALETAS = [
  { id: "grafito", nombre: "Grafito", c: "#141517", a: "#c3a877" },
  { id: "hueso", nombre: "Hueso", c: "#e9e8e4", a: "#28332e" },
  { id: "acero", nombre: "Acero", c: "#242a31", a: "#b9cbdd" },
];

function ponerPaleta(id) {
  const p = PALETAS.find((x) => x.id === id) ?? PALETAS[0];
  document.documentElement.dataset.paleta = p.id;
  $('meta[name="theme-color"]').content = p.c;
  $$("[data-paleta-boton]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.paletaBoton === p.id)));
}

function pintarPie() {
  $("#pie").innerHTML = `
  <div class="pie-cuerpo">
    <div class="pie-marca" data-in>
      <p class="pie-logo">${MARCA}<span>La Raya</span></p>
      <p>Jr. Los Peines 214, Lima<br>10 am a 8 pm, todos los días</p>
      <button type="button" class="enlace" data-wa-pie>Escríbenos por WhatsApp</button>
    </div>
    <nav class="pie-enlaces" aria-label="Pie" data-in style="--d:80ms">
      <a href="#/probador">Probador</a><a href="#/cortes">Cortes</a><a href="#/equipo">Equipo</a>
      <a href="#/reservar">Reservar</a><a href="#/dueno">El dueño</a><a href="#/cuenta">Mi cuenta</a>
    </nav>
    <div class="pie-colores" data-in style="--d:160ms">
      <p>Cambia los colores</p>
      <div class="muestras">${PALETAS.map((p) => `<button type="button" data-paleta-boton="${p.id}" style="--c:${p.c};--a:${p.a}" aria-label="Colores ${p.nombre.toLowerCase()}" aria-pressed="false"><i></i><span>${p.nombre}</span></button>`).join("")}</div>
    </div>
  </div>
  <div class="legal">
    <p>Web de ejemplo hecha por SYVEX. La barbería, las personas, la dirección y los precios son inventados. El personaje 3D es propio, sobre el cuerpo base libre de MakeHuman (CC0). Fotos de archivo libres (CC0) vía rawpixel, entre ellas de Carol M. Highsmith y la Library of Congress: no muestran un local nuestro. Las reservas sí se guardan, en un panel de demostración: usa un nombre y un celular inventados.</p>
    <button type="button" class="enlace" data-arriba>Volver arriba</button>
  </div>`;
  $("[data-arriba]").addEventListener("click", () => scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" }));
  $("[data-wa-pie]").addEventListener("click", () => abrirAsistente("En tu web, este botón abre tu WhatsApp con el mensaje ya escrito. En la maqueta no llama a nadie."));
  $$("[data-paleta-boton]").forEach((b) =>
    b.addEventListener("click", () => {
      guardar({ paleta: b.dataset.paletaBoton });
      ponerPaleta(b.dataset.paletaBoton);
    }),
  );
  $$("[data-in]", $("#pie")).forEach((el) => ojo.observe(el));
}

/* ───────────── Asistente (demostración) ───────────── */
const hilo = $(".as-hilo");
const panel = $(".as-panel");
const boton = $(".as-boton");

function burbuja(quien, html) {
  const li = document.createElement("li");
  if (quien === "yo") li.className = "yo";
  li.innerHTML = html;
  hilo.append(li);
  hilo.scrollTop = hilo.scrollHeight;
  return li;
}
function abrirAsistente(mensaje) {
  panel.hidden = false;
  boton.hidden = true;
  boton.setAttribute("aria-expanded", "true");
  if (!hilo.children.length) burbuja("bot", "¡Hola! Pregúntame por horarios, precios o turnos.");
  if (mensaje) burbuja("bot", esc(mensaje));
}
function cerrarAsistente() {
  panel.hidden = true;
  boton.hidden = false;
  boton.setAttribute("aria-expanded", "false");
  boton.focus();
}
function responder(pregunta) {
  const p = pregunta.toLowerCase();
  const t = primerTurno();
  let r = "Eso lo puede ver el equipo. Te dejo la reserva aquí: <a href='#/reservar'>reservar mi hora</a>.";
  if (/queda|recomien|cara|estilo|prob/.test(p)) r = "Pruébalo en el <a href='#/probador'>probador 3D</a>, o responde 3 preguntas en <a href='#/cortes'>Cortes</a>.";
  else if (/reserv|cita|separ/.test(p)) r = "Claro. <a href='#/reservar'>Reserva aquí</a>: corte, barbero y hora.";
  else if (/hay turno|hoy|libre|disponib/.test(p)) r = t ? `El próximo turno libre es ${t.texto}, con ${t.nombre}. <a href='#/reservar?barbero=${t.id}'>Tomarlo</a>` : "Esta semana está llena.";
  else if (/hora|abr|cierr|atiend/.test(p)) r = `${abierto()}. Atendemos todos los días de 10 am a 8 pm.`;
  else if (/cuesta|precio|cuánto|cuanto|vale/.test(p)) r = "Degradado S/ 35, clásico S/ 30, barba S/ 22 y corte con barba S/ 50.";
  else if (/dónde|donde|direc|ubic/.test(p)) r = "Jr. Los Peines 214, Lima. Es una dirección de ejemplo.";
  burbuja("yo", esc(pregunta));
  const esperando = burbuja("bot", '<span class="escribiendo" aria-label="Escribiendo"><i></i><i></i><i></i></span>');
  setTimeout(() => {
    esperando.innerHTML = r;
    hilo.scrollTop = hilo.scrollHeight;
  }, 700);
}
boton.addEventListener("click", () => abrirAsistente());
$(".as-cerrar").addEventListener("click", cerrarAsistente);
$$(".as-rapidas button").forEach((b) => b.addEventListener("click", () => responder(b.textContent)));
$(".as-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const campo = $("#as-texto");
  const texto = campo.value.trim().slice(0, 120);
  if (texto) responder(texto);
  campo.value = "";
});
hilo.addEventListener("click", (e) => e.target.closest("a") && cerrarAsistente());
addEventListener("asistente", (e) => abrirAsistente(e.detail));

/* ───────────── Menú del celular ───────────── */
const menu = $("#menu");
const menuBoton = $(".menu-boton");
function ponerMenu(abierta) {
  menu.hidden = !abierta;
  menuBoton.setAttribute("aria-expanded", String(abierta));
  menuBoton.textContent = abierta ? "Cerrar" : "Menú";
  document.body.classList.toggle("con-menu", abierta);
}
menuBoton.addEventListener("click", () => ponerMenu(menu.hidden));
menu.addEventListener("click", (e) => e.target.closest("a") && ponerMenu(false));
addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!menu.hidden) ponerMenu(false);
    if (!panel.hidden) cerrarAsistente();
  }
});
$(".saltar").addEventListener("click", (e) => {
  e.preventDefault();
  vista.focus();
});

/* Los botones se acercan un poco al cursor. */
if (!quieto && matchMedia("(pointer: fine)").matches) {
  let ultimo = null;
  addEventListener("pointermove", (e) => {
    const b = e.target instanceof Element ? e.target.closest(".boton, .as-boton") : null;
    if (ultimo && ultimo !== b) ultimo.style.translate = "";
    if (b) {
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.16}px ${(e.clientY - r.top - r.height / 2) * 0.26}px`;
    }
    ultimo = b;
  });
}

/* ───────────── Pelo del borde (página de cortes) ───────────── */
const pelaje = $("#pelaje");
function prepararPelaje(si) {
  pelaje.classList.toggle("visible", si);
  if (!si || pelaje.childElementCount) return;
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let mechas = "";
  for (let i = 0; i < 900; i++) {
    const x = 36 + Math.pow(r(), 0.6) * 122;
    const y = r() * 1000;
    const largo = 22 + r() * 40;
    const curva = 6 + r() * 14;
    mechas += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}c${curva.toFixed(0)} ${(largo * 0.3).toFixed(0)} ${curva.toFixed(0)} ${(largo * 0.7).toFixed(0)} ${(r() * 10 - 6).toFixed(0)} ${largo.toFixed(0)}"/>`;
  }
  pelaje.innerHTML = `<svg viewBox="0 0 160 1000" preserveAspectRatio="xMaxYMid slice">${mechas}</svg>`;
}

/* ───────────── Las piezas 3D que siguen al desplazar ───────────── */
let escena = null;
let tj = null;
let mq = null;
let dibujadas = false;
const raton = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener("pointermove", (e) => {
  raton.x = (e.clientX / innerWidth) * 2 - 1;
  raton.y = (e.clientY / innerHeight) * 2 - 1;
});

function camino(puntos, p) {
  for (let i = 1; i < puntos.length; i++)
    if (p <= puntos[i][0]) {
      const [a, ax, ay] = puntos[i - 1];
      const [b, bx, by] = puntos[i];
      const k = (p - a) / (b - a || 1);
      return [lerp(ax, bx, k), lerp(ay, by, k)];
    }
  const fin = puntos[puntos.length - 1];
  return [fin[1], fin[2]];
}

function crear3d() {
  // Sin 3D (algunos equipos y vistas previas) se usan las fotos sacadas del mismo modelo.
  const prueba = document.createElement("canvas");
  escena = prueba.getContext("webgl2") && !location.search.includes("sin3d") ? crearEscena($("#tres")) : null;
  if (escena) {
    tj = tijeras();
    mq = maquina();
    tj.visible = mq.visible = false;
    escena.scene.add(tj, mq);
  } else ({ escena, tj, mq } = crearRespaldo());
}

let yAntes = 0;
function mover3d(t) {
  if (!escena) return;
  const y = scrollY;
  const w = innerWidth;
  const h = innerHeight;
  const e = quieto ? 1 : suave((t - entradaEn - 250) / 1100);
  const vivo = quieto ? 0 : 1;
  raton.sx = lerp(raton.sx, raton.x, 0.06);
  raton.sy = lerp(raton.sy, raton.y, 0.06);
  tj.visible = mq.visible = false;

  if (actual === "inicio" && y < h * 1.3) {
    const p = tope(y / (h * 1.15));
    let x, yy;
    if (movil()) {
      const sale = tope(y / (h * 0.55)) ** 2;
      x = lerp(0.62, 1.6, sale) * w;
      yy = h * 0.58 - y * 0.55;
    } else {
      [x, yy] = camino([[0, 0.72, 0.5], [0.3, 0.55, 0.6], [0.7, 0.36, 0.66], [1, -0.3, 0.72]], p);
      x *= w;
      yy *= h;
    }
    const largo = movil() ? w * 0.7 : Math.min(w * 0.38, h * 0.72);
    const chas = 0.06 + 0.5 * Math.abs(Math.cos(y / 62));
    tj.userData.abrir(y < 6 ? 0.44 + 0.12 * Math.sin(t / 620) * vivo : chas);
    tj.visible = true;
    escena.colocar(tj, x + (1 - e) * w * 0.6, yy + Math.sin(t / 900) * 8 * vivo, largo, [
      0.3 + raton.sy * 0.28,
      -0.3 + raton.sx * 0.36 + p * 1.1 * Math.sin(p * 3.1),
      -2.62 + p * 0.4 + (1 - e) * 1.2,
    ]);
  }

  if (actual === "cortes") {
    const pie = $("#pie").getBoundingClientRect().top;
    const p = tope(y / Math.max(1, document.documentElement.scrollHeight - h * 1.8));
    const vibra = vivo && Math.abs(y - yAntes) > 0.4 ? (Math.random() - 0.5) * 3.4 : 0;
    let x, yy, largo, giro;
    if (movil()) {
      largo = Math.min(w * 0.34, 150);
      x = w - largo * 0.32;
      yy = 190 - y;
      giro = [0.15 + raton.sy * 0.1, -0.55 + y / 260, 0.42];
    } else {
      largo = Math.min(h * 0.46, w * 0.2);
      x = w - w * 0.062;
      yy = lerp(h * 0.34, h * 0.8, p);
      giro = [0.18 + raton.sy * 0.18, -0.65 + Math.sin(y / 320) * 0.7 + raton.sx * 0.2, 0.12 + Math.sin(y / 210) * 0.1];
    }
    mq.visible = yy > -largo && pie > yy + largo * 0.3;
    escena.colocar(mq, x + vibra + (1 - e) * w * 0.3, yy + vibra, largo, giro);
    if (!movil()) pelaje.style.clipPath = `inset(${Math.max(0, yy - largo * 0.36)}px 0 0 0)`;
    pelaje.style.opacity = String(tope((pie - h * 0.5) / (h * 0.5)));
  }

  // En «Precios», la máquina avanza mientras bajas y va marcando la raya.
  const raya = actual === "inicio" && !quieto ? $(".raya-linea") : null;
  if (raya) {
    const r = raya.getBoundingClientRect();
    const k = (h * 0.96 - r.top) / (h * 0.62);
    const trazo = raya.firstElementChild;
    trazo.style.transition = "none";
    trazo.style.strokeDashoffset = String(1 - tope(k));
    if (k > -0.2 && k < 1.35 && r.bottom > -60) {
      const punta = trazo.getPointAtLength(tope(k) * trazo.getTotalLength());
      const largo = movil() ? w * 0.26 : Math.min(w * 0.13, 190);
      const x = r.left + (punta.x / 1200) * r.width + (k < 0 ? k : Math.max(0, k - 1)) * w * 0.9;
      mq.visible = true;
      const vibra = vivo && Math.abs(y - yAntes) > 0.4 ? (Math.random() - 0.5) * 2.4 : 0;
      escena.colocar(mq, x - largo * 0.4, r.top + (punta.y / 40) * r.height - largo * 0.06 + vibra, largo, [0.5, -0.35 + raton.sx * 0.2, -1.62]);
    }
  }

  const ticket = efectos.ticket;
  if (actual === "reservar" && ticket?.el.isConnected) {
    const k = (t - ticket.t0) / 1500;
    if (!quieto && k > 0 && k < 1) {
      const linea = $(".perforado", ticket.el).getBoundingClientRect();
      const largo = Math.min(linea.width * 0.62, 260);
      tj.userData.abrir(0.06 + 0.46 * Math.abs(Math.cos(k * 16)));
      tj.visible = true;
      escena.colocar(tj, lerp(linea.left - largo, linea.right + largo, k), linea.top + linea.height / 2, largo, [0.25, -0.1, 0]);
    }
    if (k > 0.62) ticket.el.classList.add("cortado");
  }

  yAntes = y;
  // Sin piezas que mostrar, el lienzo se esconde y no pasa por delante de nada.
  $("#tres").style.visibility = tj.visible || mq.visible ? "" : "hidden";
  if (tj.visible || mq.visible || dibujadas) escena.dibujar();
  dibujadas = tj.visible || mq.visible;
}

const barra = $(".barra");
function cuadro(t) {
  requestAnimationFrame(cuadro);
  const y = scrollY;
  barra.classList.toggle("solida", y > 24);
  // En la portada y mientras se ve el corte, el botón del asistente se quita de en medio.
  const enVivo = actual === "inicio" ? $(".en-vivo")?.getBoundingClientRect() : null;
  const enCorte = !!enVivo && enVivo.top < innerHeight * 0.5 && enVivo.bottom > innerHeight * 0.5;
  $("#asistente").classList.toggle("oculto", (actual === "inicio" && (y < innerHeight * 0.45 || enCorte) && panel.hidden) || actual === "probador");
  mover3d(t);
}

pintarPie();
ponerPaleta(estado().paleta);
navegar();
requestAnimationFrame(cuadro);
Promise.race([document.fonts.ready, esperar(2500)]).then(crear3d);
// El personaje se va preparando mientras el visitante mira la portada.
(window.requestIdleCallback ?? ((fn) => setTimeout(fn, 600)))(() => cargar(), { timeout: 2500 });
