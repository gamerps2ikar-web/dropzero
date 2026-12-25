// Fuzil cinza de blocos, só para o movimento fazer sentido. Origem no alto do cabo; +Z é o cano, +Y é a mira, +X é o lado esquerdo.
import { V, Q, quadro } from './corpo.js';
const T = window.THREE;

function bloco(perfil, larg, chanfro = .004) { // perfil lateral [z, y] com espessura
  const f = new T.Shape(perfil.map(([z, y]) => new T.Vector2(z, y)));
  const g = new T.ExtrudeGeometry(f, { depth: larg - chanfro * 2, bevelEnabled: true, bevelThickness: chanfro, bevelSize: chanfro, bevelSegments: 2, bevelOffset: -chanfro, curveSegments: 6 });
  g.translate(0, 0, -(larg - chanfro * 2) / 2); g.rotateY(-Math.PI / 2); return g; // z do desenho vira a frente
}
const cano = (r, z0, z1, y) => { const g = new T.CylinderGeometry(r, r, z1 - z0, 14); g.rotateX(Math.PI / 2); g.translate(0, y, (z0 + z1) / 2); return g; };

export function criarFuzil(claro, escuro) {
  const g = new T.Group(), poe = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  poe(bloco([[-.105, -.006], [-.105, .046], [-.085, .058], [.165, .058], [.165, -.012], [.03, -.012], [.02, -.022], [-.05, -.022]], .040), claro);           // corpo
  poe(bloco([[.165, -.006], [.165, .054], [.372, .050], [.380, .040], [.380, .006], [.365, -.008]], .042, .006), escuro);                                       // guarda-mão
  poe(cano(.0085, .375, .500, .026), escuro); poe(cano(.0125, .478, .520, .026), claro);                                                                     // cano
  poe(bloco([[-.100, .044], [-.100, .006], [-.200, -.004], [-.262, -.052], [-.282, -.052], [-.282, .050], [-.262, .056]], .034, .005), escuro);                 // coronha
  poe(bloco([[-.280, -.060], [-.294, -.056], [-.294, .052], [-.280, .058]], .038, .003), claro);
  poe(bloco([[-.046, -.014], [-.006, -.014], [-.034, -.112], [-.040, -.118], [-.072, -.110], [-.074, -.102]], .028, .006), escuro);                             // cabo
  poe(bloco([[.052, -.010], [.098, -.010], [.104, -.080], [.122, -.150], [.082, -.162], [.060, -.090]], .024, .003), escuro);                                   // carregador
  poe(bloco([[-.004, -.020], [.046, -.020], [.046, -.026], [.040, -.046], [.002, -.046], [-.012, -.030], [-.006, -.026], [.004, -.040], [.037, -.040], [.040, -.026], [-.004, -.026]], .010, .001), claro); // guarda do gatilho
  poe(bloco([[-.060, .056], [-.060, .066], [.150, .066], [.150, .056]], .018, .002), escuro);                                                                  // trilho
  // mira de ponto: moldura vazada, vidro e um ponto que só aparece para quem olha por ela
  poe(bloco([[-.012, .064], [-.012, .070], [.058, .070], [.058, .064]], .036, .001), claro); poe(bloco([[.004, .106], [.004, .110], [.044, .110], [.044, .106]], .038, .001), claro);
  for (const x of [-.0175, .0175]) poe(bloco([[-.004, .068], [.004, .108], [.044, .108], [.052, .068]], .003, .0006), claro).position.x = x;
  const vidro = new T.Mesh(new T.PlaneGeometry(.032, .036), new T.MeshBasicMaterial({ color: '#dfeaf2', transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide })); vidro.position.set(0, .088, .030); g.add(vidro);
  const ponto = new T.Mesh(new T.CircleGeometry(.0013, 20), new T.MeshBasicMaterial({ color: '#ff3b1f', toneMapped: false, side: T.DoubleSide })); ponto.position.set(0, .088, .029); ponto.visible = false; g.add(ponto);
  g.userData.mira = { y: .088, z: .029, recuo: .42, ponto, lx: .0155, ly: .017 };
  return g;
}

// Pistola: mesma ideia de eixos, origem no alto do cabo.
export function criarPistola(claro, escuro) {
  const g = new T.Group(), poe = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const ferro = poe(bloco([[-.052, .008], [-.052, .034], [-.046, .038], [.128, .038], [.132, .032], [.132, .008]], .027, .003), claro);                    // ferrolho
  poe(bloco([[-.040, -.006], [-.052, .008], [.120, .008], [.120, -.004], [.052, -.008], [.004, -.008]], .024, .002), escuro);              // armação
  poe(bloco([[-.042, -.004], [.002, -.004], [-.012, -.060], [-.020, -.106], [-.060, -.100], [-.052, -.050]], .027, .005), escuro);           // cabo
  poe(bloco([[.002, -.006], [.050, -.006], [.050, -.012], [.044, -.032], [.006, -.032], [-.004, -.020], [.004, -.014], [.010, -.026], [.040, -.026], [.044, -.012], [.002, -.012]], .010, .001), escuro);
  poe(cano(.0058, .128, .136, .024), escuro);
  // mira de ferro, presa no ferrolho: duas orelhas atrás, um pino na frente
  const pino = poe(bloco([[.112, .036], [.114, .0465], [.121, .0465], [.123, .036]], .0036, .0004), escuro); ferro.add(pino); for (const x of [-.0062, .0062]) { const o = poe(bloco([[-.046, .036], [-.046, .0465], [-.036, .0465], [-.034, .036]], .0055, .0005), escuro); o.position.x = x; ferro.add(o); }
  g.userData.mira = { y: .0462, z: -.040, recuo: .44, instalada: false };
  return g;
}
// Coldre preso na coxa direita (eixos da pistola guardada) e as duas tiras em volta da perna (eixos do osso da coxa).
export function criarColdre(mat) {
  const casca = new T.Group(), tiras = new T.Group(), poe = (g, geo) => { const o = new T.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  poe(casca, bloco([[-.012, -.014], [-.012, .030], [.006, .046], [.140, .044], [.146, .034], [.146, -.006], [.050, -.018]], .042, .006)); const base = poe(casca, bloco([[-.040, -.030], [-.040, .046], [.150, .050], [.150, -.026]], .010, .003)); base.position.x = .021;
  for (const [y, rx, rz] of [[-.150, .083, .099], [-.235, .080, .093]]) { const o = poe(tiras, new T.TorusGeometry(1, .06, 8, 40)); o.geometry.scale(1, 1, 1.6); o.rotation.x = Math.PI / 2; o.scale.set(rx, rz, .10); o.position.set(-.008, y, -.002); }
  return { casca, tiras };
}

// como cada mão pega a arma: c = onde a palma encosta, dedos = direção dos dedos esticados, palma = para onde a palma olha
// (valores achados por teste/pegada.mjs: punho e antebraço dentro do que um braço de verdade faz)
const n = (x, y, z) => V(x, y, z).normalize();
export const PEGA = {
  D: { c: V(-.016, -.059, -.038), palma: n(.995, .034, -.099), dedos: n(.105, -.322, .941), fecha: [34, 74, 78, 82, 40] },
  E: { c: V(.018, -.005, .290), palma: n(-.562, .827, 0), dedos: n(-.540, -.367, .757), fecha: [54, 58, 62, 66, 34] },
};
export const PEGA_P = {
  D: { c: V(-.017, -.053, -.023), palma: n(.986, .037, -.163), dedos: n(.166, -.066, .984), fecha: [30, 74, 78, 82, 30] },
  E: { c: V(.031, -.056, .003), palma: n(-.901, .021, -.433), dedos: n(-.434, -.114, .894), fecha: [58, 62, 64, 66, 20] },
};
const AVANCO = .056, FUNDO = .0150; // do pulso até o meio da palma

// posição e giro da mão para uma arma nesta posição (p, q)
const _a = V(), _b = V();
export function maoNaArma(corpo, s, p, q, o, pega = PEGA) {
  const g = pega[s]; _a.copy(g.dedos).applyQuaternion(q); _b.copy(g.palma).applyQuaternion(q);
  o.p.copy(g.c).applyQuaternion(q).add(p).addScaledVector(_a, -AVANCO).addScaledVector(_b, -FUNDO); corpo.maoGiro(s, _a, _b, o.r); return o;
}
// caminho contrário: onde a arma está, sabendo onde está a mão direita
export function armaNaMao(corpo, pMao, rMao, p, q, pega = PEGA) {
  if (!pega.inv) { const h = { p: V(), r: Q() }; maoNaArma(corpo, 'D', V(), Q(), h, pega); const qi = h.r.clone().invert(); pega.inv = { q: qi, p: h.p.clone().applyQuaternion(qi).negate() }; }
  q.copy(rMao).multiply(pega.inv.q); return p.copy(pega.inv.p).applyQuaternion(rMao).add(pMao);
}
// giro da arma: direção do cano e quanto ela está rolada (0 = em pé, 90 = deitada para a direita dele)
export function giroCano(dir, rola, q = Q()) {
  const d = _d.copy(dir).normalize(), x = _x.set(1, 0, 0).addScaledVector(d, -d.x).normalize(), y = _y.crossVectors(d, x), a = rola * Math.PI / 180;
  _z.copy(x).multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)); y.multiplyScalar(Math.cos(a)).addScaledVector(x, -Math.sin(a));
  return q.setFromRotationMatrix(_m.makeBasis(_z, y, d));
}
const _d = V(), _x = V(), _y = V(), _z = V(), _m = new T.Matrix4();

// clarão do tiro na boca do cano e, na pistola, o ferrolho que vai e volta
export function criarClarao(arma, y, z, ferrolho) {
  const g = new T.Group(), m = new T.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: .95, depthWrite: false, side: T.DoubleSide, toneMapped: false }); g.position.set(0, y, z); g.visible = false; arma.add(g); arma.userData.clarao = g;
  const f = new T.Shape([[0, -.010], [.05, -.034], [.045, -.012], [.150, 0], [.045, .012], [.05, .034], [0, .010]].map(p => new T.Vector2(...p))), geo = new T.ShapeGeometry(f); geo.rotateY(-Math.PI / 2);
  for (const a of [0, 60, 120]) { const o = new T.Mesh(geo, m); o.rotation.z = a * Math.PI / 180; g.add(o); } let t = 1;
  return { brilha() { t = 0; g.rotation.z = Math.random() * 6.28; g.scale.setScalar(.8 + Math.random() * .5); }, passo(dt) { g.visible = t < .045; t += dt; const f = arma.userData.ferrolho === undefined ? ferrolho : arma.userData.ferrolho; if (f) f.position.z = -.032 * Math.max(0, 1 - t / .11) * (t < 1 ? 1 : 0); } };
}
