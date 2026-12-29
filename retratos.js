// Retratos dibujados de los barberos.
import { cabeza } from "./cabeza.js";

export const RETRATOS = {
  marco: { pelo: "clasico", barba: true, piel: "#d9956a", tinte: "#171012" },
  diego: { pelo: "degradado", barba: false, piel: "#a86c46", tinte: "#120c0a" },
  kevin: { pelo: "rapado", barba: true, piel: "#e8ad84", tinte: "#4a2d1c" },
  lucia: { pelo: "bob", barba: false, piel: "#c8875c", tinte: "#1b0f16" },
};

export function retrato(id, clase = "") {
  const r = RETRATOS[id];
  return `<span class="retrato-dibujo" style="--piel:${r.piel};--pelo:${r.tinte}">${cabeza({ pelo: r.pelo, barba: r.barba, clase })}</span>`;
}
