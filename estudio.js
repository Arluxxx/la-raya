// Un solo personaje para toda la web: se carga una vez y se muda de pantalla en pantalla.
import { movil } from "./comun.js";
import { color as colorDe } from "./datos.js";

let promesa = null;
let persona = null;

const hay3d = () => !location.search.includes("sin3d") && !!document.createElement("canvas").getContext("webgl2");

export function cargar() {
  promesa ??= hay3d()
    ? import("./persona.js")
        .then((m) => m.crearPersona({ movil: movil() }))
        .then((p) => (persona = p))
        .catch((e) => {
          console.warn("No se pudo cargar el personaje 3D:", e);
          return null;
        })
    : Promise.resolve(null);
  return promesa;
}

export const listo = () => persona;

/** Foto fija del personaje para equipos sin 3D. */
export function imagenFija(corte, barba = "corta") {
  if (corte === "antes") return "img/p/antes.webp";
  if (corte === "degradado" && barba !== "corta") return `img/p/barba-${barba}.webp`;
  return `img/p/${corte}.webp`;
}

/** Pone el personaje dentro de «caja». Devuelve cómo quitarlo. */
export function montar(caja, alListo) {
  let vivo = true;
  let quitar = () => {};
  caja.classList.add("cargando");
  cargar().then((p) => {
    if (!vivo) return;
    caja.classList.remove("cargando");
    if (!p) {
      caja.classList.add("sin-3d");
      alListo?.(null);
      return;
    }
    caja.append(p.lienzo);
    const medir = () => {
      const r = caja.getBoundingClientRect();
      if (r.width && r.height) p.tamano(r.width, r.height);
    };
    const tam = new ResizeObserver(medir);
    tam.observe(caja);
    medir();
    let visible = true;
    const vista = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    vista.observe(caja);
    let antes = performance.now();
    let id = 0;
    const paso = (t) => {
      id = requestAnimationFrame(paso);
      const dt = Math.min(0.05, Math.max(0.001, (t - antes) / 1000));
      antes = t;
      if (visible) p.cuadro(dt);
    };
    id = requestAnimationFrame(paso);
    const mirar = (e) => p.apuntar((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    addEventListener("pointermove", mirar);
    // Arrastrar de lado gira la cabeza; hacia arriba o abajo sigue desplazando la página.
    let x0 = null;
    const bajar = (e) => {
      x0 = e.clientX;
      caja.setPointerCapture?.(e.pointerId);
    };
    const arrastrar = (e) => {
      if (x0 === null) return;
      p.arrastrar(e.clientX - x0);
      x0 = e.clientX;
    };
    const soltar = () => (x0 = null);
    caja.addEventListener("pointerdown", bajar);
    caja.addEventListener("pointermove", arrastrar);
    caja.addEventListener("pointerup", soltar);
    caja.addEventListener("pointercancel", soltar);
    quitar = () => {
      cancelAnimationFrame(id);
      tam.disconnect();
      vista.disconnect();
      removeEventListener("pointermove", mirar);
      caja.removeEventListener("pointerdown", bajar);
      caja.removeEventListener("pointermove", arrastrar);
      caja.removeEventListener("pointerup", soltar);
      caja.removeEventListener("pointercancel", soltar);
      p.lienzo.remove();
    };
    alListo?.(p);
  });
  return () => {
    vivo = false;
    quitar();
  };
}

/* Fotos pequeñas del personaje, una por cuadro para que nada se trabe. */
const guardadas = new Map();
let cola = Promise.resolve();

export function miniatura({ corte, barba = "corta", color = "oscuro", ancho = 360, alto = 420, angulo = 0.45 }) {
  const clave = [corte, barba, color, ancho, alto, angulo].join("|");
  if (!guardadas.has(clave)) {
    const pedido = cola.then(async () => {
      const p = await cargar();
      if (!p) return imagenFija(corte, barba);
      // Mientras el personaje cambia de peinado, la foto espera su turno.
      // Espera como mucho un momento: si quedó fuera de la vista, el cambio no avanza.
      const limite = performance.now() + 1500;
      while (p.ocupado() && performance.now() < limite) await new Promise((r) => setTimeout(r, 120));
      await new Promise((r) => requestAnimationFrame(r));
      return p.foto({ corte, barba, color: colorDe(color)?.hex, ancho, alto, angulo });
    });
    cola = pedido.catch(() => {});
    guardadas.set(clave, pedido);
  }
  return guardadas.get(clave);
}

/** Rellena las <img data-mini="corte|barba|color"> de una pantalla. */
export function pintarMiniaturas(raiz) {
  for (const img of raiz.querySelectorAll("img[data-mini]")) {
    const [c, b, k] = img.dataset.mini.split("|");
    miniatura({ corte: c, barba: b || "corta", color: k || "oscuro", ancho: Number(img.getAttribute("width")) || 360, alto: Number(img.getAttribute("height")) || 420 }).then((src) => {
      img.src = src;
      img.classList.add("lista");
    });
  }
}
