// Ayudas que usan todas las pantallas.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const movil = () => innerWidth <= 900;
export const tope = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const suave = (t) => 1 - Math.pow(1 - tope(t), 3);
export const tramo = (a, b, x) => {
  const t = tope((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function reanimar(el) {
  if (!el) return;
  el.classList.remove("cambia");
  void el.offsetWidth;
  el.classList.add("cambia");
}

/* Lo que aparece al bajar entra una sola vez. */
export const ojo = new IntersectionObserver(
  (entradas) => {
    for (const e of entradas)
      if (e.isIntersecting) {
        e.target.classList.add("in");
        e.target.dispatchEvent(new CustomEvent("visto"));
        ojo.unobserve(e.target);
      }
  },
  { rootMargin: "0px 0px -8% 0px" },
);

/* Lo que cada pantalla pide limpiar al salir de ella. */
let limpiezas = [];
export const alSalir = (fn) => limpiezas.push(fn);
export function limpiar() {
  const l = limpiezas;
  limpiezas = [];
  l.forEach((fn) => fn());
}

/** Llama a fn al desplazar y al cambiar de tamaño, como mucho una vez por cuadro. */
export function alDesplazar(fn) {
  let pedido = 0;
  const pedir = () => {
    if (!pedido)
      pedido = requestAnimationFrame(() => {
        pedido = 0;
        fn();
      });
  };
  addEventListener("scroll", pedir, { passive: true });
  addEventListener("resize", pedir);
  alSalir(() => {
    removeEventListener("scroll", pedir);
    removeEventListener("resize", pedir);
    cancelAnimationFrame(pedido);
  });
  fn();
}

export const ICONO = {
  flecha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M8 5h11v11" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  izquierda: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  derecha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  tijera: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="6" cy="6.5" r="3"/><circle cx="6" cy="17.5" r="3"/><path d="M8.5 8.5 20 18M8.5 15.5 20 6"/></g></svg>',
  girar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 8a8.5 8.5 0 1 0 .5 6M20 3v5h-5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  dado: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="3"/></g><g fill="currentColor"><circle cx="9" cy="9" r="1.4"/><circle cx="15" cy="15" r="1.4"/><circle cx="15" cy="9" r="1.4"/><circle cx="9" cy="15" r="1.4"/><circle cx="12" cy="12" r="1.4"/></g></svg>',
};

/* La marca: un círculo partido por la raya del peine. */
export const MARCA = '<svg class="isotipo" viewBox="0 0 40 40" aria-hidden="true"><path d="M13.24 34.5A16 16 0 0 1 26.76 5.5Z" transform="translate(-1.1 -2)" fill="currentColor"/><path d="M26.76 5.5A16 16 0 0 1 13.24 34.5Z" transform="translate(1.1 2)" style="fill:var(--acento)"/></svg>';

/* Fotos libres (CC0). Son de referencia: no son de ningún local de esta maqueta. */
const RP = "https://images.rawpixel.com/editor_1024/";
export const FOTOS = {
  silla: { src: `${RP}czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvcHgxMDYyMTExLWltYWdlLWt3dnk4ZXd4LmpwZw.jpg`, alt: "Sillón de barbero de madera junto a un mostrador de mármol con máquinas" },
  antiguo: { src: `${RP}czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvc2sxOTUtaW1hZ2Uta3d5bnFqaDMuanBn.jpg`, alt: "Barbería antigua con sillones de cuero y paredes verdes" },
  sala: { src: `${RP}cHJpdmF0ZS9sci9pbWFnZXMvd2Vic2l0ZS8yMDIyLTA5L2xvYzIwMjE3NTYyNjktaW1hZ2UuanBn.jpg`, alt: "Sala de barbería clásica con un sillón y una capa blanca" },
  grabado: { src: `${RP}cHJpdmF0ZS9sci9pbWFnZXMvd2Vic2l0ZS8yMDIyLTExL2xyL3NtaXRoc25zYWFtMTk3NzYxLWltYWdlLmpwZw.jpg`, alt: "Grabado de dos sillones de barbero frente a espejos redondos" },
  salon: { src: `${RP}czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvcHg3ODEyMjgtaW1hZ2Uta3d5b2hnemcuanBn.jpg`, alt: "Salón luminoso con sillones negros frente a espejos altos" },
};
export const foto = (k) => `<img src="${FOTOS[k].src}" alt="${FOTOS[k].alt}" width="1024" height="720" loading="lazy" decoding="async">`;
