// Skins de arma: valem para qualquer arma. Três cores (a = corpo, m = cabo e coronha, e = partes escuras, d = detalhe), textura e, nas lendárias, enfeites.
import { numero } from './texturas.js'; import { moldeArma } from './arsenal.js';
const T = window.THREE, { sin, cos, PI, max, min, abs } = Math;
const cor = t => { const o = {}; for (const x of t.split(' ')) if (x[0] === '#') o[o.c ? 'c2' : 'c'] = x; else if (x[1] === '=') o[x[0]] = +x.slice(2); else o.t = x; return o; };
const s = (id, nome, raro, a, m, e, d, enfeite) => ({ id, nome, raro, a: cor(a), m: cor(m), e: cor(e), d: cor(d), enfeite });
const PRETO = '#23262d r=.5', ACO = '#c9d2de metal r=.28 m=.6', OURO = '#ffc02e metal r=.24 m=.65';
export const PINTURAS = [
  s('vermelha', 'Vermelha', 0, '#e0263a r=.35', '#8f1522 r=.45', PRETO, '#ffffff r=.4'),
  s('azul', 'Azul', 0, '#1f7bf0 r=.35', '#12479c r=.45', PRETO, '#ffffff r=.4'),
  s('branca', 'Branca', 0, '#f6f8fb r=.35', '#c3ccd8 r=.45', '#4a5260 r=.5', '#1f7bf0 r=.4'),
  s('camufla', 'Camuflada', 0, '#7d8f4e #35432a camuflado r=.7', '#59653a tecido r=.8', PRETO, '#d8c98a'),
  s('deserto', 'Deserto', 0, '#dcb877 #a0733f camuflado r=.7', '#8a6236 couro r=.6', '#3b2f22 r=.6', '#fff1cf'),
  s('rosa', 'Chiclete', 1, '#ff6fb5 #ffd1e8 bola r=.35', '#ffffff r=.35', '#8a2f66 r=.5', '#7ff0ff r=.3'),
  s('madeira', 'Fazenda', 1, '#b3723a #6b3b1a madeira r=.55', '#8a4f26 #552c10 madeira r=.55', '#3b2a1f r=.5', OURO),
  s('flores', 'Tropical', 1, '#12a5b8 #ffe07a flores r=.5', '#ff6f5e #ffe07a flores r=.5', '#0b4f5e r=.5', '#ffffff'),
  s('xadrez', 'Bandeirada', 1, '#f4f4f4 #15171c xadrez r=.35', '#e0263a r=.35', PRETO, '#ffd21f'),
  s('jornal', 'Pixelada', 1, '#6be04a #2f9a3a pixel r=.5', '#7a4f2c #5a3618 pixel r=.6', '#3a3f4a pixel r=.6', '#ffe14a pixel'),
  s('oncinha', 'Pintada', 1, '#f0a43a #1c130d onca r=.6', '#1c130d couro r=.5', PRETO, OURO),
  s('neve', 'Nevasca', 1, '#eaf6ff #8fc8ff gelo r=.2', '#5fa8f0 r=.3', '#234a78 r=.4', '#ffffff'),
  s('tigre', 'Tigre Branco', 2, '#f7f7f2 #1a1c22 tigre r=.45', '#1a1c22 couro r=.5', PRETO, '#39c8ff e=.8'),
  s('circuito', 'Circuito', 2, '#0f2f38 #2bf5d0 circuito r=.35 e=.35', '#0b2027 r=.4', '#0a171c r=.4', '#2bf5d0 e=1'),
  s('marmore', 'Mármore Real', 2, '#f4f1ea #b98b2e marmore r=.18', '#1d1b1f #ffc02e marmore r=.2', '#1d1b1f r=.3', OURO),
  s('sangue', 'Caveirão', 2, '#1a1a20 #e9e4d2 ossos r=.4', '#7a0f1a r=.4', '#101014 r=.4', '#ff2f3f e=.9'),
  s('serpente', 'Serpente', 2, '#1fae5f #0b3d24 escama r=.25 m=.25', '#0b3d24 escama r=.3', '#0a1f14 r=.4', '#e9ff3a e=1'),
  s('neon', 'Neon Rosa', 2, '#1b1230 #ff3fb4 raios r=.35 e=.5', '#120c22 r=.4', '#120c22 r=.4', '#3fe8ff e=1'),
  s('ouro', 'Ouro Puro', 2, OURO, '#a8741a metal r=.3 m=.6', '#3a2a10 r=.35 m=.3', '#ffffff r=.2'),
  s('cromada', 'Cromada', 2, '#eef3fa metal r=.10 m=.9', '#8fa2bc metal r=.15 m=.85', '#3a4250 metal r=.2 m=.7', '#ff4b3a r=.3'),
  s('magma', 'Magma', 3, '#2a1a18 #ff5a1a brasa r=.7 e=.65', '#1a1010 #ff5a1a brasa r=.7 e=.45', '#140c0c r=.5', '#ffc23a e=1', { tipo: 'chamas', c: '#ff7a1f', c2: '#ffd84a' }),
  s('cosmica', 'Cósmica', 3, '#1a1240 #a05bff galaxia r=.3 e=.6', '#0f0a28 #ff6fd0 galaxia r=.3 e=.6', '#0d0a20 r=.35', '#8af0ff e=1', { tipo: 'aneis', c: '#ffd76a', c2: '#8af0ff' }),
  s('dragao', 'Dragão Rubro', 3, '#c4141f #4a0610 escama r=.25 m=.4', '#7a0c14 escama r=.3 m=.3', '#22080b r=.4', OURO, { tipo: 'dragao', c: '#ffc02e', c2: '#c4141f' }),
  s('glacial', 'Coração de Gelo', 3, '#6fd0ff #f2fcff gelo r=.08 e=.35', '#2f7fe0 #bfeaff gelo r=.1 e=.25', '#123a70 r=.3', '#ffffff e=.9', { tipo: 'cristais', c: '#7fdcff', c2: '#ffffff' }),
  s('trovao', 'Trovão', 3, '#14234f #6fd8ff raios r=.25 e=.85', '#ffd21f r=.3', '#0b1330 r=.4', '#ffd21f e=.9', { tipo: 'raios', c: '#6fe4ff', c2: '#ffe45a' }),
  s('anjo', 'Asa Dourada', 3, '#fbfaf6 #e8c56a marmore r=.2', OURO, '#8a6a24 metal r=.3 m=.5', '#fff3b0 e=1', { tipo: 'asas', c: '#ffffff', c2: '#ffc02e' }),
  s('demonio', 'Pacto', 3, '#1c0a14 #ff1f4b tigre r=.35 e=.5', '#0f060b couro r=.4', '#0f060b r=.4', '#ff1f4b e=1', { tipo: 'chifres', c: '#2a0f18', c2: '#ff1f4b' }),
  s('jade', 'Jade Imperial', 3, '#19b98a #c9ffe6 marmore r=.10 e=.18', OURO, '#0b3d30 r=.3', OURO, { tipo: 'coroa', c: '#ffc02e', c2: '#2bffb0' }),
];
// ---------- enfeites das lendárias: formas grossas, presas em cima e do lado do corpo da arma ----------
const chapa = (pts, larg, x = 0) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(([z, y]) => new T.Vector2(z, y))), { depth: larg - .004, bevelEnabled: true, bevelThickness: .002, bevelSize: .002, bevelSegments: 1 }); g.translate(0, 0, -(larg - .004) / 2); g.rotateY(-PI / 2); g.translate(x, 0, 0); return g; };
const cone = (r, h, p, rx, rz, n = 7) => { const g = new T.ConeGeometry(r, h, n); g.translate(0, h / 2, 0); g.rotateX(rx); g.rotateZ(rz); g.translate(...p); return g; }, arco = (pts, r0, r1) => { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), g = new T.TubeGeometry(c, 12, 1, 7), a = g.attributes.position, v = new T.Vector3(), q = new T.Vector3(); for (let i = 0; i <= 12; i++) { c.getPointAt(i / 12, q); const r = r0 + (r1 - r0) * i / 12; for (let k = 0; k <= 7; k++) { const j = i * 8 + k; v.fromBufferAttribute(a, j).sub(q).multiplyScalar(r).add(q); a.setXYZ(j, v.x, v.y, v.z); } } g.computeVertexNormals(); return g; };
const dois = f => [f(1), f(-1)], E = { // z = para a frente, y = para cima; [qual cor (0 ou 1), forma]
  chamas: B => [...[[.12, .040], [.17, .060], [.22, .050], [.27, .034]].map(([z, h], i) => [i % 2, chapa([[z - .022, B.y], [z - .034, B.y + h * .55], [z - .050, B.y + h], [z - .012, B.y + h * .62], [z + .010, B.y + h * .30], [z + .018, B.y]], .012)]), ...dois(l => [0, chapa([[-.09, .000], [-.13, .030], [-.18, .034], [-.14, .052], [-.10, .046], [-.05, .040], [.02, .020], [-.02, .004]], .008, l * B.x)])],
  aneis: B => [[0, .30, .046], [1, .22, .056], [0, .14, .066]].map(([c, z, r]) => { const g = new T.TorusGeometry(r, .0045, 8, 36); g.rotateX(.28); g.translate(0, .022, z); return [c, g]; }).concat([[1, new T.SphereGeometry(.013, 12, 10).translate(.058, .050, .22)], [0, new T.SphereGeometry(.009, 12, 10).translate(-.060, .000, .14)]]),
  dragao: B => [...dois(l => [0, arco([[l * .018, B.y - .006, .27], [l * .040, B.y + .026, .23], [l * .046, B.y + .036, .17], [l * .038, B.y + .060, .11]], .0095, .0015)]), ...dois(l => [1, chapa([[.06, .040], [.10, .052], [.18, .056], [.25, .036], [.31, .020], [.24, .008], [.17, .006], [.10, .012]], .010, l * B.x)]), ...dois(l => [0, new T.SphereGeometry(.0085, 10, 8).scale(.6, .7, 1.3).translate(l * (B.x + .006), .040, .20)]), ...[0, 1, 2, 3].map(i => [0, chapa([[.11 + i * .042, B.y - .004], [.092 + i * .042, B.y + .022 - i * .002], [.138 + i * .042, B.y - .004]], .008)]), ...dois(l => [0, cone(.006, .026, [l * .020, -.004, .285], PI, 0)])],
  cristais: B => [[.115, .040, -.5, .15], [.150, .062, -.25, -.2], [.190, .076, .0, .12], [.230, .058, .25, -.15], [.265, .036, .5, .1]].map(([z, h, a, t], i) => { const g = new T.CylinderGeometry(.002, .012, h, 6); g.translate(0, h / 2, 0); g.rotateX(a); g.rotateZ(t); g.translate(0, B.y - .006, z); return [i % 2, g]; }).concat(dois(l => [0, new T.OctahedronGeometry(.018).scale(.5, 1.2, 1).translate(l * B.x, .022, .02)])),
  raios: B => [...dois(l => [0, chapa([[-.10, .060], [-.02, .064], [-.045, .036], [.040, .040], [.010, .018], [.12, .022], [-.03, -.022], [-.004, .008], [-.085, .004], [-.05, .030], [-.13, .026]], .008, l * B.x)]), [1, chapa([[.15, B.y], [.11, B.y + .050], [.17, B.y + .034], [.16, B.y + .070], [.24, B.y + .020], [.20, B.y + .028], [.23, B.y]], .010)]],
  asas: B => dois(l => l).flatMap(l => [0, 1, 2, 3].map(i => { const g = chapa([[0, 0], [-.05, .030 + i * .004], [-.13 + i * .016, .062 - i * .002], [-.17 + i * .022, .060 - i * .004], [-.13 + i * .016, .034 - i * .004], [-.05, .004]], .006); g.rotateZ(-l * (.45 + i * .17)); g.translate(l * .020, .050 - i * .010, .03 - i * .006); return [i % 2, g]; })),
  chifres: B => [...dois(l => [1, arco([[l * .016, B.y - .010, .19], [l * .052, B.y + .006, .20], [l * .064, B.y + .038, .23], [l * .046, B.y + .070, .27]], .012, .0015)]), ...dois(l => [0, chapa([[-.06, .046], [-.02, .056], [.10, .050], [.14, .030], [.08, .034], [.05, .014], [.02, .032], [-.03, .028]], .008, l * B.x)]), ...[0, 1, 2].map(i => [1, chapa([[-.09 - i * .045, .046], [-.115 - i * .045, .078], [-.065 - i * .045, .046]], .007)])],
  coroa: B => [...[-2, -1, 0, 1, 2].map(i => [0, chapa([[.19 + i * .026 - .013, B.y - .004], [.19 + i * .026, B.y + .046 - abs(i) * .008], [.19 + i * .026 + .013, B.y - .004]], .014)]), ...[-2, 0, 2].map(i => [1, new T.SphereGeometry(.0075, 10, 8).translate(0, B.y + .052 - abs(i) * .008, .19 + i * .026)]), ...dois(l => [1, new T.OctahedronGeometry(.017).scale(.5, 1, 1.4).translate(l * B.x, .024, .02)]), ...dois(l => [0, new T.TorusGeometry(.024, .0035, 8, 24).rotateY(PI / 2).translate(l * B.x, .024, .02)])],
};
const guarda = {}, C1 = new T.Color(), C2 = new T.Color(), SEM_ENFEITE = /^(taco|katana|facao|frigideira|foice|faca)$/;
export function geometriaArma(id, pint) { const chave = id + pint.id; return guarda[chave] ||= (() => {
  const M = moldeArma(id), P = M.p.array, N = M.q.array, n0 = M.luz.length; let y = -1, x = 0; for (let i = 0; i < n0; i++) if (P[i * 3 + 2] > .11 && P[i * 3 + 2] < .27) { y = max(y, P[i * 3 + 1]); x = max(x, abs(P[i * 3])); }
  const extra = pint.enfeite && !SEM_ENFEITE.test(id) ? E[pint.enfeite.tipo]({ y: min(y, .072) - .004, x: min(x, .034) + .003 }).map(([c, g]) => [c, g.index ? g.toNonIndexed() : g]) : []; let n = n0; for (const [, g] of extra) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cor = new Float32Array(n * 3), cor2 = new Uint8Array(n * 4), jeito = new Uint8Array(n * 4); pos.set(P); nor.set(N);
  const pinta = (a, b, k, luz) => { C1.set(k.c); C2.set(k.c2 || k.c); for (let i = a; i < b; i++) { const z = luz(i); cor[i * 3] = C1.r * z; cor[i * 3 + 1] = C1.g * z; cor[i * 3 + 2] = C1.b * z; cor2[i * 4] = Math.sqrt(C2.r) * 255; cor2[i * 4 + 1] = Math.sqrt(C2.g) * 255; cor2[i * 4 + 2] = Math.sqrt(C2.b) * 255; cor2[i * 4 + 3] = min(255, z / 1.5 * 255); jeito[i * 4] = numero[k.t] ?? 0; jeito[i * 4 + 1] = (k.r ?? .5) * 255; jeito[i * 4 + 2] = (k.m || 0) * 255; jeito[i * 4 + 3] = (k.e || 0) * 255; } };
  for (const [m, a, b] of M.tinta) pinta(a, b, pint[m], i => M.luz[i]); let o = n0; const f = pint.enfeite; for (const [c, g] of extra) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); const q = g.attributes.position.count, metal = /dragao|asas|coroa/.test(f.tipo); pinta(o, o + q, { c: c ? f.c2 : f.c, r: metal ? .25 : .3, m: metal && f.tipo !== 'asas' ? .5 : 0, e: metal ? (c && f.tipo === 'coroa' ? 1 : .08) : f.tipo === 'chifres' && !c ? 0 : .8 }, () => 1); o += q; }
  const g = new T.BufferGeometry(); for (const [k, a, t, nm] of [['position', pos, 3], ['normal', nor, 3], ['color', cor, 3], ['cor2', cor2, 4, true], ['jeito', jeito, 4]]) g.setAttribute(k, new T.BufferAttribute(a, t, nm)); g.userData.semEnfeite = n0; return g; })(); } // semEnfeite: até onde desenhar quando a mira está aberta, para o enfeite não tampar a visão
