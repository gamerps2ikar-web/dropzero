// O mapa: um quadrado de 64 m, colorido, com casa no meio, galpão, contêineres, mirante e ruínas. Cada peça entra no desenho e, se for sólida, nas contas de pisar e bater.
import { aparelho } from './aparelho.js';
import { rocha } from './pista.js';
const T = window.THREE, { sin, cos, min, max, abs, PI, hypot, floor } = Math;
export const LADO = 32;
let semente = 7; const sorte = (a = 0, b = 1) => { semente = (semente * 16807) % 2147483647; return a + (b - a) * semente / 2147483647; };
const LISO = 0, TABUA = 1, TABUA_EM_PE = 2, TIJOLO = 3, ONDA = 4, TELHA = 5, CIMENTO = 6, PEDRA = 7, FOLHA = 8;
let pos = [], nor = [], cor = [], tipo = []; const K = new T.Color();
export const SOLIDOS = [], TUFOS_FORA = []; let SOL = SOLIDOS;
// desenha em outro lugar com as mesmas peças (a ilha do Battle Royale): alvo = { pos, nor, cor, tipo, sol }
export const desenhaEm = (alvo, f, sem = 0) => { const g = [pos, nor, cor, tipo, SOL, semente]; ({ pos, nor, cor, tipo } = alvo); SOL = alvo.sol; if (sem) semente = sem; try { f(); } finally { [pos, nor, cor, tipo, SOL, semente] = g; } return alvo; };
export const novoAlvo = () => ({ pos: [], nor: [], cor: [], tipo: [], sol: [] });

// ---------- peças ----------
const quad = (a, b, c, d, hex, t, som = [1, 1, 1, 1]) => {
  const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; K.set(hex);
  for (const i of [0, 1, 2, 0, 2, 3]) { const p = [a, b, c, d][i], q = som[i]; pos.push(...p); nor.push(nx, ny, nz); cor.push(K.r * q, K.g * q, K.b * q); tipo.push(t); }
};
// caixa com topo inclinado (h: altura nos cantos x0z0, x0z1, x1z1, x1z0); o pé dela escurece um pouco para assentar no chão
const corpo = (x0, x1, z0, z1, y0, h, hex, t, tt = t, topo = hex) => {
  const [a, b, c, d] = h, e = y0 < .05 ? .72 : .9;
  quad([x0, a, z0], [x0, b, z1], [x1, c, z1], [x1, d, z0], topo, tt); if (y0 > .05) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex, t, [.7, .7, .7, .7]);
  const s = [e, 1, 1, e]; quad([x0, y0, z0], [x0, a, z0], [x1, d, z0], [x1, y0, z0], hex, t, s); quad([x1, y0, z1], [x1, c, z1], [x0, b, z1], [x0, y0, z1], hex, t, s); quad([x0, y0, z1], [x0, b, z1], [x0, a, z0], [x0, y0, z0], hex, t, s); quad([x1, y0, z0], [x1, d, z0], [x1, c, z1], [x1, y0, z1], hex, t, s);
};
const ve = (x0, x1, z0, z1, y0, y1, hex, t = LISO, tt = t, topo = hex) => corpo(x0, x1, z0, z1, y0, [y1, y1, y1, y1], hex, t, tt, topo); // só desenho
const solido = (x0, x1, z0, z1, y0, y1) => { SOL.push({ x0, x1, z0, z1, y0, y1 }); };
const bloco = (x0, x1, z0, z1, y0, y1, hex, t = LISO, tt = t, topo = hex) => { ve(x0, x1, z0, z1, y0, y1, hex, t, tt, topo); solido(x0, x1, z0, z1, y0, y1); };
const rampa = (x0, x1, z0, z1, y0, de, ate, eixo, hex, t, topo = hex, tt = t) => { corpo(x0, x1, z0, z1, y0, eixo === 'x' ? [de, de, ate, ate] : [de, ate, ate, de], hex, t, tt, topo); SOL.push({ x0, x1, z0, z1, y0, y1: max(de, ate), de, ate, degraus: 0, eixo }); };
const escada = (x0, x1, z0, z1, de, ate, n, eixo, hex, topo) => {
  const X = eixo === 'x', a = X ? x0 : z0, c = ((X ? x1 : z1) - a) / n, H = max(de, ate);
  for (let i = 0; i < n; i++) { const h = H * (ate > de ? i + 1 : n - i) / n, p = a + i * c, q = p + c; if (X) ve(p, q, z0, z1, max(0, h - .55), h, hex, TABUA, LISO, topo); else ve(x0, x1, p, q, max(0, h - .55), h, hex, TABUA, LISO, topo); }
  SOL.push({ x0, x1, z0, z1, y0: 0, y1: H, de, ate, degraus: n, eixo });
};
// parede reta com portas e janelas; eixo 'x' = comprida em x. vaos: [meio, largura, de, ate]
const parede = (eixo, p, a, b, y0, y1, vaos, hex, t, moldura = '#fbf4e2', esp = .2) => {
  const poe = (u0, u1, v0, v1, f = bloco, h = hex, tp = t, e = esp) => { if (u1 - u0 < .01 || v1 - v0 < .01) return; eixo === 'x' ? f(u0, u1, p - e / 2, p + e / 2, v0, v1, h, tp, LISO) : f(p - e / 2, p + e / 2, u0, u1, v0, v1, h, tp, LISO); };
  let u = a; for (const [m, l, d, s] of [...vaos].sort((q, w) => q[0] - w[0])) {
    const e = m - l / 2, f = m + l / 2; poe(u, e, y0, y1); poe(e, f, y0, y0 + d); poe(e, f, y0 + s, y1); u = f;
    const w = .11, g = esp + .1; poe(e - w, e, y0 + max(0, d - w), y0 + s + w, ve, moldura, LISO, g); poe(f, f + w, y0 + max(0, d - w), y0 + s + w, ve, moldura, LISO, g); poe(e, f, y0 + s, y0 + s + w, ve, moldura, LISO, g); if (d > .05) poe(e, f, y0 + d - w, y0 + d, ve, moldura, LISO, g + .08);
  } poe(u, b, y0, y1);
};
const malhaSolta = (g, hex, t, x, y, z, sx, sy, sz, giro = 0, treme = 0, claro = .3) => { // pedra, folha, tambor: qualquer forma
  g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, m = new Map(), v = [], c = cos(giro), s = sin(giro); K.set(hex); const base = K.clone();
  for (let i = 0; i < P.count; i++) { let a = P.getX(i), b = P.getY(i), d = P.getZ(i); const k = `${a.toFixed(2)},${b.toFixed(2)},${d.toFixed(2)}`; if (!m.has(k)) m.set(k, 1 + sorte(-treme, treme)); const q = m.get(k); a *= q * sx; b *= q * sy; d *= q * sz; v.push([x + a * c + d * s, y + b, z - a * s + d * c, b / sy]); }
  for (let i = 0; i < v.length; i += 3) { const [a, b, d] = [v[i], v[i + 1], v[i + 2]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2]; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = hypot(nx, ny, nz) || 1;
    for (const p of [a, b, d]) { const q = 1 - claro + claro * min(1, max(0, p[3] * .5 + .5)) * 1.35; pos.push(p[0], p[1], p[2]); nor.push(nx / l, ny / l, nz / l); cor.push(base.r * q, base.g * q, base.b * q); tipo.push(t); } }
};
const bola = new T.IcosahedronGeometry(1, 1), cilindro = new T.CylinderGeometry(1, 1, 2, 12), tora = new T.CylinderGeometry(.72, 1, 2, 7);
const caixote = (x, z, l, h, y = 0, hex = '#c98a45') => { const a = l / 2, w = .075, e = .025, q = '#a86a30'; bloco(x - a, x + a, z - a, z + a, y, y + h, hex, TABUA); // com ripas nas bordas
  for (const s of [-1, 1]) for (const r of [-1, 1]) { ve(x + s * (a - w / 2) - w / 2 - e, x + s * (a - w / 2) + w / 2 + e, z + r * (a - w / 2) - w / 2 - e, z + r * (a - w / 2) + w / 2 + e, y, y + h + .012, q); }
  for (const s of [-1, 1]) for (const v of [y + .002, y + h - w]) { ve(x - a, x + a, z + s * a - e, z + s * a + e, v, v + w, q); ve(x + s * a - e, x + s * a + e, z - a, z + a, v, v + w, q); } };
const tambor = (x, z, hex) => { malhaSolta(cilindro, hex, LISO, x, .48, z, .31, .48, .31); for (const y of [.02, .33, .64, .95]) malhaSolta(cilindro, '#4a4f57', LISO, x, y, z, .33, .022, .33); solido(x - .27, x + .27, z - .27, z + .27, 0, .97); };
const arvore = (x, z, e = 1, hex = '#5fae3a') => { const h = 3.0 * e; malhaSolta(tora, '#8a5a35', TABUA_EM_PE, x, h / 2, z, .30 * e, h / 2, .30 * e, sorte(0, 3)); solido(x - .24 * e, x + .24 * e, z - .24 * e, z + .24 * e, 0, h);
  for (const [a, b, c, r] of [[0, .95, 0, 1.75], [1.05, .35, .5, 1.15], [-.9, .30, .7, 1.2], [.1, .4, -1.1, 1.2], [.2, 2.0, .1, 1.15]]) malhaSolta(bola, hex, FOLHA, x + a * e, h + b * e, z + c * e, r * e, r * .82 * e, r * e, sorte(0, 6), .10, .5); };
const pinheiro = (x, z, e = 1) => { malhaSolta(tora, '#7a4e30', TABUA_EM_PE, x, 1.3 * e, z, .22 * e, 1.3 * e, .22 * e); solido(x - .2 * e, x + .2 * e, z - .2 * e, z + .2 * e, 0, 2.6 * e); for (let i = 0; i < 4; i++) malhaSolta(new T.ConeGeometry(1, 2, 8), ['#2f7d4f', '#358a55', '#3d985c', '#49a866'][i], FOLHA, x, (2.9 + i * 1.05) * e, z, (1.75 - i * .38) * e, .95 * e, (1.75 - i * .38) * e, i, .05, .45); };
const pedra = (x, z, a, h, b = a) => { const n = pos.length; malhaSolta(bola, '#a3a8ad', PEDRA, x, h * .38, z, a, h * .66, b, sorte(0, .4), .12, .4); SOL.push(rocha(pos.slice(n))); };
const sacos = (x0, x1, z0, z1, n = 4) => { const X = x1 - x0 > z1 - z0, L = X ? x1 - x0 : z1 - z0, q = Math.round(L / .62); for (let j = 0; j < n; j++) for (let i = 0; i < q; i++) { const u = (i + .5 + (j % 2 ? .22 : -.22)) * L / q, g = X ? 0 : PI / 2; malhaSolta(bola, ['#d8bf8a', '#ceb27a', '#dcc795'][(i + j) % 3], LISO, X ? x0 + u : (x0 + x1) / 2, .13 + j * .235, X ? (z0 + z1) / 2 : z0 + u, .37, .15, (X ? z1 - z0 : x1 - x0) * .56, g, .03, .35); } solido(x0, x1, z0, z1, 0, n * .235 + .02); };
const barreira = (x, z, X) => { const l = 1.1, f = X ? (a, b, c, d, e, g, h, t) => bloco(a, b, c, d, e, g, h, t) : (a, b, c, d, e, g, h, t) => bloco(x + c - z, x + d - z, z + a - x, z + b - x, e, g, h, t); f(x - l, x + l, z - .30, z + .30, 0, .26, '#c9ccd0', CIMENTO); f(x - l, x + l, z - .16, z + .16, .26, 1.0, '#dfe1e3', CIMENTO); const d = X ? ve : (a, b, c, e, y, w, h) => ve(x + c - z, x + e - z, z + a - x, z + b - x, y, w, h); for (const o of [-.78, -.12, .54]) d(x + o, x + o + .3, z - .168, z + .168, .55, .80, '#e8542c'); };
const conteiner = (x0, x1, z0, z1, hex, oco = false) => { const X = x1 - x0 > z1 - z0, h = 2.6, q = new T.Color(hex).multiplyScalar(.72).getStyle();
  if (oco) { ve(x0, x1, z0, z1, .005, .05, '#8b6a48', TABUA); if (X) { bloco(x0, x1, z0, z0 + .1, 0, h, hex, ONDA); bloco(x0, x1, z1 - .1, z1, 0, h, hex, ONDA); } else { bloco(x0, x0 + .1, z0, z1, 0, h, hex, ONDA); bloco(x1 - .1, x1, z0, z1, 0, h, hex, ONDA); } bloco(x0, x1, z0, z1, h - .1, h, hex, ONDA); } else bloco(x0, x1, z0, z1, 0, h, hex, ONDA);
  const w = .13, e = .03; for (const x of [x0, x1 - w]) for (const z of [z0, z1 - w]) ve(x - e, x + w + e, z - e, z + w + e, 0, h + .01, q); for (const y of [.0, h - w]) { if (oco && !y) continue; for (const z of [z0, z1 - w]) ve(x0, x1, z - e, z + w + e, y, y + w, q); for (const x of [x0, x1 - w]) ve(x - e, x + w + e, z0, z1, y, y + w, q); } };
const telhado = (x0, x1, z0, z1, y, h, hex, t, forro = '#f4ead2') => { const m = (z0 + z1) / 2, e = .16; // duas águas, cumeeira em x
  rampa(x0, x1, z0, m, y, y + e, y + h, 'z', forro, TABUA, hex, t); rampa(x0, x1, m, z1, y, y + h, y + e, 'z', forro, TABUA, hex, t); ve(x0 - .05, x1 + .05, m - .16, m + .16, y + h - .06, y + h + .09, hex); };

export const PECAS = { quad, corpo, ve, solido, bloco, rampa, escada, parede, malhaSolta, caixote, tambor, arvore, pinheiro, pedra, sacos, barreira, conteiner, telhado, bola, cilindro, sorte, TIPO: { LISO, TABUA, TABUA_EM_PE, TIJOLO, ONDA, TELHA, CIMENTO, PEDRA, FOLHA } };

// ---------- casa do meio: térreo aberto dos lados, escada por fora, andar de cima com janelas de pular ----------
{ const A = '#f0c98a', B2 = '#5cc9bd', M = '#fff6e3';
  ve(-6.1, 6.1, -4.6, 4.6, 0, .035, '#b98a5a', TABUA);
  parede('x', -4.5, -6, 6, 0, 3.0, [[-3.7, 1.7, .95, 2.2], [0, 2.0, 0, 2.45], [3.7, 1.7, .95, 2.2]], A, TIJOLO); parede('x', 4.5, -6, 6, 0, 3.0, [[-3.7, 1.7, .95, 2.2], [1.2, 2.0, 0, 2.45]], A, TIJOLO);
  parede('z', -6, -4.4, 4.4, 0, 3.0, [[-1.6, 1.8, .95, 2.2], [2.2, 1.7, 0, 2.4]], A, TIJOLO); parede('z', 6, -4.4, 4.4, 0, 3.0, [[3.4, 1.2, 0, 2.4]], A, TIJOLO);
  parede('z', 1.9, .6, 4.4, 0, 3.0, [[2.4, 1.6, 0, 2.4]], '#f7e3bd', LISO, M, .16);
  bloco(-6.12, 6.12, -4.62, 4.62, 3.0, 3.16, '#8a5c38', TABUA, TABUA, '#c39561');
  parede('x', -4.5, -6, 6, 3.16, 6.0, [[-3.4, 2.2, .45, 2.2], [0, 1.6, .95, 2.1], [3.4, 2.2, .45, 2.2]], B2, TABUA); parede('x', 4.5, -6, 6, 3.16, 6.0, [[-2.8, 2.2, .45, 2.2], [2.8, 2.2, .45, 2.2]], B2, TABUA);
  parede('z', -6, -4.4, 4.4, 3.16, 6.0, [[0, 2.4, .45, 2.2]], B2, TABUA); parede('z', 6, -4.4, 4.4, 3.16, 6.0, [[1.6, 1.4, 0, 2.3], [-2.4, 1.4, .95, 2.1]], B2, TABUA);
  parede('x', .3, -5.9, -.6, 3.16, 6.0, [[-2.6, 1.5, 0, 2.3]], '#f3dcb0', LISO, M, .14);
  bloco(-6.12, 6.12, -4.62, 4.62, 6.0, 6.14, '#f7ead0', TABUA); telhado(-6.6, 6.6, -5.2, 5.2, 6.14, 2.5, '#e2603a', TELHA);
  for (const x of [-6, 6]) for (const z of [-4.5, 4.5]) ve(x - .17, x + .17, z - .17, z + .17, 0, 6.05, M);
  escada(6.14, 7.74, -5.58, .5, 0, 3.16, 19, 'z', '#a9713d', '#d39a5c'); bloco(6.10, 7.74, .5, 2.7, 3.0, 3.16, '#a9713d', TABUA, TABUA, '#d39a5c'); for (const [x, z] of [[7.55, .7], [7.55, 2.5]]) bloco(x - .1, x + .1, z - .1, z + .1, 0, 3.0, '#8a5c38'); bloco(7.66, 7.76, .5, 2.7, 3.16, 4.06, '#fff6e3', TABUA_EM_PE); bloco(6.14, 7.76, 2.62, 2.72, 3.16, 4.06, '#fff6e3', TABUA_EM_PE);
  bloco(-1.9, 1.9, -6.6, -4.65, 2.62, 2.76, '#e2603a', TELHA); for (const x of [-1.75, 1.75]) bloco(x - .09, x + .09, -6.5, -6.32, 0, 2.62, M); // cobertura da porta
  bloco(-5.4, -3.6, -.2, .7, 0, .78, '#9c6a3f', TABUA); bloco(3.6, 5.5, -3.9, -3.1, 0, .92, '#7f5636', TABUA); caixote(-5.0, 3.6, 1.0, 1.0); caixote(-1.2, 3.4, .9, .5, 3.16); bloco(3.4, 5.4, -4.0, -3.3, 3.16, 3.62, '#d8563f', LISO); ve(3.4, 5.4, -4.05, -3.85, 3.62, 4.02, '#b94431'); }

// ---------- galpão ----------
{ const [a, b, c, d] = [-27, -12.5, 8.5, 20], H = '#4f86c6'; ve(a, b, c, d, 0, .03, '#b9bcc0', CIMENTO);
  parede('x', c, a, b, 0, 4.4, [[-19.6, 4.2, 0, 3.4]], H, ONDA, '#f5c945'); parede('x', d, a, b, 0, 4.4, [[-23.6, 1.6, 0, 2.4], [-17, 3, 1.5, 2.8]], H, ONDA, '#f5c945'); parede('z', b, c + .1, d - .1, 0, 4.4, [[14.2, 4.4, 0, 3.4]], H, ONDA, '#f5c945'); parede('z', a, c + .1, d - .1, 0, 4.4, [[12, 2.6, 1.5, 2.8], [17, 2.6, 1.5, 2.8]], H, ONDA, '#f5c945');
  telhado(a - .4, b + .4, c - .5, d + .5, 4.4, 1.7, '#eef0f0', ONDA, '#aeb4ba'); for (const x of [a, b]) for (const z of [c, d]) ve(x - .2, x + .2, z - .2, z + .2, 0, 4.42, '#f5c945');
  caixote(-25.6, 9.9, 1.5, 1.45); caixote(-24.1, 9.6, .95, .95); caixote(-23.1, 9.5, .9, .48); caixote(-25.7, 18.6, 1.4, 1.4); caixote(-14.0, 18.7, 1.3, 1.3); caixote(-15.4, 18.8, .95, .5);
  bloco(-21.4, -18.2, 13.6, 14.8, 0, 1.0, '#d9a441', TABUA); bloco(-20.8, -18.9, 13.8, 14.6, 1.0, 1.5, '#d8563f', LISO); tambor(-13.6, 10, '#e8542c'); tambor(-14.4, 9.5, '#f5c945'); tambor(-22, 19.2, '#3aa0d8'); }

// ---------- pátio dos contêineres: em cima dá para andar de um para o outro ----------
{ conteiner(13, 19, -20, -17.6, '#e8662f'); conteiner(16.6, 19, -17.56, -11.56, '#2f9fb0'); conteiner(13, 19, -11.52, -9.12, '#f0b832'); conteiner(24, 26.4, -20.4, -14.4, '#c8473c', true);
  rampa(19.02, 24.6, -11.3, -9.3, 0, 2.6, 0, 'x', '#a9713d', TABUA, '#d39a5c'); bloco(17.0, 18.8, -19.8, -18.0, 2.6, 3.08, '#c98a45', TABUA); caixote(13.7, -18.8, 1.1, 1.0, 2.6); bloco(13, 13.12, -11.52, -9.12, 2.6, 3.4, '#f5e6c0', TABUA_EM_PE);
  tambor(12.2, -14, '#3aa0d8'); tambor(12.9, -14.5, '#e8542c'); caixote(21.6, -17.4, 1.2, 1.2); caixote(21.7, -18.7, 1, .5); caixote(14.1, -14.6, 1.2, 1.1); caixote(27.6, -9.6, 1.3, 1.2); }

// ---------- mirante ----------
{ const [a, b, c, d, h] = [-23.6, -19.4, -17.2, -13.0, 3.36]; bloco(a, b, c, d, h - .18, h, '#a9713d', TABUA, TABUA, '#d39a5c'); escada(-19.4, -13.0, -15.9, -14.3, h, 0, 20, 'x', '#a9713d', '#d39a5c');
  for (const x of [a + .15, b - .15]) for (const z of [c + .15, d - .15]) { bloco(x - .13, x + .13, z - .13, z + .13, 0, h - .18, '#8a5c38', TABUA_EM_PE); bloco(x - .09, x + .09, z - .09, z + .09, h, h + 2.5, '#8a5c38', TABUA_EM_PE); }
  const G = '#f5e6c0'; bloco(a, a + .1, c, d, h, h + .95, G, TABUA_EM_PE); bloco(a, b, c, c + .1, h, h + .95, G, TABUA_EM_PE); bloco(a, b, d - .1, d, h, h + .95, G, TABUA_EM_PE); bloco(b - .1, b, c, -16.0, h, h + .95, G, TABUA_EM_PE); bloco(b - .1, b, -14.2, d, h, h + .95, G, TABUA_EM_PE);
  telhado(a - .4, b + .4, c - .4, d + .4, h + 2.5, 1.2, '#3a8fd0', TELHA); caixote(-22.7, -16.3, 1.0, .9, h); caixote(-22.6, -14.0, 1.1, 1.1); sacos(-17.6, -14.8, -11.2, -10.6); }

// ---------- ruínas ----------
{ const P = '#c3b69c', R = '#d3c7ae'; const m = (x0, x1, z0, z1, h) => bloco(x0, x1, z0, z1, 0, h, P, TIJOLO, LISO, R);
  m(14, 15.4, 9, 9.5, 2.6); m(15.4, 16.6, 9, 9.5, 1.7); m(16.6, 17.8, 9, 9.5, .95); m(20.6, 23, 9, 9.5, 2.2); m(23, 24, 9, 9.5, 3.0); m(23.5, 24, 9.5, 12, 2.4); m(23.5, 24, 12, 13.4, 1.2); m(14, 14.5, 9.5, 11.4, 1.9); m(14, 14.5, 14.4, 17, 1.3); m(14, 14.5, 17, 18.5, 2.7); m(14.5, 17, 18, 18.5, 1.6); m(17, 18.2, 18, 18.5, .95); m(21, 24, 18, 18.5, 2.5); m(23.5, 24, 16, 18, 1.8);
  bloco(17.8, 18.3, 9, 9.5, 0, 3.0, P, TIJOLO); bloco(20.1, 20.6, 9, 9.5, 0, 3.0, P, TIJOLO); bloco(17.8, 20.6, 9, 9.5, 2.6, 3.1, P, TIJOLO, LISO, R);
  for (const [x, z, h] of [[17, 12.2, 2.4], [21, 12.2, 1.1], [17, 15.6, 1.5], [21, 15.6, 2.4]]) { bloco(x - .42, x + .42, z - .42, z + .42, 0, .3, R, LISO); malhaSolta(cilindro, '#d9cfb8', LISO, x, h / 2, z, .3, h / 2, .3); solido(x - .27, x + .27, z - .27, z + .27, 0, h); }
  pedra(18.8, 14, .8, .7); pedra(25.6, 14.6, .9, 1.1); ve(14.5, 23.5, 9.5, 18, 0, .025, '#bcae90', TIJOLO); }

// ---------- no caminho: cobertura para não ficar campo aberto ----------
sacos(-3.4, -.6, -12.6, -12.0); sacos(2.2, 5.0, 11.6, 12.2); sacos(-9.6, -9.0, -3, -.2); sacos(10.4, 11.0, 2.2, 5.0); barreira(5.6, -11.6, true); barreira(-6.4, 12.2, true); barreira(11.2, -4.6, false); barreira(-11.2, 4.4, false); barreira(8, 21, true); barreira(-7, -21, true);
caixote(-8.6, -8.6, 1.3, 1.2); caixote(-7.4, -8.9, 1, .5); caixote(9.0, 8.4, 1.3, 1.2); caixote(9.1, 9.8, 1, .5); caixote(1.8, -17.6, 1.2, 1.1); caixote(-2.6, 17.4, 1.2, 1.1); caixote(27, 2.6, 1.3, 1.2); caixote(-27.4, -3, 1.3, 1.2);
pedra(24.6, -2.6, 1.7, 1.9, 1.4); pedra(26.4, -1.4, .9, .9); pedra(-24.2, 2.4, 1.7, 1.8, 1.3); pedra(-10.4, -23.4, 1.3, 1.4); pedra(10.8, 25.4, 1.4, 1.5); pedra(17.6, -3.0, 1.1, 1.2); pedra(-17.4, -2.2, 1.2, 1.25); pedra(-9.4, 25, .9, .8);
// fardos de feno
for (const [x, z, X] of [[17.4, 3.4, 1], [19.2, 4.6, 0], [-17.4, 4.0, 1], [6.6, -24.4, 0], [-5.4, 26.2, 1]]) { const g = new T.CylinderGeometry(1, 1, 2, 14); if (X) g.rotateZ(PI / 2); else g.rotateX(PI / 2); malhaSolta(g, '#e8bf4c', TABUA, x, .62, z, X ? .65 : .62, .62, X ? .62 : .65, 0, 0, .35); solido(x - (X ? .63 : .5), x + (X ? .63 : .5), z - (X ? .5 : .63), z + (X ? .5 : .63), 0, 1.18); }
// caminhonete
{ const x = 9.6, z = -21, V = '#f04f3c', E = '#2b3038'; bloco(x - 2.5, x + 2.5, z - .95, z + .95, .42, 1.02, V, LISO); bloco(x - .3, x + 1.1, z - .88, z + .88, 1.02, 1.78, V, LISO); ve(x + 1.08, x + 1.13, z - .74, z + .74, 1.12, 1.66, '#9fd8ef'); ve(x - .33, x - .28, z - .74, z + .74, 1.16, 1.62, '#9fd8ef'); ve(x - .08, x + .92, z - .91, z + .91, 1.16, 1.64, '#9fd8ef'); ve(x - 2.35, x - .42, z - .8, z + .8, 1.02, 1.03, E); for (const s of [-1, 1]) bloco(x - 2.5, x - .3, z + s * .9 - .06, z + s * .9 + .06, 1.02, 1.36, V, LISO); ve(x - 2.62, x + 2.62, z - .98, z + .98, .40, .56, '#e9ebed'); for (const s of [-.62, .62]) ve(x + 2.5, x + 2.54, z + s - .18, z + s + .18, .68, .88, '#fff3c4');
  for (const a of [-1.55, 1.6]) for (const s of [-1, 1]) { const g = new T.CylinderGeometry(1, 1, 2, 14); g.rotateX(PI / 2); malhaSolta(g, E, LISO, x + a, .42, z + s * .84, .42, .42, .15); malhaSolta(g, '#d6d9dc', LISO, x + a, .42, z + s * .9, .2, .2, .12); } solido(x - 2.5, x + 2.5, z - .95, z + .95, 0, .5); }
for (const [x, z, e, c] of [[-9.5, -16.5, 1.1], [11.6, 15.2, 1.05, '#78b83a'], [-28.4, -8.4, 1.15], [28.2, 7.0, 1.1, '#78b83a'], [-13, 26.8, 1.1], [16.8, 27.2, 1], [22, -26.6, 1.1, '#78b83a'], [-16.6, -27.4, 1], [28, -25.4, .95], [-10.6, 8.6, .9, '#78b83a'], [12.4, -1.0, .95]]) arvore(x, z, e, c);
for (const [x, z, e] of [[-28.6, -26.8, 1.2], [-25.6, -28.4, 1], [-29, -21.4, 1.05], [28.4, 26.8, 1.2], [25.4, 28.6, 1], [29, 21.6, 1.05], [-28.8, 25.6, 1.1], [-25.2, 28.4, .95], [5.4, 28.6, 1], [-3.6, -29.2, .95]]) pinheiro(x, z, e);
// arbustos (só desenho, dá para passar)
for (let i = 0; i < 34; i++) { const l = i % 4, u = sorte(-29, 29), v = 30.4 - sorte(0, 1.4), x = l < 2 ? u : l === 2 ? v : -v, z = l === 0 ? v : l === 1 ? -v : u, r = sorte(.4, .75); malhaSolta(bola, i % 3 ? '#4d9e3c' : '#7dbd3f', FOLHA, x, r * .5, z, r, r * .8, r, i, .12, .5); }

// ---------- borda: mureta de pedra, barranco e praia ----------
{ const L = LADO, P = '#b9b2a4'; for (const s of [-1, 1]) { const a = min(s * L, s * (L - .5)), b = max(s * L, s * (L - .5)); bloco(-L, L, a, b, 0, .95, P, TIJOLO, LISO, '#d9d2c2'); bloco(a, b, -L + .5, L - .5, 0, .95, P, TIJOLO, LISO, '#d9d2c2'); for (let i = -4; i <= 4; i++) { const u = i * 8 - (i === 4 ? .25 : i === -4 ? -.25 : 0), m = (a + b) / 2; ve(u - .42, u + .42, m - .42, m + .42, 0, 1.35, P, TIJOLO, LISO, '#e6dfcf'); if (abs(i) < 4) ve(m - .42, m + .42, u - .42, u + .42, 0, 1.35, P, TIJOLO, LISO, '#e6dfcf'); } }
  const q = [-L, L]; for (const s of q) { const c = '#a98d6a', e = [.7, 1, 1, .7]; if (s > 0) { quad([-L - 1, -2.6, s + 1.2], [-L, 0, s], [L, 0, s], [L + 1, -2.6, s + 1.2].map(v => v), c, PEDRA, e); quad([s + 1.2, -2.6, L + 1], [s, 0, L], [s, 0, -L], [s + 1.2, -2.6, -L - 1], c, PEDRA, e); } else { quad([L + 1, -2.6, s - 1.2], [L, 0, s], [-L, 0, s], [-L - 1, -2.6, s - 1.2], c, PEDRA, e); quad([s - 1.2, -2.6, -L - 1], [s, 0, -L], [s, 0, L], [s - 1.2, -2.6, L + 1], c, PEDRA, e); } }
  for (let i = 0; i < 46; i++) { const l = i % 4, u = sorte(-L, L), v = L + sorte(.8, 3.4), r = sorte(.5, 1.5); malhaSolta(bola, '#a0907a', PEDRA, l < 2 ? u : l === 2 ? v : -v, -2.2, l === 0 ? v : l === 1 ? -v : u, r, r * .7, r, i, .14, .4); } }

// peça apoiada em cima de outra (a cabine na caminhonete, caixa em cima de caixa) não tem vão embaixo: sem isso a câmera acharia que é um teto baixo
for (let v = 0; v < 3; v++) for (const s of SOLIDOS) if (s.de === undefined && s.y0 > .1) for (const q of SOLIDOS) if (q !== s && q.de === undefined && q.y0 < s.y0 && q.y1 > s.y0 - .06 && q.y1 < s.y1 && q.x0 <= s.x0 + .08 && q.x1 >= s.x1 - .08 && q.z0 <= s.z0 + .08 && q.z1 >= s.z1 - .08) s.y0 = q.y0;

// ---------- caminhos de terra, pintados numa textura ----------
const CAMINHOS = [[[0, -31], [0, -20], [-.6, -9], [0, -5]], [[0, 31], [0, 20], [1.4, 9], [1.2, 5]], [[0, -9], [-8.6, -6.6], [-9, 6.4], [0, 8.6], [8.8, 6.6], [9.4, -7], [0, -9]], [[-9, 2], [-20, 0], [-31, 0]], [[9, 0], [20, .4], [31, 0]], [[-7, -8], [-12.4, -15], [-9, -26]], [[8, -8], [14, -7], [23, -7], [22.6, -22]], [[-8, 8], [-14, 6.4], [-19.6, 7.4]], [[8, 8], [13, 6.6], [19.2, 7.4], [19.2, 20], [10, 21]]];
const pintura = () => { const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), e = N / (LADO * 2), p = ([x, z]) => [(x + LADO) * e, (z + LADO) * e]; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = g.lineJoin = 'round';
  for (const [l, cor] of [[3.4, '#500'], [2.7, '#a00'], [2.0, '#f00']]) { g.strokeStyle = cor; g.lineWidth = l * e; g.filter = 'blur(5px)'; for (const k of CAMINHOS) { g.beginPath(); g.moveTo(...p(k[0])); for (let i = 1; i < k.length - 1; i++) { const a = p(k[i]), b = p(k[i + 1]); g.quadraticCurveTo(a[0], a[1], i === k.length - 2 ? b[0] : (a[0] + b[0]) / 2, i === k.length - 2 ? b[1] : (a[1] + b[1]) / 2); } g.stroke(); } }
  g.globalCompositeOperation = 'lighter'; g.fillStyle = '#c00'; g.filter = 'blur(9px)'; for (const [x, z, a, b] of [[19, -14.6, 8, 7], [-20, -14.6, 5.5, 3.6], [-19.7, 14.2, 8.4, 6.8]]) { g.beginPath(); g.ellipse(...p([x, z]), a * e, b * e, 0, 0, 7); g.fill(); }
  g.filter = 'blur(4px)'; g.fillStyle = '#0f0'; for (const s of SOLIDOS) if (s.pedra) { const m = [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2]; g.beginPath(); for (const q of s.pedra.niveis[0]) g.lineTo(...p(q.map((v, i) => m[i] + (v - m[i]) * .9))); g.fill(); } else if (s.y0 < .1 && s.x1 - s.x0 < 30 && s.z1 - s.z0 < 30) { const [a, b] = p([s.x0 - .1, s.z0 - .1]); g.fillRect(a, b, (s.x1 - s.x0 + .2) * e, (s.z1 - s.z0 + .2) * e); } // sombra de contato
  return c; };

const RUIDO = `float ha(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}`;
const injeta = (m, antes, corpoCor, vert = '', vAntes = '') => { m.onBeforeCompile = s => { Object.assign(s.uniforms, m.userData.u || {}); s.vertexShader = 'varying vec3 vMu;varying vec3 vNo;' + vAntes + '\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 mu_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nmu_=instanceMatrix*mu_;\n#endif\nvMu=(modelMatrix*mu_).xyz;vNo=objectNormal;' + vert); s.fragmentShader = 'varying vec3 vMu;varying vec3 vNo;' + antes + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + corpoCor); }; return m; };

export function criarCenario(s, cam, r) {
  r.toneMapping = T.NoToneMapping; s.fog = new T.Fog('#bfe6f7', 70, 330);
  // duas sombras: a do mapa é calculada uma vez só; a dos bonecos, a cada quadro
  const alvoL = 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )'; const pedaco = T.ShaderChunk.lights_fragment_begin; if (pedaco.includes(alvoL)) {
    // sombra leve: 4 leituras em vez de 17, uma vez por sol. A dos bonecos só é lida perto deles
    T.ShaderChunk.lights_fragment_begin = pedaco.replace(alvoL, '( UNROLLED_LOOP_INDEX == 0 ? sombraLeve() : 1.0 )');
    T.ShaderChunk.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
float le4(sampler2D m,vec2 tam,vec2 uv,float z){vec2 p=uv*tam-.5,f=fract(p),b=(floor(p)+.5)/tam,e=1./tam;
return mix(mix(texture2DCompare(m,b,z),texture2DCompare(m,b+vec2(e.x,0.),z),f.x),mix(texture2DCompare(m,b+vec2(0.,e.y),z),texture2DCompare(m,b+e,z),f.x),f.y);}
float sombraLeve(){vec3 a=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w,b=vDirectionalShadowCoord[1].xyz/vDirectionalShadowCoord[1].w;float s=1.;
if(all(greaterThan(a,vec3(0.)))&&all(lessThan(a,vec3(1.))))s=le4(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,a.xy,a.z+directionalLightShadows[0].shadowBias);
if(s>0.&&all(greaterThan(b,vec3(0.)))&&all(lessThan(b,vec3(1.))))s=min(s,le4(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,b.xy,b.z+directionalLightShadows[1].shadowBias));return s;}
#elif defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
float sombraLeve(){vec3 a=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;if(any(lessThan(a,vec3(0.)))||any(greaterThan(a,vec3(1.))))return 1.;
vec2 tam=directionalLightShadows[0].shadowMapSize,p=a.xy*tam-.5,f=fract(p),b=(floor(p)+.5)/tam,e=1./tam;float z=a.z+directionalLightShadows[0].shadowBias;
return mix(mix(texture2DCompare(directionalShadowMap[0],b,z),texture2DCompare(directionalShadowMap[0],b+vec2(e.x,0.),z),f.x),mix(texture2DCompare(directionalShadowMap[0],b+vec2(0.,e.y),z),texture2DCompare(directionalShadowMap[0],b+e,z),f.x),f.y);}
#endif
`; } else console.error('sombra: trecho não achado');
  s.add(new T.HemisphereLight('#dff1ff', '#c4b48c', 1.95)); const DIR = new T.Vector3(-.50, .78, -.42).normalize();
  const sol = new T.DirectionalLight('#fff0cf', 2.6); sol.position.copy(DIR).multiplyScalar(70); sol.castShadow = true; sol.shadow.mapSize.setScalar(aparelho.fraco ? 1536 : 3072); Object.assign(sol.shadow.camera, { left: -46, right: 46, top: 40, bottom: -40, near: 10, far: 130 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .05; sol.shadow.radius = 1.6;
  const perto = new T.DirectionalLight('#000000', 1); perto.castShadow = true; perto.shadow.mapSize.set(1024, 1024); Object.assign(perto.shadow.camera, { near: 1, far: 60 }); perto.shadow.bias = -.0012; perto.shadow.normalBias = .02; perto.shadow.radius = 2; s.add(sol, sol.target, perto, perto.target);

  // peças
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.setAttribute('tipo', new T.Float32BufferAttribute(tipo, 1));
  const mapa = new T.Mesh(g, injeta(new T.MeshLambertMaterial({ vertexColors: true }), 'varying float vTi;' + RUIDO + `
float li(float u,float w){float f=fwidth(u),a=abs(fract(u-.5)-.5);return (1.-smoothstep(w,w+f*1.4,a))*(1.-smoothstep(.25,.7,f));}
vec3 det(vec3 c){vec3 n=abs(vNo);vec2 p=n.y>.55?vMu.xz:(n.x>n.z?vMu.zy:vMu.xy);int t=int(vTi+.5);
if(t==1||t==2){if(t==2||(n.y>.55&&t==1))p=p.yx;float v=p.y/.23,k=floor(v),o=ha(vec2(k,3.))*2.;float j=p.x/2.3+o;c*=.90+.18*ha(vec2(k,floor(j)));c*=.95+.09*no(vec2(p.x*1.6,p.y*26.))*(1.-smoothstep(.2,1.,fwidth(p.y)*26.));c*=1.-.42*max(li(v,.035),li(j,.006));}
else if(t==3){float v=p.y/.24,k=floor(v),u=p.x/.52+.5*mod(k,2.);c*=.90+.18*ha(vec2(k,floor(u)));c=mix(c,c*1.22+.03,max(li(v,.05),li(u,.024))*.65);}
else if(t==4){float f=fwidth(p.x)/.24;c*=1.-.24*smoothstep(.1,.9,.5+.5*sin(p.x/.24*6.2832))*(1.-smoothstep(.2,.6,f));}
else if(t==5){float v=p.y/.36,k=floor(v),u=p.x/.34+.5*mod(k,2.);c*=.88+.2*ha(vec2(k,floor(u)));float b=fract(v),a=abs(fract(u)-.5);c*=1.-.38*smoothstep(.0,.25,b-.72-.25*(.25-a*a)*1.)*(1.-smoothstep(.2,.6,fwidth(v)));c*=1.-.2*li(u,.03);}
else if(t==6){c*=.92+.13*no(p*1.7)+.05*no(p*9.);}
else if(t==7){c*=.84+.22*no(vMu.xz*1.4+vMu.y*2.)+.1*no(vMu.xy*6.);}
else if(t==8){c*=.86+.26*no(vMu.xz*3.4+vMu.y*4.1);c=mix(c,c*vec3(1.25,1.2,.7),max(0.,vNo.y)*.5);}
return c;}`, 'diffuseColor.rgb=det(diffuseColor.rgb);', 'vTi=tipo;', 'attribute float tipo;varying float vTi;')); mapa.castShadow = mapa.receiveShadow = true; s.add(mapa);

  // chão de grama com caminhos
  const tex = new T.CanvasTexture(pintura()); tex.flipY = false; tex.anisotropy = 4; const mc = new T.MeshLambertMaterial({ color: '#ffffff' }); mc.userData.u = { pinta: { value: tex } };
  const chao = new T.Mesh(new T.PlaneGeometry(LADO * 2, LADO * 2).rotateX(-PI / 2), injeta(mc, 'uniform sampler2D pinta;' + RUIDO, `{vec2 p=vMu.xz;vec4 k=texture2D(pinta,p/${LADO * 2}.+.5);float a=no(p*.16),b=no(p*.9+7.),d=no(p*5.);
vec3 v=mix(vec3(.155,.40,.060),vec3(.30,.56,.075),smoothstep(.25,.75,a*.65+b*.35));v*=.90+.18*d;v=mix(v,v*1.18,step(.62,no(p*2.2+3.))*.5);
vec3 t=mix(vec3(.62,.41,.215),vec3(.74,.53,.30),b);t*=.93+.13*d;t=mix(t,t*.80,step(.80,no(p*4.1+11.)));float m=smoothstep(.42,.52,k.r+(d-.5)*.30+(b-.5)*.22);
v*=1.-.28*smoothstep(.12,.42,k.r)*(1.-m);diffuseColor.rgb=mix(v,t,m)*(1.-.40*k.g);}`)); chao.receiveShadow = true; s.add(chao);

  // tufos de grama e flores
  let grama = null;
  { const b = [], c = [], n = []; for (const [a, h, i] of [[0, .24, .06], [2.1, .19, .09], [4.2, .21, .08]]) { const x = cos(a) * .05, z = sin(a) * .05, px = -sin(a) * .028, pz = cos(a) * .028; b.push(x - px, 0, z - pz, x + px, 0, z + pz, x + cos(a) * i, h, z + sin(a) * i); c.push(.20, .46, .06, .20, .46, .06, .40, .68, .12); n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); }
    const mg = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); mg.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); }; const gt = new T.BufferGeometry(); gt.setAttribute('position', new T.Float32BufferAttribute(b, 3)); gt.setAttribute('color', new T.Float32BufferAttribute(c, 3)); gt.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    const px = tex.image.getContext('2d').getImageData(0, 0, 1024, 1024).data, N = 5200, I = new T.InstancedMesh(gt, mg, N), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Vector3(), o = new T.Vector3(), Y = new T.Vector3(0, 1, 0); let k = 0;
    for (let i = 0; i < 24000 && k < N; i++) { const x = sorte(-31.3, 31.3), z = sorte(-31.3, 31.3), j = (floor((z + LADO) * 16) * 1024 + floor((x + LADO) * 16)) * 4; if (px[j] > 60 || px[j + 1] > 30 || (abs(x) < 6.2 && abs(z) < 4.7) || (x > -27 && x < -12.5 && z > 8.5 && z < 20) || (x > 14 && x < 24 && z > 9 && z < 18.5) || sin(x * .55 + 1) * cos(z * .47) + sorte(-.6, .9) < 0) continue; const f = sorte(.7, 1.5); M.compose(o.set(x, 0, z), q.setFromAxisAngle(Y, sorte(0, 6.28)), e.set(f, f * sorte(.8, 1.25), f)); I.setMatrixAt(k++, M); }
    I.count = k; grama = I; I.receiveShadow = true; I.frustumCulled = false; s.add(I); }

  // praia, mar, céu, nuvens e ilhas longe
  let nuvem = null, montes = null;
  const areia = new T.Mesh(new T.CircleGeometry(1, 96).rotateX(-PI / 2), new T.MeshLambertMaterial({ color: '#f3dda3' })); { const p = areia.geometry.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 / max(abs(cos(a)), abs(sin(a))), f = (LADO + 6) * min(q, 1.32) + sin(a * 7) * 1.3 + sin(a * 13 + 1) * .7; p.setXYZ(i, cos(a) * f, 0, sin(a) * f); } } areia.position.y = -2.25; s.add(areia);
  const tempo = { value: 0 }, mar = new T.Mesh(new T.PlaneGeometry(1000, 1000).rotateX(-PI / 2), new T.ShaderMaterial({ uniforms: { t: tempo, meio: { value: new T.Vector2() }, lado: { value: 36 } }, vertexShader: 'varying vec2 m;void main(){vec4 p=modelMatrix*vec4(position,1.);m=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec2 m;uniform float t,lado;uniform vec2 meio;${RUIDO}void main(){vec2 w=m-meio,a=abs(w);float d=max(max(a.x,a.y),length(w)*.76)-lado;float n=no(m*.10+t*.12);vec3 c=mix(vec3(.16,.72,.78),vec3(.04,.42,.68),smoothstep(0.,34.,d+n*8.));c=mix(c,vec3(.62,.86,.94),smoothstep(90.,360.,length(w)-lado+36.));float e=smoothstep(.62,.68,no(m*.42+vec2(t*.25,-t*.18)))*.16*(1.-smoothstep(20.,120.,length(w)-lado+36.));c+=e;c=mix(c,vec3(.96,1.,1.),(1.-smoothstep(1.4,2.2,abs(d-2.2+sin(t*.7)*.7+n*2.4)))*.75);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); mar.position.y = -2.45; mar.renderOrder = 4; s.add(mar);
  const ceu = new T.Mesh(new T.SphereGeometry(370, 24, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { d: { value: DIR } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 v;uniform vec3 d;void main(){vec3 q=normalize(v);float h=max(0.,q.y);vec3 c=mix(vec3(.66,.88,.96),vec3(.13,.44,.86),pow(min(1.,h*1.5),.62));float s=max(0.,dot(q,d));c+=vec3(1.,.82,.5)*(pow(s,24.)*.22+smoothstep(.9985,.9992,s));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); ceu.renderOrder = 5; /* por último: só pinta onde sobrou */ ceu.frustumCulled = false; s.add(ceu);
  { const partes = (lista, mat) => { const P = [], N = []; for (const [geo, x, y, z, a, b, c] of lista) { const q = geo.index ? geo.toNonIndexed() : geo.clone(); q.scale(a, b, c); q.translate(x, y, z); q.computeVertexNormals(); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); } const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(P, 3)); f.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); const m = new T.Mesh(f, mat); m.frustumCulled = false; m.renderOrder = 3; s.add(m); return m; };
    const nuvens = [], ilhas = [], redonda = new T.IcosahedronGeometry(1, 2), monte = new T.ConeGeometry(1, 1, 9, 3); for (let i = 0; i < 11; i++) { const a = i * .571 + sorte(0, .3), d = sorte(170, 260), y = sorte(48, 92), e = sorte(9, 16); for (let j = 0; j < 5; j++) nuvens.push([redonda, sin(a) * d + (j - 2) * e * .75 * cos(a), y + sorte(-.1, .25) * e, cos(a) * d - (j - 2) * e * .75 * sin(a), e * (1 - abs(j - 2) * .22), e * .52 * (1 - abs(j - 2) * .2), e * (1 - abs(j - 2) * .22)]); }
    for (const [a, d, h, l] of [[.5, 230, 34, 46], [.72, 250, 22, 40], [2.3, 240, 40, 44], [3.7, 230, 26, 52], [4.0, 250, 44, 40], [5.4, 240, 30, 50]]) ilhas.push([monte, sin(a) * d, h / 2 - 3, cos(a) * d, l, h, l]);
    nuvem = partes(nuvens, new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#8fb4cc', emissiveIntensity: .55, fog: false })); montes = partes(ilhas, new T.MeshLambertMaterial({ color: '#5fa870', flatShading: true })); }

  // modo leve: o chão já com luz e sombra vira uma foto só, e a sombra dos bonecos vira uma mancha no pé
  let foto = null, leve = false; const chaoCheio = chao.material;
  const fotografar = () => {
    const L = aparelho.fraco ? 1024 : 2048, rt = new T.WebGLRenderTarget(L, L, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, depthBuffer: false }); rt.texture.anisotropy = 4;
    const k = new T.OrthographicCamera(-LADO, LADO, LADO, -LADO, 1, 100); k.position.set(0, 50, 0); k.up.set(0, 0, -1); k.lookAt(0, 0, 0); const some = [], pv = perto.visible, fog = s.fog;
    for (const o of s.children) if (o !== chao && !o.isLight && o.visible) { o.visible = false; some.push(o); }
    const m = chaoCheio.clone(), f = chaoCheio.onBeforeCompile; m.userData.u = chaoCheio.userData.u; m.onBeforeCompile = x => { f(x); x.fragmentShader = x.fragmentShader.replace(/}\s*$/, 'gl_FragColor=vec4(sqrt(clamp(gl_FragColor.rgb,0.,1.)),1.);}'); }; m.customProgramCacheKey = () => 'foto';
    perto.visible = false; s.fog = null; chao.material = m; r.setRenderTarget(rt); r.render(s, k); r.setRenderTarget(null); for (const o of some) o.visible = true; perto.visible = pv; s.fog = fog; m.dispose();
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 100 + Math.random() * 56; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
    const grao = new T.CanvasTexture(c); grao.wrapS = grao.wrapT = T.RepeatWrapping;
    foto = new T.MeshBasicMaterial({ map: rt.texture }); foto.onBeforeCompile = x => { x.uniforms.grao = { value: grao }; x.fragmentShader = 'uniform sampler2D grao;\n' + x.fragmentShader.replace('#include <map_fragment>', 'vec3 q=texture2D(map,vMapUv).rgb;diffuseColor.rgb*=q*q*(.72+.56*texture2D(grao,vMapUv*14.).r);'); };
  };
  const manchas = []; { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 4, 32, 32, 32); d.addColorStop(0, '#000'); d.addColorStop(.45, '#000a'); d.addColorStop(1, '#0000'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); const m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), q = new T.PlaneGeometry(.95, 1.25).rotateX(-PI / 2);
    for (let i = 0; i < 8; i++) { const o = new T.Mesh(q, m); o.visible = false; o.rotation.y = Math.atan2(DIR.x, DIR.z); s.add(o); manchas.push(o); } }
  const usaLeve = () => { if (leve && !foto) fotografar(); chao.material = leve ? foto : chaoCheio; perto.visible = !leve; for (const o of manchas) o.visible = leve; };
  // modo bem leve: cada ponta do mapa já sai com a luz pronta, sem conta por ponto da tela; some a grama e as nuvens, e o mar vira cor lisa
  const luzPronta = (P, N, C, V) => { const k = new Float32Array(C.length), ceuC = new T.Color('#dff1ff'), terra = new T.Color('#c4b48c'), luz = new T.Color('#fff0cf'), a = new T.Color();
    for (let i = 0; i < C.length; i += 3) { a.copy(terra).lerp(ceuC, N[i + 1] * .5 + .5).multiplyScalar(1.95); const l = max(0, N[i] * DIR.x + N[i + 1] * DIR.y + N[i + 2] * DIR.z) * 2.6, v = (.94 + .10 * abs(sin(P[i] * 1.7 + P[i + 2] * 2.3 + V[i / 3]))) * (P[i + 1] < .15 && abs(N[i + 1]) < .5 ? .80 : 1) / PI; k[i] = C[i] * (a.r + luz.r * l) * v; k[i + 1] = C[i + 1] * (a.g + luz.g * l) * v; k[i + 2] = C[i + 2] * (a.b + luz.b * l) * v; } return k; };
  let turbo = false, mapaLeve = null, marLeve = null; const mapaCheio = mapa.material, marCheio = mar.material;
  const usaTurbo = () => {
    if (turbo && !mapaLeve) {
      const k = luzPronta(g.attributes.position.array, g.attributes.normal.array, g.attributes.color.array, g.attributes.tipo.array);
      const q = new T.BufferGeometry(); q.setAttribute('position', g.attributes.position); q.setAttribute('color', new T.BufferAttribute(k, 3)); q.boundingSphere = g.boundingSphere; mapaLeve = { g: q, m: new T.MeshBasicMaterial({ vertexColors: true }) }; marLeve = new T.MeshBasicMaterial({ color: '#1fa3bd' });
    }
    mapa.geometry = turbo ? mapaLeve.g : g; mapa.material = turbo ? mapaLeve.m : mapaCheio; mar.material = turbo ? marLeve : marCheio; if (nuvem) nuvem.visible = !turbo; grama.visible = !turbo && !naIlha; api.aoMudar?.();
  };
  let n = 0; const meio = new T.Vector3(), semSombra = [];
  let naIlha = false; const cheia = grama.count, api = { luzPronta, material: mapaCheio, RUIDO, injeta, get modo() { return { leve, turbo }; },
    // vai para a ilha do Battle Royale (centro x, z e meio lado) ou volta para o mapa pequeno: o céu, o mar e a neblina vão junto
    ilha(c) { naIlha = !!c; const [x, z, l] = c || [0, 0, LADO]; mar.position.x = x; mar.position.z = z; marCheio.uniforms.meio.value.set(x, z); marCheio.uniforms.lado.value = l + 4; mar.scale.setScalar(c ? 1.9 : 1); for (const o of [ceu, nuvem, montes]) if (o) { o.position.set(x, 0, z); o.scale.setScalar(c ? 1.75 : 1); } mapa.visible = chao.visible = areia.visible = !c; grama.visible = !c && !turbo; s.fog.near = c ? 90 : 70; s.fog.far = c ? 520 : 330; cam.far = c ? 760 : 420; cam.updateProjectionMatrix(); },
     DIR, bonecos: [], corpos: [], grama, leve(sim) { leve = sim; grama.count = sim ? 2200 : cheia; if (n > 2) usaLeve(); }, turbo(sim) { turbo = sim; if (n > 2) usaTurbo(); }, aliviar(n) { if (api.grama) api.grama.count = n < 2 ? api.grama.count : n < 4 ? Math.min(api.grama.count, 1500) : 0; }, passo(p, c, dt = 0) {
    tempo.value += dt; n++; if (naIlha) ceu.position.set(cam.position.x, 0, cam.position.z);
    if (n === 1) { s.traverse(o => { if (o !== mapa && o.castShadow && o.isMesh) { semSombra.push(o); o.castShadow = false; } }); return; } // 1º quadro: só o mapa entra na sombra fixa
    if (n === 2) { sol.shadow.autoUpdate = false; mapa.castShadow = false; for (const o of semSombra) o.castShadow = !o.userData.leve; }
    if (n === 3) { usaLeve(); usaTurbo(); }
    if (leve) { for (let i = 0; i < 8; i++) { const b = api.corpos[i], o = manchas[i]; o.visible = !!b && !b.ceu && b.raiz.visible; /* sem corpo, sem mancha */ if (o.visible) { const a = max(0, b.pos.y - b.solo); o.position.set(b.pos.x - DIR.x * (.18 + a * .6), b.solo + .015, b.pos.z - DIR.z * (.18 + a * .6)); o.scale.setScalar(max(.4, 1 - a * .4)); } } return; }
    // a sombra que se mexe cobre ele e, se couber, o outro boneco
    let q = 5; meio.copy(p); for (const b of api.bonecos) { const d = b.distanceTo(p); if (d < 34) { meio.lerp(b, .5); q = d < 6 ? 6 : d < 16 ? 11 : 20; } } const k = perto.shadow.camera; if (k.right !== q) { k.left = k.bottom = -q; k.right = k.top = q; k.updateProjectionMatrix(); }
    perto.target.position.copy(meio); perto.position.copy(meio).addScaledVector(DIR, 28);
  } };
  return api;
}
