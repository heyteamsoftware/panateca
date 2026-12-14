/* Panateca · plano 3D interactivo de la cafetería.
   Reconstrucción a partir de la planta y los renders del proyecto (Carpintería y Mueble).
   Medidas aproximadas en metros: sala de 8 × 6 m. */
import * as THREE from '../lib/three.module.min.js';
import { OrbitControls } from '../lib/OrbitControls.js';

const visor = document.querySelector('[data-visor]');
if (visor) init().catch((e) => { console.warn('Plano 3D no disponible:', e); fallback(); });

const PUNTOS = [
  { id: 'barra', t: 'La barra', q: 'Carpintería y Mueble · Fabricación y Montaje', p: [-1.75, 1.25, 0.2],
    d: 'Diseñada en el aula y fabricada en el taller: frente blanco con molduras y una encimera gruesa de madera. Fabricación y Montaje la niveló y la dejó lista para el servicio.' },
  { id: 'obrador', t: 'Zona de trabajo y café', q: 'Panadería y Pastelería · IFC+21 Restaurante y Bar', p: [-3.55, 1.35, 0.9],
    d: 'Encimera, fregadero, cafetera y balanza. Aquí se prepara el café y se presentan los productos que llegan cada mañana del obrador.' },
  { id: 'expositor', t: 'Expositor de pan', q: 'Fabricación y Montaje · Carpintería y Mueble', p: [-0.85, 2.0, -2.45],
    d: 'Estructura metálica con cajas de madera inclinadas para mostrar el pan. Metal y madera: dos talleres en una misma pieza.' },
  { id: 'arcos', t: 'Estantería de arcos', q: 'Carpintería y Mueble', p: [-3.6, 2.15, -1.9],
    d: 'Los arcos que ya aparecían en la maqueta: baldas para cestas, bandejas y bollería a la vista de la clientela.' },
  { id: 'sala', t: 'La sala', q: 'IFC+21 Restaurante y Bar · Integración Social', p: [2.55, 1.2, -0.4],
    d: 'Barra corrida, taburetes y un banco con mesitas. El alumnado del IFC+21 recibe y atiende; Integración Social prepara los apoyos visuales que les dan autonomía.' },
  { id: 'pantalla', t: 'Pantalla y cartelería', q: 'Todo el equipo', p: [3.85, 2.05, -1.0],
    d: 'Carta, productos y avisos del día. Cartelería con iconos sencillos para que cualquiera pueda entenderla de un vistazo.' },
];

const VISTAS = {
  aerea: { pos: [5.6, 9.2, 8.6], target: [0, 0.4, 0] },
  puerta: { pos: [3.1, 1.65, 2.5], target: [-2.2, 1.0, -0.8] },
  barra: { pos: [-3.05, 1.62, 2.55], target: [2.2, 0.9, -1.4] },
};

const C = {
  hueso: 0xF7F2E8, lino: 0xE3D2B4, oliva: 0x5C6B2E, salvia: 0xAFB89A, amarillo: 0xF4B21B, pared: 0xF1DFA3,
  teja: 0xB8461F, marron: 0x4A2812, blanco: 0xF6F3EC, negro: 0x2A2522, metal: 0xB9BCC0,
};

function fallback() {
  visor.querySelector('[data-carga]')?.remove();
  buildList(null);
}

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

async function init() {
  if (!hasWebGL()) throw new Error('sin WebGL');
  try { await Promise.all([document.fonts.load('600 80px Montserrat'), document.fonts.load('600 80px Caveat')]); } catch { /* fuentes del sistema */ }

  const lienzo = visor.querySelector('[data-lienzo]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.domElement.setAttribute('aria-label', 'Plano 3D de Panateca. Usa los botones de vista y la lista de puntos para recorrerlo.');
  renderer.domElement.setAttribute('role', 'img');
  lienzo.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(...VISTAS.aerea.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...VISTAS.aerea.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.2;
  controls.maxDistance = 18;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.autoRotate = !reduce;
  controls.autoRotateSpeed = 0.55;
  controls.enablePan = true;
  controls.screenSpacePanning = true;

  // Luz cálida de mañana
  scene.add(new THREE.HemisphereLight(0xFFF6E6, 0xC9B48F, 1.25));
  const sol = new THREE.DirectionalLight(0xFFE9C4, 2.2);
  sol.position.set(4, 9, 6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  sol.shadow.bias = -0.0004;
  sol.shadow.radius = 4;
  scene.add(sol);
  const interior = new THREE.PointLight(0xFFD9A0, 6, 9, 1.6);
  interior.position.set(-1, 2.5, 0);
  scene.add(interior);

  const room = buildRoom(renderer);
  scene.add(room.group);

  // Sombra suave bajo la sala
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(7.5, 48), new THREE.MeshBasicMaterial({ map: radialTex(), transparent: true, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = -0.16; sombra.scale.set(1, 0.8, 1);
  scene.add(sombra);

  // Puntos HTML sobre el lienzo
  const pins = PUNTOS.map((p, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pin'; b.textContent = String(i + 1);
    b.setAttribute('aria-label', `${i + 1}. ${p.t}`);
    b.addEventListener('click', () => select(i, true));
    lienzo.appendChild(b);
    return { el: b, v: new THREE.Vector3(...p.p) };
  });
  const { select } = buildList((i, fly) => {
    pins.forEach((pin, j) => pin.el.classList.toggle('is-on', j === i));
    if (fly) {
      const t = new THREE.Vector3(...PUNTOS[i].p);
      const dir = camera.position.clone().sub(controls.target).normalize();
      const dist = Math.min(Math.max(camera.position.distanceTo(controls.target) * 0.75, 4.5), 7.5);
      const pos = t.clone().add(dir.multiplyScalar(dist));
      pos.y = Math.max(pos.y, 2.6);
      flyTo(pos, t);
    }
  });

  // Vistas y giro
  const girar = visor.querySelector('[data-girar]');
  const setGiro = (on) => { controls.autoRotate = on; girar?.setAttribute('aria-pressed', String(on)); };
  setGiro(!reduce);
  girar?.addEventListener('click', () => setGiro(!controls.autoRotate));
  visor.querySelectorAll('[data-vista]').forEach((b) => b.addEventListener('click', () => {
    visor.querySelectorAll('[data-vista]').forEach((x) => x.classList.toggle('is-on', x === b));
    const v = VISTAS[b.dataset.vista];
    if (b.dataset.vista !== 'aerea') setGiro(false);
    flyTo(new THREE.Vector3(...v.pos), new THREE.Vector3(...v.target));
    document.dispatchEvent(new CustomEvent('panateca:evento', { detail: 'plano-3d' }));
  }));
  controls.addEventListener('start', () => { setGiro(false); anim = null; });

  // Animación suave de cámara
  let anim = null;
  function flyTo(pos, target) {
    anim = { t: 0, p0: camera.position.clone(), p1: pos, q0: controls.target.clone(), q1: target, dur: reduce ? 1 : 70 };
  }

  // Tamaño
  const resize = () => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1.1 ? 50 : 38;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(lienzo);
  resize();

  // Solo se dibuja si el visor está en pantalla
  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { rootMargin: '100px' }).observe(lienzo);

  const tmp = new THREE.Vector3();
  const camLocal = new THREE.Vector3();
  function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    if (anim) {
      anim.t++;
      const k = ease(Math.min(anim.t / anim.dur, 1));
      camera.position.lerpVectors(anim.p0, anim.p1, k);
      controls.target.lerpVectors(anim.q0, anim.q1, k);
      if (anim.t >= anim.dur) anim = null;
    }
    controls.update();
    // casa de muñecas: se ocultan las paredes que quedan entre la cámara y la sala
    camLocal.copy(camera.position);
    room.walls.forEach((w) => {
      const out = camLocal.clone().sub(w.center).dot(w.normal) > 0.05;
      w.obj.visible = !out;
    });
    renderer.render(scene, camera);
    const W = lienzo.clientWidth, H = lienzo.clientHeight;
    pins.forEach((pin) => {
      tmp.copy(pin.v).project(camera);
      const behind = tmp.z > 1;
      pin.el.style.display = behind ? 'none' : '';
      pin.el.style.transform = `translate(${((tmp.x + 1) / 2) * W - 13}px, ${((1 - tmp.y) / 2) * H - 13}px)`;
    });
  }
  loop();
  visor.classList.add('is-3d');
}

/* ---------- Lista de puntos y ficha ---------- */
function buildList(onSelect) {
  const ol = visor.querySelector('[data-puntos]');
  const ficha = visor.querySelector('[data-ficha]');
  ol.innerHTML = '';
  const btns = PUNTOS.map((p, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span class="num">${i + 1}</span><span></span>`;
    b.lastChild.textContent = p.t;
    b.addEventListener('click', () => select(i, true));
    li.appendChild(b); ol.appendChild(li);
    return b;
  });
  function select(i, fly) {
    const p = PUNTOS[i];
    btns.forEach((b, j) => b.classList.toggle('is-on', j === i));
    ficha.innerHTML = '<h4></h4><p class="quien"></p><p></p>';
    ficha.children[0].textContent = `${i + 1}. ${p.t}`;
    ficha.children[1].textContent = p.q;
    ficha.children[2].textContent = p.d;
    onSelect?.(i, fly);
  }
  return { select };
}

/* ---------- Construcción de la sala ---------- */
function buildRoom(renderer) {
  const g = new THREE.Group();
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
  const box = (w, h, d, m, x, y, z, parent = g, cast = true) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true; parent.add(b); return b;
  };
  const W = 8, D = 6, H = 2.7, T = 0.16; // ancho, fondo, alto, grosor muro
  const maderaTex = woodTex(aniso, 1);
  const madera = mat(0xffffff, { map: maderaTex, roughness: 0.6 });
  const maderaOsc = mat(0x8a5a2e, { map: woodTex(aniso, 0.6), roughness: 0.55 });
  const blanco = mat(C.blanco, { roughness: 0.85 });
  const pared = mat(C.pared, { roughness: 0.95 });
  const salvia = mat(C.salvia, { roughness: 0.95 });
  const negro = mat(C.negro, { roughness: 0.5, metalness: 0.4 });
  const metal = mat(C.metal, { roughness: 0.3, metalness: 0.8 });
  const vidrio = new THREE.MeshStandardMaterial({ color: 0xdfeff5, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false });

  // Suelo de tarima
  const suelo = new THREE.Mesh(new THREE.BoxGeometry(W + T * 2, 0.14, D + T * 2), mat(0xffffff, { map: floorTex(aniso), roughness: 0.7 }));
  suelo.position.y = -0.07; suelo.receiveShadow = true; g.add(suelo);

  // Muros (con huecos de ventana) — cada muro es un grupo que se oculta si tapa la vista
  const walls = [];
  const wall = (name, cx, cz, len, rotY, normal, holes, m = pared) => {
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz); grp.rotation.y = rotY;
    // tramos macizos alrededor de los huecos [x0, x1, y0, y1] en coordenadas locales (x de -len/2 a len/2)
    const cuts = [-len / 2, ...holes.flatMap((h) => [h[0], h[1]]), len / 2];
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i], b = cuts[i + 1];
      if (b - a > 0.01) box(b - a, H, T, m, (a + b) / 2, H / 2, 0, grp);
    }
    holes.forEach(([a, b, y0, y1]) => {
      if (y0 > 0.01) box(b - a, y0, T, m, (a + b) / 2, y0 / 2, 0, grp);
      box(b - a, H - y1, T, m, (a + b) / 2, (H + y1) / 2, 0, grp);
      // marco y cristal
      if (y0 > 0.01) box(b - a, 0.05, T + 0.04, negro, (a + b) / 2, y0, 0, grp);
      box(b - a, 0.05, T + 0.04, negro, (a + b) / 2, y1, 0, grp);
      const n = y0 > 0.01 ? Math.max(1, Math.round((b - a) / 1.3)) : 1;
      for (let k = 0; k <= n; k++) box(0.05, y1 - y0, T + 0.04, negro, a + ((b - a) * k) / n, (y0 + y1) / 2, 0, grp);
      if (y0 > 0.01) box(b - a, y1 - y0, 0.02, vidrio, (a + b) / 2, (y0 + y1) / 2, 0, grp, false).receiveShadow = false;
    });
    // zócalo de molduras blancas (lado interior)
    const inner = T / 2 + 0.01;
    const zocalo = new THREE.Group(); grp.add(zocalo);
    let x = -len / 2 + 0.15;
    while (x + 0.7 < len / 2) {
      const inHole = holes.some(([a, b, y0]) => x + 0.7 > a && x < b && y0 < 1.0);
      if (!inHole) moldura(zocalo, x + 0.35, 0.52, inner, 0.58, 0.72, blanco);
      x += 0.82;
    }
    const bajos = holes.filter((h) => h[2] < 1.03).sort((a, b) => a[0] - b[0]);
    const tramos = [-len / 2, ...bajos.flatMap((h) => [h[0], h[1]]), len / 2];
    for (let i = 0; i < tramos.length; i += 2) {
      const a = tramos[i], b = tramos[i + 1];
      if (b - a > 0.01) box(b - a, 1.02, 0.02, blanco, (a + b) / 2, 0.51, inner - 0.005, grp, false);
    }
    box(len, 0.05, 0.05, blanco, 0, 1.03, inner + 0.01, grp, false);
    g.add(grp);
    walls.push({ name, obj: grp, center: new THREE.Vector3(cx, H / 2, cz), normal: new THREE.Vector3(...normal) });
    return grp;
  };
  // fondo (z = -D/2): ventanal a la izquierda y puerta a la derecha
  wall('fondo', 0, -D / 2 - T / 2, W + T * 2, 0, [0, 0, -1], [[-3.6, 0.5, 1.15, 2.35], [1.0, 1.95, 0, 2.15]]);
  // frente (z = +D/2): ventanal corrido
  wall('frente', 0, D / 2 + T / 2, W + T * 2, Math.PI, [0, 0, 1], [[-3.2, 1.8, 1.15, 2.35]]);
  // izquierda (x = -W/2): pared del obrador, en salvia
  wall('izq', -W / 2 - T / 2, 0, D, Math.PI / 2, [-1, 0, 0], [], salvia);
  // derecha (x = +W/2)
  wall('der', W / 2 + T / 2, 0, D, -Math.PI / 2, [1, 0, 0], []);

  // Puerta entreabierta
  const puerta = new THREE.Group();
  puerta.position.set(1.95, 0, -D / 2 + 0.02);
  box(0.93, 2.1, 0.05, mat(0xA9A49B, { roughness: 0.6 }), -0.47, 1.05, 0, puerta);
  box(0.04, 0.04, 0.16, metal, -0.85, 1.0, 0.06, puerta);
  puerta.rotation.y = 0.85;
  g.add(puerta);
  // Extintor
  const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 20), mat(0xC0262D, { roughness: 0.4 }));
  ext.position.set(2.5, 1.0, -D / 2 + 0.12); ext.castShadow = true; g.add(ext);

  /* --- Zona de trabajo junto a la pared del obrador (x ≈ -3.65) --- */
  const zx = -W / 2 + 0.33;
  box(0.62, 0.86, 4.6, blanco, zx, 0.43, -0.2);
  for (let z = -2.3; z < 2.0; z += 0.58) moldura(g, zx + 0.32, 0.44, 0, 0.46, 0.6, blanco, Math.PI / 2, z);
  box(0.68, 0.05, 4.65, madera, zx, 0.885, -0.2);
  // fregadero
  box(0.42, 0.02, 0.55, metal, zx, 0.915, 1.55);
  const grifo = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 24, Math.PI), metal);
  grifo.position.set(zx - 0.2, 1.02, 1.55); grifo.rotation.y = Math.PI / 2; g.add(grifo);
  // cafetera
  const caf = new THREE.Group(); caf.position.set(zx - 0.02, 0.91, 0.65);
  box(0.36, 0.42, 0.32, metal, 0, 0.21, 0, caf);
  box(0.38, 0.06, 0.34, negro, 0, 0.45, 0, caf);
  box(0.06, 0.06, 0.12, negro, 0.16, 0.18, 0.04, caf);
  g.add(caf);
  // balanza roja
  const bal = new THREE.Group(); bal.position.set(zx, 0.91, -0.35);
  box(0.2, 0.16, 0.2, mat(0xC7473A, { roughness: 0.45 }), 0, 0.08, 0, bal);
  const plato = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.04, 24), metal); plato.position.y = 0.2; bal.add(plato);
  g.add(bal);
  // campana de cristal con tarta
  const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.05, 0.14, 24), maderaOsc); pie.position.set(zx, 0.98, 0.05); pie.castShadow = true; g.add(pie);
  const tarta = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 24), mat(0xE8B46A)); tarta.position.set(zx, 1.09, 0.05); g.add(tarta);
  const cupula = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), vidrio); cupula.position.set(zx, 1.05, 0.05); g.add(cupula);

  // Estantería de arcos (dos módulos) junto al fondo
  arcos(g, -W / 2 + 0.26, -2.05, blanco, madera);
  // Baldas y pizarra en la pared del obrador
  box(0.25, 0.03, 1.6, negro, -W / 2 + 0.13, 1.55, -0.1);
  box(0.25, 0.03, 1.6, negro, -W / 2 + 0.13, 1.85, -0.1);
  cesta(g, -W / 2 + 0.16, 1.62, -0.5, maderaOsc);
  cesta(g, -W / 2 + 0.16, 1.92, 0.25, maderaOsc);
  const pizarra = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.82), new THREE.MeshStandardMaterial({ map: chalkTex(aniso), roughness: 0.9 }));
  pizarra.position.set(-W / 2 + 0.035, 1.75, 1.3); pizarra.rotation.y = Math.PI / 2; g.add(pizarra);
  box(0.03, 0.88, 1.31, maderaOsc, -W / 2 + 0.005, 1.75, 1.3);
  // Letras PANATECA
  const letras = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.36), new THREE.MeshStandardMaterial({ map: lettersTex(aniso), transparent: true, roughness: 0.6 }));
  letras.position.set(-W / 2 + 0.03, 2.4, 0.6); letras.rotation.y = Math.PI / 2; letras.castShadow = true; g.add(letras);
  // Cestas redondas de pan en la pared
  aro(g, -W / 2 + 0.1, 1.55, 2.35, 0.28, madera, mat(0xD9822B, { roughness: 0.5 }));
  aro(g, -W / 2 + 0.1, 1.95, 2.0, 0.18, madera, mat(0xD9822B, { roughness: 0.5 }));
  // Reloj
  const reloj = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 32), mat(0xFFFFFF, { map: clockTex(aniso) }));
  reloj.rotation.z = Math.PI / 2; reloj.rotation.y = 0; reloj.position.set(-W / 2 + 0.03, 2.25, 2.4); g.add(reloj);

  /* --- La barra (x ≈ -1.75) --- */
  const bx = -1.75;
  box(0.55, 1.0, 4.3, blanco, bx, 0.5, -0.15);
  for (let z = -2.05; z < 2.0; z += 0.62) moldura(g, bx + 0.28, 0.5, 0, 0.5, 0.74, blanco, Math.PI / 2, z);
  box(0.72, 0.09, 4.45, madera, bx - 0.02, 1.045, -0.15);
  // vitrina sobre la barra
  const vit = new THREE.Group(); vit.position.set(bx, 1.09, 0.95);
  box(0.5, 0.42, 0.75, vidrio, 0, 0.21, 0, vit, false);
  [[-0.25, -0.375], [0.25, -0.375], [-0.25, 0.375], [0.25, 0.375]].forEach(([x, z]) => box(0.025, 0.44, 0.025, negro, x, 0.22, z, vit));
  box(0.52, 0.02, 0.77, maderaOsc, 0, 0.005, 0, vit);
  for (let i = 0; i < 5; i++) bollo(vit, -0.12 + (i % 2) * 0.22, 0.05, -0.26 + i * 0.13);
  g.add(vit);
  // cuencos de madera
  const cuenco = (z) => { const c = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), maderaOsc); c.rotation.x = Math.PI; c.position.set(bx, 1.24, z); c.castShadow = true; g.add(c); };
  cuenco(-0.6); cuenco(-1.7);

  /* --- Expositor de pan (metal negro con cajas inclinadas) --- */
  const ex = new THREE.Group(); ex.position.set(-0.85, 0, -D / 2 + 0.42);
  [[-0.38, -0.25], [0.38, -0.25], [-0.38, 0.25], [0.38, 0.25]].forEach(([x, z]) => box(0.04, 1.85, 0.04, negro, x, 0.925, z, ex));
  for (let i = 0; i < 5; i++) {
    const c = new THREE.Group(); c.position.set(0, 0.32 + i * 0.33, 0.02); c.rotation.x = 0.35;
    box(0.72, 0.03, 0.42, mat(C.teja, { roughness: 0.7 }), 0, 0, 0, c);
    box(0.72, 0.12, 0.03, mat(C.teja, { roughness: 0.7 }), 0, 0.06, 0.2, c);
    for (let k = 0; k < 3; k++) barra(c, -0.22 + k * 0.22, 0.05, -0.02);
    ex.add(c);
  }
  g.add(ex);

  /* --- Sala: barra corrida en la pared derecha, taburetes, pantalla --- */
  const rx = W / 2 - 0.25;
  box(0.4, 0.06, 4.0, madera, rx, 1.04, -0.9);
  box(0.06, 1.0, 0.06, negro, rx, 0.5, -2.8);
  box(0.06, 1.0, 0.06, negro, rx, 0.5, 1.0);
  box(1.3, 0.06, 0.4, madera, W / 2 - 0.85, 1.04, -D / 2 + 0.25);
  [-2.0, -0.85, 0.3].forEach((z) => taburete(g, rx - 0.75, z, madera, maderaOsc));
  const tv = new THREE.Group(); tv.position.set(W / 2 - 0.04, 1.95, -1.0);
  box(0.05, 0.6, 1.0, negro, 0, 0, 0, tv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.54), new THREE.MeshBasicMaterial({ map: screenTex(aniso) }));
  scr.position.x = -0.03; scr.rotation.y = -Math.PI / 2; tv.add(scr);
  g.add(tv);

  // Banco con cojín amarillo y mesitas junto al ventanal delantero
  const bz = D / 2 - 0.32;
  box(2.6, 0.45, 0.5, blanco, 0.9, 0.225, bz);
  box(2.6, 0.1, 0.48, mat(C.amarillo, { roughness: 0.85 }), 0.9, 0.5, bz - 0.01);
  [0.2, 1.6].forEach((x) => mesita(g, x, bz - 0.55, blanco, metal));
  // taza en una mesita
  taza(g, 1.62, 0.78, bz - 0.55);

  // Planta
  maceta(g, 3.5, D / 2 - 0.45);
  maceta(g, -0.5, D / 2 - 0.35);

  return { group: g, walls };

  /* ---- piezas ---- */
  function moldura(parent, x, y, z, w, h, m, rotY = 0, zOff = 0) {
    const fr = new THREE.Group();
    const t = 0.025;
    box(w, t, t, m, 0, h / 2, 0, fr, false); box(w, t, t, m, 0, -h / 2, 0, fr, false);
    box(t, h, t, m, -w / 2, 0, 0, fr, false); box(t, h, t, m, w / 2, 0, 0, fr, false);
    if (rotY) { fr.rotation.y = rotY; fr.position.set(x, y, zOff); } else fr.position.set(x, y, z);
    parent.add(fr);
  }
  function arcos(parent, x, z, m, mad) {
    const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = Math.PI / 2;
    for (let i = 0; i < 2; i++) {
      const ox = -0.42 + i * 0.84;
      box(0.8, 0.05, 0.4, m, ox, 0.94, 0, grp);
      box(0.05, 1.6, 0.4, m, ox - 0.4, 1.7, 0, grp); box(0.05, 1.6, 0.4, m, ox + 0.4, 1.7, 0, grp);
      // arco
      const sh = new THREE.Shape();
      sh.moveTo(-0.4, 0); sh.lineTo(0.4, 0); sh.lineTo(0.4, 0.3); sh.lineTo(-0.4, 0.3); sh.lineTo(-0.4, 0);
      const hole = new THREE.Path(); hole.moveTo(-0.36, 0); hole.lineTo(-0.36, 0.05); hole.absarc(0, 0.05, 0.36, Math.PI, 0, true); hole.lineTo(0.36, 0); hole.lineTo(-0.36, 0);
      sh.holes.push(hole);
      const arc = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false, curveSegments: 20 }), m);
      arc.position.set(ox, 2.2, -0.2); arc.castShadow = true; grp.add(arc);
      for (let k = 0; k < 3; k++) {
        box(0.76, 0.025, 0.38, m, ox, 1.25 + k * 0.32, 0, grp);
        if (k !== 1) cesta(grp, ox, 1.27 + k * 0.32, 0, mad, 0.5);
      }
    }
    parent.add(grp);
  }
  function cesta(parent, x, y, z, m, w = 0.36) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2.4, 0.12, 20), m);
    c.position.set(x, y + 0.06, z); c.castShadow = true; parent.add(c);
  }
  function aro(parent, x, y, z, r, mad, pan) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 10, 40), mat(C.amarillo, { roughness: 0.5 }));
    ring.position.set(x, y, z); ring.rotation.y = Math.PI / 2; parent.add(ring);
    for (let i = -1; i <= 1; i++) {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, r * 1.2, 6, 12), pan);
      b.position.set(x + 0.06, y, z + i * r * 0.45); parent.add(b);
    }
  }
  function bollo(parent, x, y, z) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), mat(0xC9782E, { roughness: 0.55 }));
    b.scale.set(1.3, 0.7, 1); b.position.set(x, y, z); b.castShadow = true; parent.add(b);
  }
  function barra(parent, x, y, z) {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.28, 6, 12), mat(0xC77A31, { roughness: 0.55 }));
    b.rotation.x = Math.PI / 2; b.position.set(x, y, z); b.castShadow = true; parent.add(b);
  }
  function taburete(parent, x, z, mad, madOsc) {
    const t = new THREE.Group(); t.position.set(x, 0, z);
    const asiento = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 28), mad); asiento.position.y = 0.76; asiento.castShadow = true; t.add(asiento);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.78, 8), madOsc);
      leg.position.set(Math.cos(a) * 0.15, 0.37, Math.sin(a) * 0.15);
      leg.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); leg.castShadow = true; t.add(leg);
    }
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.015, 6, 24), madOsc); anillo.rotation.x = Math.PI / 2; anillo.position.y = 0.28; t.add(anillo);
    parent.add(t);
  }
  function mesita(parent, x, z, m, met) {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 32), m); top.position.set(x, 0.74, z); top.castShadow = true; parent.add(top);
    const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.74, 10), met); pata.position.set(x, 0.37, z); pata.castShadow = true; parent.add(pata);
  }
  function taza(parent, x, y, z) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.08, 20), mat(0xFFFFFF, { roughness: 0.3 })); c.position.set(x, y + 0.04, z); c.castShadow = true; parent.add(c);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 24), mat(0xFFFFFF, { roughness: 0.3 })); p.position.set(x, y, z); parent.add(p);
  }
  function maceta(parent, x, z) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.32, 20), mat(C.teja, { roughness: 0.8 })); m.position.set(x, 0.16, z); m.castShadow = true; parent.add(m);
    const hoja = mat(C.oliva, { roughness: 0.8 });
    for (let i = 0; i < 7; i++) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), hoja);
      const a = i * 0.9;
      l.scale.set(0.6, 1.6, 0.35); l.position.set(x + Math.cos(a) * 0.09, 0.5 + (i % 3) * 0.08, z + Math.sin(a) * 0.09);
      l.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5); l.castShadow = true; parent.add(l);
    }
  }
}

/* ---------- Texturas dibujadas en canvas ---------- */
function canvasTex(w, h, draw, aniso, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso || 1;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
function floorTex(aniso) {
  return canvasTex(1024, 1024, (x, w, h) => {
    const plankH = 64, cols = ['#D9BF98', '#D2B48A', '#DEC6A2', '#CFB088', '#D6BB93'];
    for (let r = 0; r < h / plankH; r++) {
      let xo = -((r * 173) % 400);
      while (xo < w) {
        const len = 260 + ((r * 97 + xo) % 180);
        x.fillStyle = cols[(r + Math.abs(xo)) % cols.length];
        x.fillRect(xo, r * plankH, len, plankH);
        x.strokeStyle = 'rgba(120,85,50,.10)'; x.lineWidth = 1;
        for (let k = 0; k < 5; k++) { x.beginPath(); const yy = r * plankH + 8 + k * 11; x.moveTo(xo, yy); x.bezierCurveTo(xo + len * 0.3, yy + 4, xo + len * 0.6, yy - 4, xo + len, yy); x.stroke(); }
        x.fillStyle = 'rgba(90,60,30,.25)'; x.fillRect(xo, r * plankH, 2, plankH);
        xo += len;
      }
      x.fillStyle = 'rgba(90,60,30,.22)'; x.fillRect(0, r * plankH, w, 2);
    }
  }, aniso, [2.2, 2.2]);
}
function woodTex(aniso, tone) {
  return canvasTex(512, 128, (x, w, h) => {
    const l = (v) => Math.round(v * tone);
    x.fillStyle = `rgb(${l(214)},${l(168)},${l(112)})`; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      x.strokeStyle = `rgba(${l(150)},${l(95)},${l(45)},${0.12 + (i % 4) * 0.05})`; x.lineWidth = 1 + (i % 3);
      const y = (i / 26) * h + 2; x.beginPath(); x.moveTo(0, y);
      x.bezierCurveTo(w * 0.3, y + 6 * Math.sin(i), w * 0.7, y - 6 * Math.cos(i), w, y); x.stroke();
    }
  }, aniso, [2, 1]);
}
function chalkTex(aniso) {
  return canvasTex(640, 420, (x, w, h) => {
    x.fillStyle = '#34322F'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 400; i++) x.fillRect(Math.random() * w, Math.random() * h, 2, 1);
    x.fillStyle = '#F3EFE6'; x.textAlign = 'center';
    x.font = '600 62px Caveat, cursive';
    x.fillText('FP Básica de', w / 2, 110); x.fillText('Panadería', w / 2, 185); x.fillText('y Pastelería', w / 2, 260);
    x.font = '500 26px Montserrat, sans-serif'; x.fillStyle = 'rgba(243,239,230,.8)';
    x.fillText('CIFP TONY GALLARDO · TU FUTURO PROFESIONAL', w / 2, 340);
  }, aniso);
}
function lettersTex(aniso) {
  return canvasTex(2048, 240, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#3F2A1C'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '600 190px Montserrat, sans-serif';
    const L = 'PANATECA'.split('');
    L.forEach((ch, i) => x.fillText(ch, (i + 0.5) * (w / L.length), h / 2 + 8));
  }, aniso);
}
function clockTex(aniso) {
  return canvasTex(256, 256, (x, w) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, w);
    x.strokeStyle = '#999'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 120, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = '#333'; x.lineWidth = 6;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; x.beginPath(); x.moveTo(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95); x.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108); x.stroke(); }
    x.lineWidth = 8; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 60); x.stroke();
    x.lineWidth = 5; x.beginPath(); x.moveTo(128, 128); x.lineTo(185, 150); x.stroke();
  }, aniso);
}
function screenTex(aniso) {
  return canvasTex(512, 294, (x, w, h) => {
    x.fillStyle = '#F7F2E8'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 32) { x.fillStyle = '#F4B21B'; x.fillRect(i, 0, 16, 22); }
    x.fillStyle = '#4A2812'; x.textAlign = 'center';
    x.font = 'italic 600 54px "Cormorant Garamond", serif'; x.fillText('Panateca', w / 2, 112);
    x.font = '600 20px Montserrat, sans-serif'; x.fillStyle = '#5C6B2E';
    x.fillText('CAFÉ  ·  PAN  ·  BOLLERÍA', w / 2, 160);
    x.font = '500 20px Montserrat, sans-serif'; x.fillStyle = '#B8461F';
    x.fillText('Desayuno exprés · 2,00 €', w / 2, 210);
    x.fillText('Desayuno dulce · 2,50 €', w / 2, 245);
  }, aniso);
}
function radialTex() {
  return canvasTex(256, 256, (x) => {
    const gr = x.createRadialGradient(128, 128, 20, 128, 128, 128);
    gr.addColorStop(0, 'rgba(74,40,18,.28)'); gr.addColorStop(1, 'rgba(74,40,18,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  });
}
function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
