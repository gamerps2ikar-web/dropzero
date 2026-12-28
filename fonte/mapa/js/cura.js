// Kit e inalador na mão de quem está se curando, a faixa que vai enrolando no braço, e a névoa (do inalador e do gelo que acabou de abrir).
const T = window.THREE, { min, max, random, PI, sin, cos } = Math;
const pecas = l => { // junta caixas e tubos coloridos numa geometria só
  const pos = [], nor = [], cor = [], c = new T.Color(); for (const [g0, hex] of l) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); c.set(hex); for (let i = 0; i < g.attributes.position.count; i++) cor.push(c.r, c.g, c.b); }
  const g = new T.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', cor]]) g.setAttribute(n, new T.Float32BufferAttribute(a, 3)); return g; };
const cx = (x, y, z, w, h, d) => new T.BoxGeometry(w, h, d).translate(x, y, z), tubo = (r, R, h, x, y, z, deita = 0) => new T.CylinderGeometry(r, R, h, 12).rotateX(deita).translate(x, y, z);
const FORMA = {
  // o bocal aponta para trás (-z), para o rosto dele
  inala: () => pecas([[tubo(.026, .024, .085, 0, .012, 0), '#2f8fff'], [tubo(.019, .019, .040, 0, .070, 0), '#f1f5fa'], [tubo(.021, .021, .008, 0, .090, 0), '#ff8a1f'], [tubo(.021, .019, .052, 0, -.020, -.036, PI / 2), '#2f8fff'], [tubo(.022, .022, .010, 0, -.020, -.062, PI / 2), '#f1f5fa'], [cx(0, .014, .026, .022, .034, .004), '#ffffff']]),
  // maleta aberta na palma da mão: a tampa fica de pé do lado de fora
  kit: () => pecas([[cx(0, .030, 0, .190, .058, .125), '#f4f6f8'], [cx(0, .030, 0, .194, .012, .129), '#c9ced6'], [cx(0, .060, 0, .170, .004, .105), '#2c8f55'], [cx(0, .108, .066, .190, .100, .012), '#f4f6f8'], [cx(0, .108, .0735, .064, .020, .003), '#1fae5b'], [cx(0, .108, .0735, .020, .064, .003), '#1fae5b'], [tubo(.018, .018, .050, -.045, .070, .010), '#ffffff'], [tubo(.012, .012, .060, .010, .072, -.015), '#ff8a1f'], [tubo(.014, .014, .044, .052, .070, .015), '#7fd4fa']]),
  faixa: () => pecas([[tubo(.056, .060, .030, 0, -.030, 0), '#ffffff'], [tubo(.052, .055, .030, 0, 0, 0), '#e3e9ef'], [tubo(.048, .051, .030, 0, .030, 0), '#ffffff']]),
};
let G = null, M = null;
export const criarItens = () => { G ||= Object.fromEntries(Object.entries(FORMA).map(([k, f]) => [k, f()])); M ||= new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: .12 }); const g = new T.Group(); for (const k of ['inala', 'kit', 'faixa']) { const m = g[k] = new T.Mesh(G[k], M); m.visible = false; m.castShadow = true; g.add(m); } return g; };

// ---- névoa: bolinhas macias que crescem e somem. Uma chamada de desenho para todas, e nenhuma quando não tem ---
const QUANTAS = 56, bolas = Array.from({ length: QUANTAS }, () => ({ p: new T.Vector3(), v: new T.Vector3(), t: 0, dura: 1, de: .05, ate: .3, sobe: 0 })); let malha = null, prox = 0, viva = false;
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Vector3(), cor = new T.Color();
export const nevoa = {
  poe(cena) { if (malha) return; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.62)'); r.addColorStop(.45, 'rgba(255,255,255,.34)'); r.addColorStop(.75, 'rgba(255,255,255,.10)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    malha = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .85, fog: false }), QUANTAS); malha.frustumCulled = false; malha.visible = false; malha.renderOrder = 5; for (let i = 0; i < QUANTAS; i++) malha.setColorAt(i, cor.set('#ffffff')); cena.s.add(malha); nevoa.cam = cena.cam; },
  solta(x, y, z, vx, vy, vz, de, ate, dura, hex, sobe = 0) { if (!malha) return; const i = prox = (prox + 1) % QUANTAS, b = bolas[i]; b.p.set(x, y, z); b.v.set(vx, vy, vz); b.t = 0; b.de = de; b.ate = ate; b.dura = dura; b.sobe = sobe; malha.setColorAt(i, cor.set(hex)); malha.instanceColor.needsUpdate = true; malha.visible = viva = true; },
  // quem inala solta uma nuvenzinha do bocal; o kit solta uns brilhos verdes subindo
  sopro(o, fx, fz) { for (let i = 0; i < 5; i++) nevoa.solta(o.x, o.y, o.z, fx * (.25 + random() * .5) + (random() - .5) * .35, .05 + random() * .35, fz * (.25 + random() * .5) + (random() - .5) * .35, .04, .16 + random() * .12, .45 + random() * .3, i % 2 ? '#bfe6ff' : '#ffffff', .25); },
  brilho(x, y, z, hex = '#6dffa6') { const a = random() * 2 * PI, r = .22 + random() * .22; nevoa.solta(x + sin(a) * r, y + random() * 1.1, z + cos(a) * r, 0, .55 + random() * .4, 0, .075, .015, .7 + random() * .3, hex); },
  passo(dt) { if (!viva) return; viva = false; q4.copy(nevoa.cam.quaternion); for (let i = 0; i < QUANTAS; i++) { const b = bolas[i]; let s = 0; if (b.t < b.dura) { b.t += dt; viva = true; const k = min(1, b.t / b.dura); b.v.multiplyScalar(max(0, 1 - dt * 2.6)); b.v.y += b.sobe * dt; b.p.addScaledVector(b.v, dt); s = (b.de + (b.ate - b.de) * (1 - (1 - k) * (1 - k))) * (k > .6 ? (1 - k) / .4 : 1); } malha.setMatrixAt(i, m4.compose(b.p, q4, e3.set(s, s, s))); } malha.instanceMatrix.needsUpdate = true; malha.visible = viva; },
};

const boca = new T.Vector3();
// prepara um boneco para se curar: os itens só são criados na primeira vez que ele usa
export const poeCura = (B, b) => { B.criaItens = () => { const g = criarItens(); b.raiz.add(g); return g; }; B.aoInalar = () => { if (!b.raiz.visible || B.primeira?.k) return; B.itens.inala.getWorldPosition(boca); nevoa.sopro(boca, sin(B.vira), cos(B.vira)); }; };
