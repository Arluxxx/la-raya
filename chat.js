// Copia propia de La Raya del botón de SYVEX (apps/public-web/public/asistente.js), hasta que allí se publique el redondo.
// El botón redondo del chat que se pega en la web del negocio:
//   <script src="chat.js" data-negocio="mi-negocio" data-nombre="Mi negocio" defer></script>
// Sale al instante, sin esperar a SYVEX (en el plan gratis puede tardar cerca de un minuto en despertar): mientras
// tanto lleva el icono de la web y, si se pulsa, el recuadro avisa que está abriendo. Cuando SYVEX responde, pone el
// logo del negocio y carga su página de reservas; si el negocio apagó el chat, el círculo se quita.
// La web puede abrir el chat desde sus propios botones con el evento «syvex-asistente:abrir» (cancelable).
// Sus estilos van aislados (shadow DOM): no tocan la web del negocio ni ella los toca.
(function () {
  "use strict";
  var script = document.currentScript;
  if (!script) return;
  var slug = script.getAttribute("data-negocio") || "";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return;
  var nombre = script.getAttribute("data-nombre") || slug;
  var base = "https://syvex-web.onrender.com";
  var api = base + "/api/reservas/" + slug;
  var pagina = base + "/reservas/" + slug;
  var VIGENTE = 10 * 60 * 1000; // pasado esto sin saber de SYVEX puede haberse dormido: se le llama antes de abrir
  var PLAZO = 2 * 60 * 1000; // lo que se insiste antes de decir que no responde
  var PAUSA = 5000; // entre un intento y el siguiente

  var CSS = [
    ":host{all:initial}",
    ".circulo{position:fixed;right:20px;bottom:20px;z-index:2147483000;display:grid;place-items:center;width:60px;height:60px;padding:0;overflow:hidden;",
    "border:2px solid #fff;border-radius:50%;background:#18181b;color:#fff;font:700 18px system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 24px rgba(0,0,0,.3)}",
    ".circulo:focus-visible{outline:3px solid #fff;outline-offset:3px}",
    "img{display:block;width:100%;height:100%;object-fit:cover;background:#fff}",
    ".panel{position:fixed;right:16px;bottom:16px;z-index:2147483000;width:370px;height:580px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);",
    "overflow:hidden;border-radius:18px;background:#f4f4f5;box-shadow:0 20px 50px rgba(0,0,0,.28),0 0 0 1px #e4e4e7}",
    "iframe{display:block;width:100%;height:100%;border:0}",
    ".espera{position:absolute;inset:0;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:32px;",
    "text-align:center;background:#f4f4f5;color:#18181b;font:16px/1.45 system-ui,sans-serif}",
    ".espera p{margin:0}",
    ".espera .nota{font-size:14px;color:#52525b}",
    ".giro{width:34px;height:34px;border:3px solid #d4d4d8;border-top-color:#18181b;border-radius:50%;animation:giro .9s linear infinite}",
    "@keyframes giro{to{transform:rotate(1turn)}}",
    "@media (prefers-reduced-motion:reduce){.giro{animation:none}}",
    ".otra{color:#18181b;font-weight:600}",
    ".cerrar{position:absolute;top:8px;right:8px;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:none;color:#18181b;font:28px/1 system-ui,sans-serif;cursor:pointer}",
    ".cerrar:hover{background:#e4e4e7}",
    ".cerrar:focus-visible,.otra:focus-visible{outline:3px solid #18181b;outline-offset:2px}",
    "[hidden]{display:none!important}",
    "@media (max-width:480px){.panel{right:0;bottom:0;width:100vw;max-width:100vw;height:85vh;height:85dvh;max-height:none;border-radius:18px 18px 0 0}}",
  ].join("");

  function crear(etiqueta, clase, texto) {
    var nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto) nodo.textContent = texto;
    return nodo;
  }

  function empezar() {
    var host = crear("div");
    var root = host.attachShadow({ mode: "open" });
    var visto = 0; // cuándo respondió SYVEX por última vez
    var pidiendo = false;
    var limite = 0;
    var marco = null;

    var circulo = crear("button", "circulo");
    circulo.type = "button";
    circulo.title = "Preguntar o reservar";
    circulo.setAttribute("aria-haspopup", "dialog");
    // Primero el icono de la web; cuando SYVEX responde, el logo que subió el negocio.
    var icono = document.querySelector('link[rel~="icon"]');
    var logo = crear("img");
    logo.alt = "";
    if (icono) {
      logo.src = icono.href;
      circulo.appendChild(logo);
    } else {
      circulo.textContent = nombre.charAt(0).toUpperCase();
    }

    var panel = crear("div", "panel");
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    var espera = crear("div", "espera");
    var cerrar = crear("button", "cerrar", "×");
    cerrar.type = "button";
    cerrar.setAttribute("aria-label", "Cerrar el chat");
    var giro = crear("div", "giro");
    var aviso = crear("p");
    aviso.setAttribute("role", "status");
    var nota = crear("p", "nota", "La primera vez puede tardar hasta un minuto.");
    var otra = crear("a", "otra", "Abrir la página de reservas");
    otra.href = pagina;
    [cerrar, giro, aviso, nota, otra].forEach(function (nodo) {
      espera.appendChild(nodo);
    });
    panel.appendChild(espera);

    function nombrar() {
      circulo.setAttribute("aria-label", "Preguntar o reservar en " + nombre);
      panel.setAttribute("aria-label", "Reservas de " + nombre);
    }

    function pintar(sinRespuesta) {
      aviso.textContent = sinRespuesta ? "El chat no responde ahora." : "Abriendo el chat…";
      giro.hidden = sinRespuesta;
      nota.hidden = sinRespuesta;
      otra.hidden = !sinRespuesta;
    }

    function ponerLogo() {
      var real = new Image();
      real.onload = function () {
        logo.src = real.src;
        circulo.textContent = "";
        circulo.appendChild(logo);
      };
      real.src = api + "/logo";
    }

    function cargar() {
      if (marco) return;
      marco = crear("iframe");
      marco.title = "Reservas de " + nombre;
      marco.setAttribute("allow", "clipboard-write");
      marco.addEventListener("load", function () {
        espera.hidden = true;
        if (!panel.hidden) marco.focus();
      });
      marco.src = pagina + "?embed=1";
      panel.appendChild(marco);
    }

    function llamar() {
      if (pidiendo) return;
      pidiendo = true;
      limite = Date.now() + PLAZO;
      pintar(false);
      pedir();
    }

    // Mientras despierta, SYVEX contesta con errores: se insiste hasta que responda o se acabe el plazo.
    function pedir() {
      fetch(api + "/marca")
        .then(function (respuesta) {
          return respuesta.json();
        })
        .then(function (marca) {
          if (!marca || !marca.ok) throw new Error("SYVEX todavía no responde");
          pidiendo = false;
          if (!marca.enabled) return quitar();
          visto = Date.now();
          nombre = marca.name || nombre;
          nombrar();
          if (/^#[0-9a-f]{6}$/i.test(marca.color)) circulo.style.background = marca.color;
          ponerLogo();
          if (!panel.hidden) cargar();
        })
        .catch(function () {
          if (Date.now() < limite) return setTimeout(pedir, PAUSA);
          pidiendo = false;
          pintar(true);
        });
    }

    function abrir() {
      panel.hidden = false;
      circulo.hidden = true;
      if (!marco) {
        if (Date.now() - visto < VIGENTE) cargar();
        else llamar();
      }
      (espera.hidden ? marco : cerrar).focus();
    }

    function esconder() {
      panel.hidden = true;
      circulo.hidden = false;
      circulo.focus();
    }

    function alPedir(event) {
      event.preventDefault();
      abrir();
    }

    // El negocio apagó el chat: fuera el círculo, y «Reservar» vuelve a llevar a su página.
    function quitar() {
      var abierto = !panel.hidden;
      window.removeEventListener("syvex-asistente:abrir", alPedir);
      host.remove();
      if (abierto) location.assign(pagina);
    }

    circulo.addEventListener("click", abrir);
    cerrar.addEventListener("click", esconder);
    panel.addEventListener("keydown", function (event) {
      if (event.key === "Escape") esconder();
    });
    window.addEventListener("syvex-asistente:abrir", alPedir);
    window.addEventListener("message", function (event) {
      if (event.origin !== base || !marco || event.source !== marco.contentWindow) return;
      if (event.data && event.data.type === "syvex-asistente:cerrar") esconder();
    });

    var style = crear("style", "", CSS);
    nombrar();
    root.appendChild(style);
    root.appendChild(circulo);
    root.appendChild(panel);
    document.body.appendChild(host);
    llamar(); // de paso, despierta a SYVEX
  }

  if (document.body) empezar();
  else document.addEventListener("DOMContentLoaded", empezar);
})();
