// Datos INVENTADOS de la barbería de ejemplo. Nada de aquí es real y nada sale de este navegador.

export const SERVICIOS = [
  { id: "degradado", nombre: "Degradado", min: 45, precio: 35 },
  { id: "clasico", nombre: "Clásico con raya", min: 40, precio: 30 },
  { id: "pompadour", nombre: "Pompadour", min: 45, precio: 35 },
  { id: "crop", nombre: "Crop texturizado", min: 40, precio: 32 },
  { id: "atras", nombre: "Hacia atrás", min: 40, precio: 32 },
  { id: "rizos", nombre: "Corte para rizos", min: 45, precio: 35 },
  { id: "rapado", nombre: "Rapado", min: 20, precio: 20 },
  { id: "largo", nombre: "Corte largo", min: 50, precio: 40 },
  { id: "barba", nombre: "Barba con navaja", min: 25, precio: 22 },
  { id: "combo", nombre: "Corte y barba", min: 60, precio: 50 },
  { id: "nino", nombre: "Corte de niño", min: 30, precio: 25 },
];

export const EXTRAS = [
  { id: "barba", nombre: "Arreglo de barba", min: 15, precio: 15 },
  { id: "toalla", nombre: "Toalla caliente", min: 5, precio: 8 },
  { id: "lavado", nombre: "Lavado", min: 10, precio: 6 },
  { id: "diseno", nombre: "Línea o diseño", min: 10, precio: 10 },
  { id: "mascarilla", nombre: "Mascarilla negra", min: 15, precio: 12 },
];

/* Los cortes que se pueden probar en el personaje. Barras de 1 a 5. */
export const CORTES = [
  { id: "degradado", nombre: "Degradado", linea: "Corto a los lados, se va apagando.", cuidado: 4, peinado: 2, cada: "cada 2 semanas" },
  { id: "clasico", nombre: "Clásico", linea: "De lado, con su raya marcada.", cuidado: 3, peinado: 3, cada: "cada 3 semanas" },
  { id: "pompadour", nombre: "Pompadour", linea: "Volumen arriba, hacia atrás.", cuidado: 4, peinado: 5, cada: "cada 3 semanas" },
  { id: "crop", nombre: "Crop", linea: "Corto y con textura, al frente.", cuidado: 2, peinado: 1, cada: "cada 3 semanas" },
  { id: "atras", nombre: "Hacia atrás", linea: "Liso, peinado con brillo.", cuidado: 3, peinado: 4, cada: "cada 4 semanas" },
  { id: "rizos", nombre: "Rizos", linea: "Forma al rizo sin perderlo.", cuidado: 3, peinado: 2, cada: "cada 4 semanas" },
  { id: "rapado", nombre: "Rapado", linea: "Todo a la misma medida.", cuidado: 1, peinado: 1, cada: "cada 2 semanas" },
  { id: "largo", nombre: "Largo", linea: "Puntas, capas y caída.", cuidado: 4, peinado: 3, cada: "cada 8 semanas" },
];

export const BARBAS = [
  { id: "ninguna", nombre: "Sin barba" },
  { id: "sombra", nombre: "De 3 días" },
  { id: "corta", nombre: "Corta" },
  { id: "completa", nombre: "Completa" },
  { id: "bigote", nombre: "Bigote" },
  { id: "candado", nombre: "Candado" },
];

export const COLORES = [
  { id: "negro", nombre: "Negro", hex: "#17100c" },
  { id: "oscuro", nombre: "Castaño oscuro", hex: "#2b1c12" },
  { id: "castano", nombre: "Castaño", hex: "#4e311d" },
  { id: "cobrizo", nombre: "Cobrizo", hex: "#7c3a1d" },
  { id: "rubio", nombre: "Rubio", hex: "#b48f55" },
  { id: "platino", nombre: "Platino", hex: "#d6c7a6" },
  { id: "canoso", nombre: "Canoso", hex: "#97979a" },
];

export const BARBEROS = [
  { id: "marco", nombre: "Marco", hace: "Clásicos y la raya más derecha" },
  { id: "diego", nombre: "Diego", hace: "Degradados desde cero" },
  { id: "kevin", nombre: "Kevin", hace: "Barba, toalla caliente y navaja" },
  { id: "lucia", nombre: "Lucía", hace: "Rizos, color y cortes largos" },
];

export const servicio = (id) => SERVICIOS.find((s) => s.id === id) ?? null;
export const barbero = (id) => BARBEROS.find((b) => b.id === id) ?? null;
export const corte = (id) => CORTES.find((c) => c.id === id) ?? null;
export const barbaDe = (id) => BARBAS.find((b) => b.id === id) ?? null;
export const color = (id) => COLORES.find((c) => c.id === id) ?? null;
export const soles = (n) => `S/ ${n}`;

/** Precio y duración de un servicio con sus añadidos. */
export function total(idServicio, extras = []) {
  const s = servicio(idServicio);
  const añadidos = EXTRAS.filter((e) => extras.includes(e.id));
  return {
    precio: (s?.precio ?? 0) + añadidos.reduce((t, e) => t + e.precio, 0),
    min: (s?.min ?? 0) + añadidos.reduce((t, e) => t + e.min, 0),
    añadidos,
  };
}

export const ABRE = 10 * 60;
export const CIERRA = 20 * 60;
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];

/** La hora de Lima (UTC-5), esté donde esté quien mira. */
export function ahora() {
  const d = new Date(Date.now() - 5 * 3600e3);
  return { fecha: d.toISOString().slice(0, 10), minutos: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export function abierto() {
  const { minutos } = ahora();
  if (minutos < ABRE) return "Hoy abrimos a las 10 am";
  if (minutos < CIERRA) return "Abierto ahora";
  return "Cerrado hasta mañana";
}

export const hora12 = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

export function fechaCorta(fecha) {
  const hoy = ahora().fecha;
  const d = new Date(`${fecha}T12:00:00Z`);
  const texto = `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`;
  const dif = Math.round((d - new Date(`${hoy}T12:00:00Z`)) / 864e5);
  return dif === 0 ? "Hoy" : dif === 1 ? "Mañana" : texto;
}

export function dias(n = 7) {
  const base = new Date(`${ahora().fecha}T12:00:00Z`);
  return Array.from({ length: n }, (_, i) => {
    const fecha = new Date(base.getTime() + i * 864e5).toISOString().slice(0, 10);
    return { fecha, texto: fechaCorta(fecha) };
  });
}

const revuelto = (texto) => [...texto].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Turnos de media hora. Algunos salen ocupados para que se vea como una agenda de verdad. */
export function horarios(fecha, id, sinContar) {
  const { fecha: hoy, minutos } = ahora();
  const mias = estado()
    .reservas.filter((r) => r.fecha === fecha && r.barbero === id && r.id !== sinContar)
    .map((r) => r.hora);
  const lista = [];
  for (let m = ABRE; m <= CIERRA - 30; m += 30) {
    const hora = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    const pasado = fecha === hoy && m <= minutos + 10;
    const ocupado = revuelto(`${fecha}${id}${hora}`) % 4 === 0 || mias.includes(hora);
    lista.push({ hora, libre: !pasado && !ocupado, pasado });
  }
  return lista;
}

export function proximoLibre(id) {
  for (const dia of dias(7)) {
    const turno = horarios(dia.fecha, id).find((t) => t.libre);
    if (turno) return { ...turno, fecha: dia.fecha, texto: `${dia.texto === "Hoy" ? "hoy" : dia.texto.toLowerCase()}, ${hora12(turno.hora)}` };
  }
  return null;
}

export function primerTurno() {
  return (
    BARBEROS.map((b) => {
      const t = proximoLibre(b.id);
      return t && { ...t, nombre: b.nombre, id: b.id };
    })
      .filter(Boolean)
      .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora))[0] ?? null
  );
}

/** Citas de ejemplo para los días que vienen (inventadas), para que la semana no salga vacía. */
export const SEMANA_EJEMPLO = [0, 5, 3, 4, 6, 7, 2];

/** Lo que ya tendría en la agenda el dueño (inventado). */
export const AGENDA_EJEMPLO = [
  { id: "e1", hora: "10:00", nombre: "Jorge H.", servicio: "degradado", barbero: "diego", estado: "atendida", estilo: { corte: "degradado", barba: "ninguna", color: "negro" } },
  { id: "e2", hora: "11:30", nombre: "Renzo P.", servicio: "combo", barbero: "kevin", estado: "confirmada", estilo: { corte: "crop", barba: "completa", color: "oscuro" } },
  { id: "e3", hora: "13:00", nombre: "Ana V.", servicio: "rizos", barbero: "lucia", estado: "por confirmar" },
  { id: "e4", hora: "16:30", nombre: "Luis Q.", servicio: "clasico", barbero: "marco", estado: "por confirmar", estilo: { corte: "clasico", barba: "corta", color: "castano" } },
];

const CLAVE = "laraya-maqueta";
const vacio = () => ({ reservas: [], usuario: null, confirmadas: [], atendidas: [], sinCita: [], estilos: [], miEstilo: null, paleta: "grafito" });

export function estado() {
  try {
    return { ...vacio(), ...JSON.parse(localStorage.getItem(CLAVE) ?? "{}") };
  } catch {
    return vacio();
  }
}

export function guardar(cambios) {
  const nuevo = { ...estado(), ...cambios };
  try {
    localStorage.setItem(CLAVE, JSON.stringify(nuevo));
  } catch {
    // Sin almacenamiento (modo privado): la maqueta sigue, sin recordar nada.
  }
  return nuevo;
}
