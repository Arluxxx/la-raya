// La portada: pocas palabras, las tijeras, el corte que sucede al bajar y lo esencial.
import { $, $$, quieto, movil, tope, tramo, lerp, ICONO, foto, alDesplazar, alSalir } from "./comun.js";
import { BARBEROS, CORTES, abierto, primerTurno, soles, servicio, corte } from "./datos.js";
import { montar, miniatura, pintarMiniaturas, imagenFija } from "./estudio.js";
import { retrato } from "./retratos.js";

const DESPUES = ["degradado", "clasico", "pompadour", "crop", "atras", "rizos"];

function html() {
  const t = primerTurno();
  return `
  <section class="portada">
    <div class="portada-texto">
      <h1><span class="linea"><span>Tu corte,</span></span><span class="linea"><span>a tu hora.</span></span></h1>
      <div class="botones">
        <a class="boton" href="#/reservar">Reservar</a>
        <a class="boton hueco" href="#/probador">Probar cortes</a>
      </div>
      <p class="hoy">${abierto()}${t ? ` · libre ${t.texto}` : ""}</p>
    </div>
    <p class="aviso">Web de ejemplo de SYVEX. Todo es inventado.</p>
    <p class="desliza" aria-hidden="true">${ICONO.tijera}<span>Desliza</span></p>
  </section>

  <section class="en-vivo" aria-label="Un corte, de antes a después">
    <div class="escenario">
      <div class="persona-marco" data-persona></div>
      <p class="rotulo antes">Antes</p>
      <p class="rotulo despues">Después</p>
      <div class="avance-raya" aria-hidden="true"><i></i></div>
      <div class="escena-botones">
        <a class="boton" href="#/reservar?corte=degradado">Reservar este corte</a>
        <a class="boton hueco" href="#/probador">Probar otro</a>
      </div>
    </div>
  </section>

  <section class="comparar">
    <h2 data-in>Antes y después</h2>
    <div class="comparador" data-in="zoom">
      <img class="c-antes" alt="El personaje antes del corte" width="640" height="720">
      <img class="c-despues" alt="El personaje después del corte" width="640" height="720">
      <input type="range" min="6" max="94" value="56" aria-label="Comparar antes y después">
      <span class="peine" aria-hidden="true"></span>
      <span class="et izq">Antes</span><span class="et der">Después</span>
    </div>
    <div class="elige" role="radiogroup" aria-label="Elige el corte de «después»" data-in>
      ${DESPUES.map((id, i) => `<button type="button" role="radio" aria-checked="${i === 0}" data-despues="${id}"><img data-mini="${id}|corta" width="200" height="230" alt=""><span>${corte(id).nombre}</span></button>`).join("")}
    </div>
    <a class="boton" id="reservar-comparado" href="#/reservar?corte=degradado" data-in>Reservar este corte</a>
  </section>

  <section class="galeria" aria-label="Cortes">
    <div class="galeria-fija">
      <div class="galeria-cabeza"><h2 data-in>Elige el tuyo</h2><a class="enlace" href="#/cortes">Todos los precios</a></div>
      <div class="galeria-pista">
        ${CORTES.map((c) => `<a class="ficha-corte" href="#/probador?corte=${c.id}"><img data-mini="${c.id}|corta" width="360" height="420" alt="Corte ${c.nombre.toLowerCase()}"><span class="nombre">${c.nombre}</span><span class="precio">${soles(servicio(c.id).precio)}</span></a>`).join("")}
      </div>
    </div>
  </section>

  <section class="precios claro">
    <h2 data-in>Precios claros</h2>
    <svg class="raya-linea" data-in viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M0 34 C 260 34 520 8 1200 6"/></svg>
    <ul>
      ${["degradado", "clasico", "barba", "combo", "nino"].map((id, i) => `<li data-in style="--d:${i * 60}ms"><a href="#/reservar?corte=${id}"><span>${servicio(id).nombre}</span><i></i><span class="precio">${soles(servicio(id).precio)}</span></a></li>`).join("")}
    </ul>
  </section>

  <section class="gente">
    <h2 data-in>Quién te corta</h2>
    <div class="gente-fila">
      ${BARBEROS.map((b, i) => `<a href="#/reservar?barbero=${b.id}" data-in style="--d:${i * 80}ms">${retrato(b.id)}<span>${b.nombre}</span></a>`).join("")}
    </div>
  </section>

  <section class="ven claro">
    <figure data-in="cortina">${foto("salon")}</figure>
    <div>
      <h2 data-in>Ven a La Raya</h2>
      <p data-in style="--d:60ms">Jr. Los Peines 214, Lima<br><small>Dirección de ejemplo</small></p>
      <p data-in style="--d:120ms">Todos los días, 10 am a 8 pm</p>
      <a class="boton" data-in style="--d:180ms" href="#/reservar">Reservar mi hora</a>
    </div>
  </section>`;
}

/* El corte que pasa mientras se baja. */
function iniciarEnVivo() {
  const sec = $(".en-vivo");
  const marco = $("[data-persona]", sec);
  let p = null;
  let sinImagen = false;
  const antes = $(".rotulo.antes", sec);
  const despues = $(".rotulo.despues", sec);
  const barra = $(".avance-raya i", sec);

  const actualizar = () => {
    const r = sec.getBoundingClientRect();
    const q = quieto ? 1 : tope(-r.top / Math.max(1, r.height - innerHeight));
    const k = tope((q - 0.1) / 0.7);
    barra.style.transform = `scaleX(${k})`;
    antes.style.opacity = String(1 - tramo(0.35, 0.65, k));
    despues.style.opacity = String(tramo(0.45, 0.75, k));
    sec.classList.toggle("cortado", k > 0.96);
    if (p) {
      p.transformar(k);
      p.vista(lerp(0.5, -0.3, q));
    } else if (sinImagen) $("img", marco).src = imagenFija(k > 0.5 ? "degradado" : "antes");
  };

  alSalir(
    montar(marco, (persona) => {
      p = persona;
      if (p) {
        p.prepararTransformacion({ corte: "degradado", barba: "corta" });
        p.angulo(0.5);
      } else {
        sinImagen = true;
        marco.innerHTML = `<img src="${imagenFija("antes")}" alt="El personaje del probador">`;
      }
      actualizar();
    }),
  );
  alDesplazar(actualizar);
}

function iniciarComparador() {
  const caja = $(".comparador");
  const rango = $("input", caja);
  const opciones = { barba: "corta", ancho: 640, alto: 720, angulo: 0.38 };
  const mover = (v) => caja.style.setProperty("--x", `${v}%`);
  mover(rango.value);
  miniatura({ ...opciones, corte: "antes", barba: "antes" }).then((src) => ($(".c-antes", caja).src = src));
  let pedido = "degradado";
  const poner = (id) => {
    pedido = id;
    miniatura({ ...opciones, corte: id }).then((src) => {
      if (pedido !== id) return;
      const img = $(".c-despues", caja);
      img.src = src;
      img.classList.remove("cambia");
      void img.offsetWidth;
      img.classList.add("cambia");
    });
  };
  poner("degradado");
  rango.addEventListener("input", () => {
    caja.dataset.tocado = "1";
    mover(rango.value);
  });
  $$("[data-despues]").forEach((b) =>
    b.addEventListener("click", () => {
      $$("[data-despues]").forEach((o) => o.setAttribute("aria-checked", String(o === b)));
      poner(b.dataset.despues);
      $("#reservar-comparado").href = `#/reservar?corte=${b.dataset.despues}`;
    }),
  );
  // Al verse por primera vez, la raya pasa sola para que se entienda que se arrastra.
  caja.addEventListener("visto", () => {
    if (quieto) return;
    const t0 = performance.now();
    const paso = (t) => {
      if (caja.dataset.tocado || !caja.isConnected) return;
      const k = tope((t - t0 - 400) / 1800);
      const v = k < 0.5 ? lerp(88, 12, tramo(0, 0.5, k)) : lerp(12, 56, tramo(0.5, 1, k));
      mover(v);
      rango.value = v;
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
}

/* En la computadora, la fila de cortes avanza de lado mientras se baja. */
function iniciarGaleria() {
  const gal = $(".galeria");
  const pista = $(".galeria-pista", gal);
  let distancia = 0;
  const medir = () => {
    const fijo = !movil() && !quieto;
    gal.classList.toggle("fija", fijo);
    distancia = fijo ? Math.max(0, pista.scrollWidth - innerWidth) : 0;
    gal.style.height = fijo ? `calc(100svh + ${distancia}px)` : "";
    if (!fijo) pista.style.transform = "";
  };
  medir();
  addEventListener("resize", medir);
  alSalir(() => removeEventListener("resize", medir));
  alDesplazar(() => {
    if (!distancia) return;
    const r = gal.getBoundingClientRect();
    const q = tope(-r.top / distancia);
    pista.style.transform = `translate3d(${-q * distancia}px, 0, 0)`;
  });
  pista.addEventListener("focusin", (e) => {
    // Con el teclado, la página baja hasta donde esa ficha queda a la vista.
    if (!distancia) return;
    const ficha = e.target.closest(".ficha-corte");
    if (ficha) scrollTo({ top: gal.offsetTop + tope(ficha.offsetLeft - innerWidth * 0.3, 0, distancia), behavior: "auto" });
  });
}

function iniciar() {
  iniciarEnVivo();
  iniciarComparador();
  iniciarGaleria();
  // Las fotos pequeñas esperan a que el personaje esté listo.
  pintarMiniaturas($("#vista"));
}

export default { palabra: "La Raya", titulo: "La Raya · barbería de ejemplo", html, iniciar };
