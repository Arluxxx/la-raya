// Copia propia de La Raya del botón de SYVEX (apps/public-web/public/asistente.js), hasta que allí se publique el redondo.
// El botón redondo del chat (con el logo del negocio) que se pega en su web:
//   <script src="https://tudominio.com/asistente.js" data-negocio="mi-negocio" defer></script>
// Pide el color y si está encendido; si está apagado no aparece nada. El chat se abre en un recuadro con la página de
// reservas. Sus estilos van aislados (shadow DOM): no tocan la web del negocio ni ella los toca.
// La web puede abrir el chat desde sus propios botones con el evento «syvex-asistente:abrir» (cancelable).
(function () {
  "use strict";
  var script = document.currentScript;
  if (!script) return;
  var slug = script.getAttribute("data-negocio") || "";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return;
  var base = "https://syvex-web.onrender.com";

  var CSS = [
    ":host{all:initial}",
    "button{position:fixed;right:20px;bottom:20px;z-index:2147483000;display:grid;place-items:center;width:60px;height:60px;padding:0;overflow:hidden;",
    "border:2px solid #fff;border-radius:50%;color:#fff;font:700 18px system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 24px rgba(0,0,0,.3)}",
    "button:focus-visible{outline:3px solid #fff;outline-offset:3px}",
    "img{display:block;width:100%;height:100%;object-fit:cover;background:#fff}",
    ".panel{position:fixed;right:16px;bottom:16px;z-index:2147483000;width:370px;height:580px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);",
    "overflow:hidden;border-radius:18px;background:#f4f4f5;box-shadow:0 20px 50px rgba(0,0,0,.28),0 0 0 1px #e4e4e7}",
    "iframe{display:block;width:100%;height:100%;border:0}",
    "[hidden]{display:none!important}",
    "@media (max-width:480px){.panel{right:0;bottom:0;width:100vw;max-width:100vw;height:85vh;height:85dvh;max-height:none;border-radius:18px 18px 0 0}}",
  ].join("");

  function start(brand) {
    var host = document.createElement("div");
    var root = host.attachShadow({ mode: "open" });
    var style = document.createElement("style");
    style.textContent = CSS;
    var button = document.createElement("button");
    button.type = "button";
    button.style.background = /^#[0-9a-f]{6}$/i.test(brand.color) ? brand.color : "#18181b";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", "Preguntar o reservar en " + brand.name);
    button.title = "Preguntar o reservar";
    // El logo del negocio; si no subió ninguno, sus iniciales.
    var logo = document.createElement("img");
    logo.alt = "";
    logo.onerror = function () {
      var words = String(brand.name).trim().split(/\s+/);
      button.textContent = words.slice(0, 2).map(function (word) { return word.charAt(0); }).join("").toUpperCase();
    };
    logo.src = base + "/api/reservas/" + slug + "/logo";
    button.appendChild(logo);
    var panel = document.createElement("div");
    panel.className = "panel";
    panel.hidden = true;
    var frame = null;

    function open() {
      if (!frame) {
        frame = document.createElement("iframe");
        frame.src = base + "/reservas/" + slug + "?embed=1";
        frame.title = "Reservas de " + brand.name;
        frame.setAttribute("allow", "clipboard-write");
        panel.appendChild(frame);
      }
      panel.hidden = false;
      button.hidden = true;
      frame.focus();
    }
    function close() {
      panel.hidden = true;
      button.hidden = false;
      button.focus();
    }

    button.addEventListener("click", open);
    window.addEventListener("syvex-asistente:abrir", function (event) {
      event.preventDefault();
      open();
    });
    window.addEventListener("message", function (event) {
      if (event.origin !== base || !frame || event.source !== frame.contentWindow) return;
      if (event.data && event.data.type === "syvex-asistente:cerrar") close();
    });
    root.appendChild(style);
    root.appendChild(button);
    root.appendChild(panel);
    document.body.appendChild(host);
  }

  function ready(run) {
    if (document.body) run();
    else document.addEventListener("DOMContentLoaded", run);
  }

  fetch(base + "/api/reservas/" + slug + "/marca")
    .then(function (response) {
      return response.json();
    })
    .then(function (brand) {
      if (brand && brand.ok && brand.enabled) ready(function () { start(brand); });
    })
    .catch(function () {});
})();
