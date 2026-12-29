// Para equipos sin 3D: las mismas piezas, en fotos sacadas del modelo, movidas con CSS.
const acotar = (v, a, b) => Math.min(b, Math.max(a, v));

export function crearRespaldo() {
  const capa = document.createElement("div");
  capa.className = "respaldo";
  capa.setAttribute("aria-hidden", "true");
  document.body.append(capa);
  const piezas = [];

  // `parte` es cuánto del cuadro ocupa el largo de la pieza en la foto.
  const pieza = (fotos, parte) => {
    const caja = document.createElement("div");
    const imagenes = fotos.map((src) => {
      const img = new Image();
      img.src = src;
      img.alt = "";
      img.hidden = true;
      caja.append(img);
      return img;
    });
    imagenes[0].hidden = false;
    caja.hidden = true;
    capa.append(caja);
    let actual = 0;
    const o = {
      visible: false,
      caja,
      parte,
      userData: {
        abrir(angulo) {
          const i = acotar(Math.round(((angulo - 0.06) / 0.56) * (imagenes.length - 1)), 0, imagenes.length - 1);
          if (i === actual) return;
          imagenes[actual].hidden = true;
          imagenes[i].hidden = false;
          actual = i;
        },
      },
    };
    piezas.push(o);
    return o;
  };

  const tj = pieza(Array.from({ length: 8 }, (_, i) => `img/tijeras-${i}.webp`), 0.76);
  const mq = pieza(["img/maquina.webp"], 0.5);

  const escena = {
    colocar(o, x, y, largo, giro) {
      const lado = largo / o.parte;
      // La foto de la máquina tiene su centro un poco más arriba que el cuadro.
      const sube = o === mq ? lado * 0.033 : 0;
      o.caja.style.width = o.caja.style.height = `${lado}px`;
      o.caja.style.transform = `translate3d(${x - lado / 2}px, ${y - lado / 2 + sube}px, 0) perspective(900px) rotate(${-giro[2]}rad) rotateX(${(giro[0] - (o === mq ? 0.16 : 0.3)) * 0.7}rad) rotateY(${(giro[1] + (o === mq ? 0.45 : 0.28)) * 0.55}rad)`;
    },
    dibujar() {
      for (const o of piezas) o.caja.hidden = !o.visible;
    },
  };
  return { escena, tj, mq };
}
