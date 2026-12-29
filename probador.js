// El probador: como elegir el corte en un videojuego, con un personaje propio en 3D.
import { $, $$, ICONO, tope, alSalir, reanimar } from "./comun.js";
import { CORTES, BARBAS, COLORES, corte, barbaDe, color, soles, total, estado, guardar } from "./datos.js";
import { montar, pintarMiniaturas, imagenFija } from "./estudio.js";

const CATEGORIAS = [
  { id: "corte", nombre: "Corte" },
  { id: "barba", nombre: "Barba" },
  { id: "color", nombre: "Color" },
];

function elegido(q) {
  const base = { corte: "degradado", barba: "corta", color: "oscuro", ...(estado().miEstilo ?? {}) };
  if (corte(q.corte)) base.corte = q.corte;
  if (!corte(base.corte)) base.corte = "degradado";
  if (!barbaDe(base.barba)) base.barba = "corta";
  if (!color(base.color)) base.color = "oscuro";
  return base;
}

function html() {
  return `
  <section class="juego" aria-label="Probador de cortes">
    <div class="juego-escena">
      <div class="persona-marco" data-persona></div>
      <p class="juego-ayuda">Arrastra para girar</p>
      <div class="juego-vistas" role="group" aria-label="Ver desde">
        <button type="button" data-ver="0">Frente</button>
        <button type="button" data-ver="1.5708">Lado</button>
        <button type="button" data-ver="3.14159">Atrás</button>
        <button type="button" data-girar aria-pressed="false">${ICONO.girar}<span>Girar</span></button>
      </div>
    </div>
    <div class="juego-ficha">
      <div class="juego-datos" aria-live="polite"></div>
      <div class="juego-categorias" role="tablist" aria-label="Qué cambiar">
        ${CATEGORIAS.map((c, i) => `<button type="button" role="tab" data-cat="${c.id}" aria-selected="${i === 0}">${c.nombre}</button>`).join("")}
      </div>
      <div class="juego-carrusel">
        <button type="button" class="flecha" data-mover="-1" aria-label="Anterior">${ICONO.izquierda}</button>
        <div class="juego-opciones" role="listbox" aria-label="Opciones"></div>
        <button type="button" class="flecha" data-mover="1" aria-label="Siguiente">${ICONO.derecha}</button>
      </div>
      <div class="juego-acciones">
        <button type="button" class="boton grande" data-reservar>Reservar este corte</button>
        <button type="button" class="boton hueco" data-guardar>Guardar</button>
        <button type="button" class="boton hueco" data-azar>${ICONO.dado}<span>Sorpréndeme</span></button>
      </div>
      <p class="juego-aviso" role="status"></p>
    </div>
  </section>`;
}

const barras = (n) => `<span class="barras" role="img" aria-label="${n} de 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`;

function iniciar(q) {
  const sel = elegido(q);
  let categoria = "corte";
  let p = null;
  let sin3d = false;
  const marco = $("[data-persona]");
  const opciones = $(".juego-opciones");
  const datos = $(".juego-datos");

  const precio = () => total(sel.corte, sel.barba === "ninguna" ? [] : ["barba"]);

  const pintarDatos = () => {
    const c = corte(sel.corte);
    const t = precio();
    datos.innerHTML = `
      <h1>${c.nombre}</h1>
      <p class="juego-precio">${soles(t.precio)} <span>${t.min} min${sel.barba === "ninguna" ? "" : " · con barba"}</span></p>
      <p class="juego-linea">${c.linea}</p>
      <dl>
        <div><dt>Cuidado</dt><dd>${barras(c.cuidado)}</dd></div>
        <div><dt>Peinado diario</dt><dd>${barras(c.peinado)}</dd></div>
        <div><dt>Retoque</dt><dd>${c.cada}</dd></div>
      </dl>`;
    reanimar(datos);
  };

  const pintarOpciones = () => {
    if (categoria === "color") {
      opciones.innerHTML = COLORES.map((c) => `<button type="button" role="option" class="muestra-pelo" data-op="${c.id}" aria-selected="${c.id === sel.color}"><i style="--c:${c.hex}"></i><span>${c.nombre}</span></button>`).join("");
    } else {
      const lista = categoria === "corte" ? CORTES : BARBAS;
      opciones.innerHTML = lista
        .map((o) => {
          const mini = categoria === "corte" ? `${o.id}|corta` : `degradado|${o.id}`;
          const actual = categoria === "corte" ? sel.corte : sel.barba;
          return `<button type="button" role="option" data-op="${o.id}" aria-selected="${o.id === actual}"><img data-mini="${mini}" width="180" height="210" alt=""><span>${o.nombre}</span></button>`;
        })
        .join("");
      pintarMiniaturas(opciones);
    }
    centrar(false);
  };

  const centrar = (suave = true) => {
    const b = $('[aria-selected="true"]', opciones);
    if (b) opciones.scrollTo({ left: b.offsetLeft - opciones.clientWidth / 2 + b.offsetWidth / 2, behavior: suave ? "smooth" : "auto" });
  };

  const aplicar = (animar = true) => {
    guardar({ miEstilo: { ...sel } });
    if (p) p.elegir({ corte: sel.corte, barba: sel.barba, color: color(sel.color).hex }, { animar });
    else if (sin3d) $("img", marco).src = imagenFija(sel.corte, sel.barba);
  };

  const poner = (id) => {
    if (categoria === "corte") sel.corte = id;
    else if (categoria === "barba") sel.barba = id;
    else sel.color = id;
    $$("[data-op]", opciones).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.op === id)));
    centrar();
    pintarDatos();
    aplicar();
  };

  const mover = (paso) => {
    const botones = $$("[data-op]", opciones);
    const i = botones.findIndex((b) => b.getAttribute("aria-selected") === "true");
    const siguiente = botones[(i + paso + botones.length) % botones.length];
    poner(siguiente.dataset.op);
  };

  const cambiarCategoria = (id) => {
    categoria = id;
    $$("[data-cat]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.cat === id)));
    pintarOpciones();
    if (p && id === "barba") p.vista(0.25);
  };

  $$("[data-cat]").forEach((b) => b.addEventListener("click", () => cambiarCategoria(b.dataset.cat)));
  opciones.addEventListener("click", (e) => {
    const b = e.target.closest("[data-op]");
    if (b) poner(b.dataset.op);
  });
  $$("[data-mover]").forEach((b) => b.addEventListener("click", () => mover(Number(b.dataset.mover))));
  $$("[data-ver]").forEach((b) =>
    b.addEventListener("click", () => {
      $("[data-girar]").setAttribute("aria-pressed", "false");
      p?.girarSolo(false);
      p?.vista(Number(b.dataset.ver));
    }),
  );
  $("[data-girar]").addEventListener("click", (e) => {
    const b = e.currentTarget;
    const si = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(si));
    p?.girarSolo(si);
  });
  $("[data-azar]").addEventListener("click", () => {
    const otro = (lista, actual) => {
      const resto = lista.filter((x) => x.id !== actual);
      return resto[Math.floor(Math.random() * resto.length)].id;
    };
    sel.corte = otro(CORTES, sel.corte);
    sel.barba = otro(BARBAS, sel.barba);
    sel.color = COLORES[Math.floor(Math.random() * 4)].id;
    pintarDatos();
    pintarOpciones();
    aplicar();
  });
  const aviso = $(".juego-aviso");
  $("[data-guardar]").addEventListener("click", () => {
    const lista = estado().estilos.filter((e) => !(e.corte === sel.corte && e.barba === sel.barba && e.color === sel.color));
    guardar({ estilos: [{ ...sel, id: `e${Date.now()}` }, ...lista].slice(0, 6) });
    aviso.innerHTML = 'Guardado en <a href="#/cuenta">Mi cuenta</a>.';
    reanimar(aviso);
  });
  $("[data-reservar]").addEventListener("click", () => {
    guardar({ miEstilo: { ...sel } });
    location.hash = `#/reservar?corte=${sel.corte}&estilo=1`;
  });

  // Como en un juego: flechas para moverse, arriba y abajo para cambiar de categoría.
  const teclas = (e) => {
    if (e.target instanceof Element && e.target.closest("input, textarea, #asistente, .barra, .menu")) return;
    if (e.key === "ArrowRight") mover(1);
    else if (e.key === "ArrowLeft") mover(-1);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const i = CATEGORIAS.findIndex((c) => c.id === categoria);
      cambiarCategoria(CATEGORIAS[tope(i + (e.key === "ArrowDown" ? 1 : -1), 0, CATEGORIAS.length - 1)].id);
    } else return;
    e.preventDefault();
  };
  addEventListener("keydown", teclas);
  alSalir(() => {
    removeEventListener("keydown", teclas);
    p?.girarSolo(false);
  });

  alSalir(
    montar(marco, (persona) => {
      p = persona;
      if (p) {
        p.elegir({ corte: sel.corte, barba: sel.barba, color: color(sel.color).hex }, { animar: false });
        p.angulo(-0.6);
        p.vista(0.4);
      } else {
        sin3d = true;
        marco.innerHTML = `<img src="${imagenFija(sel.corte, sel.barba)}" alt="El personaje con el corte elegido">`;
        $(".juego-vistas").hidden = true;
        $(".juego-ayuda").textContent = "Aquí se ve en fotos. Para girarlo en 3D, ábrela en Chrome o en tu celular.";
      }
    }),
  );

  pintarDatos();
  pintarOpciones();
}

export default { palabra: "Probador", titulo: "Probador de cortes · La Raya", html, iniciar, sinPie: true };
