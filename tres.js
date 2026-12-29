// Las tijeras y la máquina en 3D, modeladas aquí mismo (sin archivos de terceros).
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";

export function crearEscena(lienzo) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true });
  } catch {
    return null; // Sin 3D la web se ve igual, solo sin las piezas que se mueven.
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.z = 16;
  const sol = new THREE.DirectionalLight(0xffffff, 2.2);
  sol.position.set(-4, 6, 7);
  const borde = new THREE.DirectionalLight(0xffe2c4, 1.4);
  borde.position.set(6, -3, 2);
  scene.add(sol, borde);

  const medir = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  medir();
  addEventListener("resize", medir);

  /** Pone un objeto en un punto de la pantalla (píxeles), con un largo dado en píxeles. */
  const colocar = (obj, x, y, largo, giro) => {
    const alto = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const porPixel = alto / innerHeight;
    obj.position.set((x - innerWidth / 2) * porPixel, -(y - innerHeight / 2) * porPixel, 0);
    obj.scale.setScalar((largo * porPixel) / obj.userData.largo);
    if (giro) obj.rotation.set(giro[0], giro[1], giro[2], "ZYX");
  };
  return { scene, colocar, dibujar: () => renderer.render(scene, camera) };
}

const acero = () => new THREE.MeshPhysicalMaterial({ color: 0xdfe3e6, metalness: 1, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.25 });
const negro = () => new THREE.MeshPhysicalMaterial({ color: 0x090d12, metalness: 0.25, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12 });

function hoja(metal, esmalte) {
  const media = new THREE.Group();
  // La hoja: filo recto y lomo curvo que acaba en punta.
  const f = new THREE.Shape();
  f.moveTo(-0.28, -0.02);
  f.lineTo(2.85, 0.0);
  f.quadraticCurveTo(2.45, 0.2, 1.5, 0.33);
  f.quadraticCurveTo(0.7, 0.44, 0.16, 0.36);
  f.quadraticCurveTo(-0.3, 0.28, -0.28, -0.02);
  const cuchilla = new THREE.ExtrudeGeometry(f, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 4, curveSegments: 40 });
  cuchilla.translate(0, 0, -0.035);
  media.add(new THREE.Mesh(cuchilla, metal));
  // El brazo, que cruza al otro lado del tornillo, y su aro.
  const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(0.02, 0.12, 0), new THREE.Vector3(-0.5, 0.02, 0), new THREE.Vector3(-1.15, -0.32, 0), new THREE.Vector3(-1.62, -0.58, 0)]);
  media.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 48, 0.115, 16, false), metal));
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.13, 24, 72), esmalte);
  aro.position.set(-2.1, -0.8, 0);
  aro.scale.set(1.14, 0.94, 1);
  aro.rotation.z = 0.42;
  const vivo = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 12, 72), metal);
  vivo.position.copy(aro.position);
  vivo.position.z = 0.06;
  vivo.scale.copy(aro.scale);
  vivo.rotation.z = aro.rotation.z;
  const cuello = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), metal);
  cuello.position.set(-1.66, -0.6, 0);
  media.add(aro, vivo, cuello);
  return media;
}

export function tijeras() {
  const grupo = new THREE.Group();
  const metal = acero();
  const esmalte = negro();
  const a = hoja(metal, esmalte);
  const b = hoja(metal, esmalte);
  b.scale.y = -1;
  a.position.z = 0.055;
  b.position.z = -0.055;
  // El apoyo del dedo meñique, en un solo aro.
  const gancho = new THREE.CatmullRomCurve3([new THREE.Vector3(-2.52, -1.02, 0), new THREE.Vector3(-2.82, -1.28, 0), new THREE.Vector3(-2.98, -1.24, 0)]);
  a.add(new THREE.Mesh(new THREE.TubeGeometry(gancho, 24, 0.07, 12, false), metal));
  const tornillo = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 40), metal);
  tornillo.rotation.x = Math.PI / 2;
  const ranura = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.02), esmalte);
  ranura.position.z = 0.16;
  ranura.rotation.z = 0.6;
  grupo.add(a, b, tornillo, ranura);
  grupo.userData = {
    largo: 5.9,
    abrir: (angulo) => {
      a.rotation.z = angulo / 2;
      b.rotation.z = -angulo / 2;
    },
  };
  grupo.userData.abrir(0.4);
  return grupo;
}

function placa() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#f4f6f7";
  g.font = "800 68px 'TikTok Sans', system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("LA RAYA", 256, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function maquina() {
  const grupo = new THREE.Group();
  const metal = acero();
  const cuerpo = negro();
  const caja = (w, h, d, r, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 6, r), material);
    m.position.set(x, y, z);
    grupo.add(m);
    return m;
  };
  caja(1.5, 2.7, 0.88, 0.36, cuerpo, 0, -0.15, 0);
  caja(1.2, 1.2, 0.8, 0.3, cuerpo, 0, -1.6, 0);
  caja(1.56, 0.16, 0.94, 0.07, metal, 0, 0.98, 0);
  caja(1.38, 0.46, 0.56, 0.1, metal, 0, 1.36, 0.04);
  caja(1.42, 0.2, 0.2, 0.05, metal, 0, 1.64, 0.18);
  const diente = new THREE.BoxGeometry(0.032, 0.24, 0.07);
  for (let i = 0; i < 27; i++) {
    const d = new THREE.Mesh(diente, metal);
    d.position.set(-0.66 + i * 0.0508, 1.84, 0.21);
    grupo.add(d);
  }
  caja(0.16, 0.7, 0.3, 0.07, metal, 0.82, 0.45, 0).rotation.z = -0.22;
  caja(0.34, 0.6, 0.12, 0.05, metal, 0, -0.95, 0.47);
  caja(0.22, 0.28, 0.1, 0.04, new THREE.MeshPhysicalMaterial({ color: 0xf26a10, roughness: 0.35, clearcoat: 1 }), 0, -0.82, 0.53);
  for (let i = 0; i < 5; i++) caja(1.0, 0.045, 0.04, 0.02, metal, 0, -1.55 - i * 0.12, 0.41);
  const nombre = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: placa(), transparent: true }));
  nombre.position.set(0, 0.25, 0.446);
  grupo.add(nombre);
  const cable = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -2.15, 0), new THREE.Vector3(0.05, -2.7, 0), new THREE.Vector3(-0.45, -3.2, 0.1), new THREE.Vector3(-1.3, -3.25, 0), new THREE.Vector3(-2.2, -3.8, -0.2)]);
  grupo.add(new THREE.Mesh(new THREE.TubeGeometry(cable, 80, 0.09, 12, false), cuerpo));
  grupo.userData = { largo: 4.4 };
  return grupo;
}
