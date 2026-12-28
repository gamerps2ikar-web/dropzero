// O mapa pequeno (a arena): um quadrado de 64 m, colorido, com casa no meio, galpão, contêineres, mirante e ruínas. As peças de montar ficam em pecas.js.
import { aparelho } from './aparelho.js';
import { PECAS, desenhaEm, novoAlvo, fecha, malha, malhaLeve, materialLeve, LUZ } from './pecas.js';
import { criarAr, texturas, texs, TEX, TEX_UV } from './ar.js';
const T = window.THREE, { sin, cos, min, max, abs, PI, floor } = Math;
export const LADO = 32;
const { quad, ve, solido, bloco, piso, viga, rampa, escada, parede, malhaSolta, telhado, calha, chamine, oculo, toldo, guarda, poste, banco, placa, letreiro, grafite, mesa, cama, sofa, estante, armario, cozinha, geladeira, tapete, lustre, quadro, prateleira, palete, empilhadeira, caixote, tambor, arvore, pinheiro, pedra, moita, canteiro, feno, sacos, barreira, conteiner, carro, em, perto, bola, bolinha, cilindro, cano, sorte, TIPO } = PECAS, { LISO, TABUA, TABUA_EM_PE, TIJOLO, ONDA, TELHA, CIMENTO, PEDRA, FOLHA, REBOCO } = TIPO;
const DENTRO = [[-5.9, 5.9, -4.4, 4.4, 5.95], [-26.9, -12.6, 8.6, 19.9, 4.5], [24.1, 26.3, -20.45, -14.35, 2.55]]; // onde o sol não entra

const arena = () => {
  // ---------- casa do meio: térreo aberto dos lados, escada por fora, andar de cima com janelas de pular ----------
  { const A = '#f0c98a', B2 = '#5cc9bd', M = '#fff6e3', base = '#b7ab98', V = '#2f7f86', R = '#d2603f', y = 3.16;
    piso(-6.1, 6.1, -4.6, 4.6, '#b98a5a', TABUA);
    parede('x', -4.5, -6, 6, 0, 3.0, [[-3.7, 1.7, .95, 2.2], [0, 2.0, 0, 2.45], [3.7, 1.7, .95, 2.2]], A, REBOCO, M, .2, { fora: -1, base, ven: R, flor: true }); parede('x', 4.5, -6, 6, 0, 3.0, [[-3.7, 1.7, .95, 2.2], [1.2, 2.0, 0, 2.45]], A, REBOCO, M, .2, { fora: 1, base, ven: R, luz: true });
    parede('z', -6, -4.4, 4.4, 0, 3.0, [[-1.6, 1.8, .95, 2.2], [2.2, 1.7, 0, 2.4]], A, REBOCO, M, .2, { fora: -1, base, ven: R, porta: V, luz: true }); parede('z', 6, -4.4, 4.4, 0, 3.0, [[3.4, 1.2, 0, 2.4]], A, REBOCO, M, .2, { fora: 1, base });
    parede('z', 2.5, -4.4, 4.4, 0, 3.0, [[-3.0, 1.5, 0, 2.4], [2.5, 1.6, 0, 2.4]], '#f7e3bd', LISO, M, .16); // divisórias de parede a parede, sempre no vão entre as janelas
    bloco(-6.12, 6.12, -4.62, 4.62, 3.0, y, '#8a5c38', TABUA, TABUA, '#c39561');
    parede('x', -4.5, -6, 6, y, 6.0, [[-3.4, 2.2, .45, 2.2], [0, 1.6, .95, 2.1], [3.4, 2.2, .45, 2.2]], B2, TABUA, M, .2, { fora: -1, ven: V }); parede('x', 4.5, -6, 6, y, 6.0, [[-2.8, 2.2, .45, 2.2], [2.8, 2.2, .45, 2.2]], B2, TABUA, M, .2, { fora: 1, ven: V });
    parede('z', -6, -4.4, 4.4, y, 6.0, [[-2.1, 1.6, .45, 2.2]], B2, TABUA, M, .2, { fora: -1, ven: V }); parede('z', 6, -4.4, 4.4, y, 6.0, [[1.6, 1.4, 0, 2.3], [-2.4, 1.4, .95, 2.1]], B2, TABUA, M, .2, { fora: 1, ven: V, luz: true });
    parede('x', .3, -5.9, 5.9, y, 6.0, [[-2.6, 1.5, 0, 2.3], [3.6, 1.5, 0, 2.3]], '#f3dcb0', LISO, M, .14); parede('z', 1.55, -4.4, .23, y, 6.0, [], '#f3dcb0', LISO, M, .14);
    bloco(-6.12, 6.12, -4.62, 4.62, 6.0, 6.14, '#f7ead0', TABUA); telhado(-6.6, 6.6, -5.2, 5.2, 6.14, 2.5, '#e2603a', TELHA); calha(-6.6, 6.6, -5.2, 5.2, 6.14); chamine(3.4, -1.7, 7.4, 9.5); for (const s of [-1, 1]) oculo('z', s * 6.6, 0, 7.35, s, V);
    for (const x of [-6, 6]) for (const z of [-4.5, 4.5]) ve(x - .17, x + .17, z - .17, z + .17, 0, 6.05, M);
    escada(6.14, 7.74, -5.58, .5, 0, y, 19, 'z', '#a9713d', '#d39a5c'); bloco(6.10, 7.74, .5, 2.7, 3.0, y, '#a9713d', TABUA, TABUA, '#d39a5c'); for (const z of [.7, 2.5]) bloco(7.45, 7.65, z - .1, z + .1, 0, 3.0, '#8a5c38'); guarda(7.66, 7.76, .5, 2.72, y); guarda(6.14, 7.66, 2.62, 2.72, y);
    for (const x of [-1.75, 1.75]) bloco(x - .09, x + .09, -6.5, -6.32, 0, 2.62, M); rampa(-2.0, 2.0, -6.7, -4.62, 2.62, 2.7, 2.98, 'z', M, TABUA, '#e2603a', TELHA); // cobertura da porta
    // térreo: sala de um lado, cozinha do outro; o corredor entre as portas fica livre
    tapete(-4.8, -2.0, -2.7, -.1, '#c8473c', '#e9c27a'); sofa(-3.4, .72, 2, .04, '#3a8fd0'); mesa(-3.4, -1.3, 1.1, .65, '#9c6a3f', .04); estante(-5.72, -3.55, 1, .04, 1.4); caixote(-5.0, 3.6, 1.0, 1.0, .04); lustre(-3.4, -1.3, 3.0);
    cozinha(4.2, 6.9, -.9, 3, .04); geladeira(5.5, -3.1, 3, .04); mesa(3.3, -1.5, 1.0, 1.5, '#b9783f', .04); tapete(3.0, 5.4, 1.4, 3.2, '#2f7f86', '#8fd0c8'); quadro('z', 2.42, -.6, 1.3, -1, .8, .6, '#f5c945', '#e8543c'); lustre(4.1, -1.5, 3.0); lustre(4.1, 2.4, 3.0); lustre(-1.6, 2.4, 3.0);
    // andar de cima
    cama(-4.72, -.35, y, '#d8563f', 1); armario(-1.0, 4.08, 2, y); sofa(.62, 3.92, 2, y, '#e8a23f'); mesa(5.3, -.9, .8, 1.4, '#9c6a3f', y); estante(-5.72, -3.65, 1, y, 1.2); tapete(2.2, 4.6, -3.2, -1.2, '#7a5ac8', '#cbb8f0', y); tapete(-4.4, -2.4, 1.6, 3.6, '#2f7f86', '#8fd0c8', y); quadro('x', .37, -4.8, y + 1.1, 1, .9, .6, '#9fd8ef', '#6fb544'); lustre(3.6, -2.0, 6.0); lustre(-2.2, -2.2, 6.0); lustre(-3.4, 2.4, 6.0); lustre(2.6, 2.4, 6.0); }

  // ---------- galpão ----------
  { const [a, b, c, d] = [-27, -12.5, 8.5, 20], H = '#4f86c6', Y = '#f5c945', base = '#9aa1a8'; piso(a, b, c, d, '#b9bcc0', CIMENTO, .03);
    parede('x', c, a, b, 0, 4.4, [[-19.6, 4.2, 0, 3.4]], H, ONDA, Y, .2, { fora: -1, base }); parede('x', d, a, b, 0, 4.4, [[-23.6, 1.6, 0, 2.4], [-17, 3, 1.5, 2.8]], H, ONDA, Y, .2, { fora: 1, base, porta: '#e8eef2', luz: true }); parede('z', b, c + .1, d - .1, 0, 4.4, [[14.2, 4.4, 0, 3.4]], H, ONDA, Y, .2, { fora: 1, base }); parede('z', a, c + .1, d - .1, 0, 4.4, [[12, 2.6, 1.5, 2.8], [17, 2.6, 1.5, 2.8]], H, ONDA, Y, .2, { fora: -1, base });
    telhado(a - .4, b + .4, c - .5, d + .5, 4.4, 1.7, '#d6dcdf', ONDA, '#aeb4ba', 'x', Y); calha(a - .4, b + .4, c - .5, d + .5, 4.4, '#d9dcdf'); for (const x of [a, b]) for (const z of [c, d]) ve(x - .2, x + .2, z - .2, z + .2, 0, 4.42, Y); for (const x of [-23.6, -19.7, -15.8]) { malhaSolta(cano, '#aeb4ba', LISO, x, 6.2, 14.25, .34, .34, .34); perto(() => malhaSolta(cano, '#7f8791', LISO, x, 6.56, 14.25, .46, .06, .46)); } for (const s of [-1, 1]) oculo('z', s < 0 ? a - .4 : b + .4, 14.25, 5.2, s, '#7f8791', Y);
    letreiro('DROP ZERO', 'z', b + .13, 14.2, 3.66, .6, 1, '#ffffff'); letreiro('DEPOSITO 7', 'x', c - .13, -19.6, 3.66, .55, -1, '#ffffff');
    perto(() => { for (const x of [-23.4, -19.75, -16.1]) { ve(x - .07, x + .07, c + .1, d - .1, 4.14, 4.4, '#d9dcdf'); ve(x - .22, x + .22, 13.8, 14.7, 4.0, 4.14, '#ffe9a8'); } for (const x of [-22.2, -16.9]) ve(x - .06, x + .06, c + .1, d - .1, .03, .045, Y); }); // tesouras do telhado, luz e faixa do piso
    caixote(-25.6, 9.9, 1.5, 1.45, .03); caixote(-24.1, 9.6, .95, .95, .03); caixote(-23.1, 9.5, .9, .48, .03); caixote(-26.17, 19.17, 1.4, 1.4, .03); caixote(-14.0, 19.22, 1.3, 1.3, .03); caixote(-15.2, 19.38, .95, .5, .03); prateleira(-26.35, 14.5, 1, 2.2); prateleira(-16.0, 9.15, 0, 2.5); palete(-22.6, 17.2, 3); empilhadeira(-18.6, 18.4, 3);
    bloco(-21.4, -18.2, 13.6, 14.8, 0, 1.0, '#d9a441', TABUA); bloco(-20.8, -18.9, 13.8, 14.6, 1.0, 1.5, '#d8563f', LISO); perto(() => { for (const x of [-20.3, -19.4]) ve(x - .05, x + .05, 13.78, 14.62, 1.0, 1.515, '#8a3a2c'); }); tambor(-13.6, 10, '#e8542c'); tambor(-14.4, 9.5, '#f5c945'); tambor(-22, 19.2, '#3aa0d8');
    for (const [x, z] of [[-11.95, 11.75], [-11.95, 16.65], [-22.0, 7.95], [-17.2, 7.95]]) { bloco(x - .09, x + .09, z - .09, z + .09, 0, 1.0, Y); perto(() => ve(x - .1, x + .1, z - .1, z + .1, .4, .62, '#2b3038')); } }

  // ---------- pátio dos contêineres: em cima dá para andar de um para o outro ----------
  { conteiner(13, 19, -20, -17.6, '#e8662f', false, 'DZ 07'); conteiner(16.6, 19, -17.56, -11.56, '#2f9fb0', false, 'KLB 32'); conteiner(13, 19, -11.52, -9.12, '#f0b832', false, 'ZR 21'); conteiner(24, 26.4, -20.4, -14.4, '#c8473c', true, 'DZ 15');
    rampa(19.02, 24.6, -11.3, -9.3, 0, 2.6, 0, 'x', '#a9713d', TABUA, '#d39a5c'); perto(() => { for (let i = 1; i < 9; i++) { const x = 19.02 + i * .6, y = 2.6 - i * .6 * 2.6 / 5.58; ve(x - .04, x + .04, -11.2, -9.4, y - .06, y + .03, '#a9713d'); } }); bloco(17.0, 18.8, -19.8, -18.0, 2.6, 3.08, '#c98a45', TABUA); caixote(13.7, -18.8, 1.1, 1.0, 2.6); guarda(13, 13.12, -11.52, -9.12, 2.6, '#f5e6c0', .8);
    tambor(12.2, -14, '#3aa0d8'); tambor(12.9, -14.5, '#e8542c'); caixote(21.6, -17.4, 1.2, 1.2); caixote(21.7, -18.7, 1, .5); caixote(14.1, -14.6, 1.2, 1.1); caixote(27.6, -9.6, 1.3, 1.2); palete(22.3, -13.6, 2, 1); poste(20.6, -21.6, 4.2, 1); }

  // ---------- mirante ----------
  { const [a, b, c, d, h] = [-23.6, -19.4, -17.2, -13.0, 3.36], G = '#f5e6c0', m = -21.5, n = -15.1; bloco(a, b, c, d, h - .18, h, '#a9713d', TABUA, TABUA, '#d39a5c'); escada(-19.4, -13.0, -15.9, -14.3, h, 0, 20, 'x', '#a9713d', '#d39a5c');
    for (const x of [a + .15, b - .15]) for (const z of [c + .15, d - .15]) { bloco(x - .13, x + .13, z - .13, z + .13, 0, h - .18, '#8a5c38', TABUA_EM_PE); bloco(x - .09, x + .09, z - .09, z + .09, h, h + 2.5, '#8a5c38', TABUA_EM_PE); perto(() => { const s = x < m ? 1 : -1, r = z < n ? 1 : -1; viga([x, 2.2, z], [x + s * .95, h - .2, z], .1, .12, '#8a5c38'); viga([x, 2.2, z], [x, h - .2, z + r * .95], .1, .12, '#8a5c38'); viga([x, h + 1.9, z], [x + s * .6, h + 2.5, z], .08, .1, '#8a5c38'); viga([x, h + 1.9, z], [x, h + 2.5, z + r * .6], .08, .1, '#8a5c38'); }); }
    guarda(a, a + .1, c, d, h, G); guarda(a, b, c, c + .1, h, G); guarda(a, b, d - .1, d, h, G); guarda(b - .1, b, c, -16.0, h, G); guarda(b - .1, b, -14.2, d, h, G);
    telhado(a - .4, b + .4, c - .4, d + .4, h + 2.5, 1.2, '#3a8fd0', TELHA); ve(m - .04, m + .04, n - .04, n + .04, h + 3.6, h + 5.6, '#d9dcdf'); ve(m + .04, m + 1.15, n - .015, n + .015, h + 4.85, h + 5.55, '#e8543c'); perto(() => ve(m + .04, m + 1.15, n - .02, n + .02, h + 5.1, h + 5.3, '#ffffff'));
    caixote(-22.7, -16.3, 1.0, .9, h); caixote(-22.6, -14.0, 1.1, 1.1); sacos(-17.6, -14.8, -11.2, -10.6); }

  grafite(0, 'x', 8.4, -24.6, .5, 2.6, -1); grafite(2, 'x', 8.4, -14.6, .55, 2.4, -1); grafite(3, 'z', -27.1, 9.5, .6, 1.7, -1); grafite(5, 'x', -9.12, 16, .5, 1.6, 1); grafite(1, 'z', 16.6, -14.6, .3, 2.1, -1); grafite(6, 'x', -4.6, -5.35, .4, 1.0, -1); grafite(4, 'x', 4.6, 5.2, .5, 1.05, 1);

  // ---------- ruínas ----------
  { const P = '#c3b69c', R = '#d3c7ae', m = (x0, x1, z0, z1, h) => { bloco(x0, x1, z0, z1, 0, h, P, TIJOLO, LISO, R); perto(() => { const X = x1 - x0 > z1 - z0, L = X ? x1 - x0 : z1 - z0; for (let u = sorte(0, .3); u < L - .35;) { const q = sorte(.28, .62), k = sorte(.1, .3); if (sorte() < .6) { const e = min(L, u + q); X ? ve(x0 + u, x0 + e, z0 + .02, z1 - .02, h, h + k, P, TIJOLO, LISO, R) : ve(x0 + .02, x1 - .02, z0 + u, z0 + e, h, h + k, P, TIJOLO, LISO, R); } u += q + sorte(.05, .5); } }); };
    piso(14.5, 23.5, 9.5, 18, '#bcae90', TIJOLO, .03); m(14, 15.4, 9, 9.5, 2.6); m(15.4, 16.6, 9, 9.5, 1.7); m(16.6, 17.8, 9, 9.5, .95); m(20.6, 23, 9, 9.5, 2.2); m(23, 24, 9, 9.5, 3.0); m(23.5, 24, 9.5, 12, 2.4); m(23.5, 24, 12, 13.4, 1.2); m(14, 14.5, 9.5, 11.4, 1.9); m(14, 14.5, 14.4, 17, 1.3); m(14, 14.5, 17, 18.5, 2.7); m(14.5, 17, 18, 18.5, 1.6); m(17, 18.2, 18, 18.5, .95); m(21, 24, 18, 18.5, 2.5); m(23.5, 24, 16, 18, 1.8);
    for (const x of [17.8, 20.1]) { bloco(x, x + .5, 9, 9.5, 0, 2.6, P, TIJOLO); ve(x - .06, x + .56, 8.94, 9.56, 0, .34, R); } bloco(17.8, 20.6, 9, 9.5, 2.6, 3.1, P, TIJOLO, LISO, R); ve(17.7, 20.7, 8.92, 9.58, 3.1, 3.24, R); ve(18.98, 19.42, 8.95, 9.55, 2.56, 3.12, R);
    for (const [x, z, h] of [[17, 12.2, 2.4], [21, 12.2, 1.1], [17, 15.6, 1.5], [21, 15.6, 2.4]]) { bloco(x - .42, x + .42, z - .42, z + .42, 0, .3, R, LISO); malhaSolta(cilindro, '#d9cfb8', LISO, x, h / 2, z, .3, h / 2, .3); if (h > 2) ve(x - .38, x + .38, z - .38, z + .38, h, h + .16, R); solido(x - .27, x + .27, z - .27, z + .27, 0, h); }
    grafite(1, 'z', 24, 10.8, .25, 2.0, 1); grafite(7, 'x', 18.5, 22.4, .4, 1.8, 1); grafite(0, 'x', 9, 21.8, .1, 1.9, -1);
    pedra(18.8, 14, .8, .7); pedra(25.6, 14.6, .9, 1.1); for (const [x, z, r] of [[14.9, 9.9, .34], [23.1, 17.6, .4], [23.2, 12.6, .3], [13.7, 12, .4], [24.4, 17, .42]]) moita(x, z, r, '#6fae3f'); perto(() => { for (const [x, z] of [[15.6, 10.4], [22.4, 10.6], [16.2, 17.2], [22.6, 14.6], [19.9, 16.9]]) ve(x - .16, x + .16, z - .11, z + .11, .03, sorte(.12, .2), P, TIJOLO); }); }

  // ---------- no caminho: cobertura para não ficar campo aberto ----------
  sacos(-3.4, -.6, -12.6, -12.0); sacos(2.2, 5.0, 11.6, 12.2); sacos(-9.6, -9.0, -3, -.2); sacos(10.4, 11.0, 2.2, 5.0); barreira(5.6, -11.6, true); barreira(-6.4, 12.2, true); barreira(11.2, -4.6, false); barreira(-11.2, 4.4, false); barreira(8, 21, true); barreira(-7, -21, true);
  caixote(-8.6, -8.6, 1.3, 1.2); caixote(-7.4, -8.9, 1, .5); caixote(9.0, 8.4, 1.3, 1.2); caixote(9.1, 9.8, 1, .5); caixote(1.8, -17.6, 1.2, 1.1); caixote(-2.6, 17.4, 1.2, 1.1); caixote(27, 2.6, 1.3, 1.2); caixote(-27.4, -3, 1.3, 1.2);
  pedra(24.6, -2.6, 1.7, 1.9, 1.4); pedra(26.4, -1.4, .9, .9); pedra(-24.2, 2.4, 1.7, 1.8, 1.3); pedra(-10.4, -23.4, 1.3, 1.4); pedra(10.8, 25.4, 1.4, 1.5); pedra(17.6, -3.0, 1.1, 1.2); pedra(-17.4, -2.2, 1.2, 1.25); pedra(-9.4, 25, .9, .8);
  feno(17.4, 3.4, true); feno(19.2, 4.6); feno(-17.4, 4.0, true); feno(6.6, -24.4); feno(-5.4, 26.2, true); em(9.6, -21, 0, 0, () => carro('#f04f3c', true));
  poste(8.7, -6.3, 3.6, 3); poste(-8.2, -5.6, 3.6, 1); poste(-7.6, 7.4, 3.6, 0); poste(7.4, 6.6, 3.6, 0); banco(5.6, 8.6, 2); banco(-4.4, 8.4, 2); placa('DROP ZERO', -4.6, -15.2, 0, '#e8543c', .4); for (const [x, z, r] of [[-7.2, -5.4, .7], [-6.9, 5.4, .6], [3.6, -5.5, .55], [-3.7, -5.5, .55], [6.9, 5.3, .5], [-6.2, -14.6, .6]]) canteiro(x, z, r);
  for (const [x, z, e, c] of [[-9.5, -16.5, 1.1], [11.6, 15.2, 1.05, '#78b83a'], [-28.4, -8.4, 1.15], [28.2, 7.0, 1.1, '#78b83a'], [-13, 26.8, 1.1], [16.8, 27.2, 1], [22, -26.6, 1.1, '#78b83a'], [-16.6, -27.4, 1], [28, -25.4, .95], [-10.6, 8.6, .9, '#78b83a'], [12.4, -1.0, .95]]) arvore(x, z, e, c);
  for (const [x, z, e] of [[-28.6, -26.8, 1.2], [-25.6, -28.4, 1], [-29, -21.4, 1.05], [28.4, 26.8, 1.2], [25.4, 28.6, 1], [29, 21.6, 1.05], [-28.8, 25.6, 1.1], [-25.2, 28.4, .95], [5.4, 28.6, 1], [-3.6, -29.2, .95]]) pinheiro(x, z, e);
  for (let i = 0; i < 34; i++) { const l = i % 4, u = sorte(-29, 29), v = 30.4 - sorte(0, 1.4); moita(l < 2 ? u : l === 2 ? v : -v, l === 0 ? v : l === 1 ? -v : u, sorte(.4, .75), i % 3 ? '#4d9e3c' : '#7dbd3f'); } // arbustos (só desenho, dá para passar)

  // ---------- borda: mureta de pedra, barranco e praia ----------
  { const L = LADO, P = '#b9b2a4'; for (const s of [-1, 1]) { const a = min(s * L, s * (L - .5)), b = max(s * L, s * (L - .5)), m = (a + b) / 2; for (let i = -4; i < 4; i++) { const u = i * 8, w = u + 8; bloco(max(-L, u), min(L, w), a, b, 0, .95, P, TIJOLO, LISO, '#d9d2c2'); bloco(a, b, max(-L + .5, u), min(L - .5, w), 0, .95, P, TIJOLO, LISO, '#d9d2c2'); } for (let i = -4; i <= 4; i++) { const u = i * 8 - (i === 4 ? .25 : i === -4 ? -.25 : 0); ve(u - .42, u + .42, m - .42, m + .42, 0, 1.35, P, TIJOLO, LISO, '#e6dfcf'); if (abs(i) < 4) ve(m - .42, m + .42, u - .42, u + .42, 0, 1.35, P, TIJOLO, LISO, '#e6dfcf'); } }
    for (const s of [-L, L]) { const c = '#a98d6a', e = [.7, 1, 1, .7]; if (s > 0) { quad([-L - 1, -2.6, s + 1.2], [-L, 0, s], [L, 0, s], [L + 1, -2.6, s + 1.2], c, PEDRA, e); quad([s + 1.2, -2.6, L + 1], [s, 0, L], [s, 0, -L], [s + 1.2, -2.6, -L - 1], c, PEDRA, e); } else { quad([L + 1, -2.6, s - 1.2], [L, 0, s], [-L, 0, s], [-L - 1, -2.6, s - 1.2], c, PEDRA, e); quad([s - 1.2, -2.6, -L - 1], [s, 0, -L], [s, 0, L], [s - 1.2, -2.6, L + 1], c, PEDRA, e); } }
    for (let i = 0; i < 46; i++) { const l = i % 4, u = sorte(-L, L), v = L + sorte(.8, 3.4), r = sorte(.5, 1.5); malhaSolta(bola, '#a0907a', PEDRA, l < 2 ? u : l === 2 ? v : -v, -2.2, l === 0 ? v : l === 1 ? -v : u, r, r * .7, r, i, .14, .4, (_, y) => y < -2.4); } }
};
const alvo = desenhaEm(novoAlvo(), arena, 7); export const SOLIDOS = alvo.sol, PORTAS = alvo.portas;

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
const injeta = (m, antes, corpoCor, vert = '', vAntes = '', fim = '') => { m.onBeforeCompile = s => { Object.assign(s.uniforms, m.userData.u || {}); s.vertexShader = 'varying vec3 vMu;varying vec3 vNo;' + vAntes + '\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 mu_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nmu_=instanceMatrix*mu_;\n#endif\nvMu=(modelMatrix*mu_).xyz;vNo=objectNormal;' + vert); s.fragmentShader = 'varying vec3 vMu;varying vec3 vNo;' + antes + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + corpoCor).replace('#include <fog_fragment>', '#include <fog_fragment>\n' + fim); }; return m; };

export function criarCenario(s, cam, r) {
  r.toneMapping = T.NoToneMapping; s.fog = new T.Fog('#c9e4ee', 60, 330); const rico = !aparelho.fraco && r.capabilities.isWebGL2; if (rico) texturas();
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
  s.add(new T.HemisphereLight(LUZ.ceu, LUZ.terra, LUZ.forcaCeu)); const DIR = new T.Vector3(-.50, .78, -.42).normalize();
  const sol = new T.DirectionalLight(LUZ.sol, LUZ.forcaSol); sol.position.copy(DIR).multiplyScalar(70); sol.castShadow = true; sol.shadow.mapSize.setScalar(aparelho.fraco ? 1536 : 3072); Object.assign(sol.shadow.camera, { left: -46, right: 46, top: 40, bottom: -40, near: 10, far: 130 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .05; sol.shadow.radius = 1.6;
  const perto = new T.DirectionalLight('#000000', 1); perto.castShadow = true; perto.shadow.mapSize.set(1024, 1024); Object.assign(perto.shadow.camera, { near: 1, far: 60 }); perto.shadow.bias = -.0012; perto.shadow.normalBias = .02; perto.shadow.radius = 2; s.add(sol, sol.target, perto, perto.target);

  // peças: em 9 pedaços, o que está atrás da câmera nem é desenhado
  const SOLAR = `\n#ifdef USE_FOG\nif(fogFactor>.03){vec3 e=normalize(vMu-cameraPosition);gl_FragColor.rgb+=vec3(.30,.17,.02)*pow(max(0.,dot(e,vec3(${DIR.x.toFixed(4)},${DIR.y.toFixed(4)},${DIR.z.toFixed(4)}))*.5+.62),7.)*fogFactor;}\n#endif\n`; // o ar longe fica dourado para o lado do sol
  const mapaCheio = rico ? injeta(new T.MeshLambertMaterial({ vertexColors: true }), 'varying vec2 vUt;varying float vTi;' + TEX, '{vec3 c=tx(diffuseColor.rgb,vUt,floor(vTi+.5));diffuseColor.rgb=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.10));}', TEX_UV, 'attribute float tipo;varying vec2 vUt;varying float vTi;', SOLAR) : injeta(new T.MeshLambertMaterial({ vertexColors: true }), 'varying float vTi;' + RUIDO + `
float li(float u,float w){float f=fwidth(u),a=abs(fract(u-.5)-.5);return (1.-smoothstep(w,w+f*1.4,a))*(1.-smoothstep(.25,.7,f));}
vec3 det(vec3 c){vec3 n=abs(vNo);vec2 p=n.y>.55?vMu.xz:(n.x>n.z?vMu.zy:vMu.xy);int t=int(vTi+.5);
if(n.y>.55&&n.y<.995&&n.x>n.z)p=p.yx;if(t==11)t=2;if(t==1||t==2){if(t==2||(n.y>.55&&t==1))p=p.yx;float v=p.y/.23,k=floor(v),o=ha(vec2(k,3.))*2.;float j=p.x/2.3+o;c*=.90+.18*ha(vec2(k,floor(j)));c*=.95+.09*no(vec2(p.x*1.6,p.y*26.))*(1.-smoothstep(.2,1.,fwidth(p.y)*26.));c*=1.-.42*max(li(v,.035),li(j,.006));}
else if(t==3){float v=p.y/.24,k=floor(v),u=p.x/.52+.5*mod(k,2.);c*=.90+.18*ha(vec2(k,floor(u)));c=mix(c,c*1.22+.03,max(li(v,.05),li(u,.024))*.65);}
else if(t==4){float f=fwidth(p.x)/.24;c*=1.-.24*smoothstep(.1,.9,.5+.5*sin(p.x/.24*6.2832))*(1.-smoothstep(.2,.6,f));}
else if(t==5){float v=p.y/.36,k=floor(v),u=p.x/.34+.5*mod(k,2.);c*=.88+.2*ha(vec2(k,floor(u)));float b=fract(v),a=abs(fract(u)-.5);c*=1.-.38*smoothstep(.0,.25,b-.72-.25*(.25-a*a)*1.)*(1.-smoothstep(.2,.6,fwidth(v)));c*=1.-.2*li(u,.03);}
else if(t==6||t==10){c*=.92+.13*no(p*1.7)+.05*no(p*9.);}
else if(t==7){c*=.84+.22*no(vMu.xz*1.4+vMu.y*2.)+.1*no(vMu.xy*6.);}
else if(t==8){c*=.86+.26*no(vMu.xz*3.4+vMu.y*4.1);c=mix(c,c*vec3(1.25,1.2,.7),max(0.,vNo.y)*.5);}
else if(t==9){c*=.80+.22*no(vMu.xz*5.)+.16*no(vMu.xz*.9+7.);}
return mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.14);}`, 'diffuseColor.rgb=max(vec3(0.),det(diffuseColor.rgb));', 'vTi=tipo>15.5?tipo-16.:tipo;', 'attribute float tipo;varying float vTi;');
  if (rico) mapaCheio.userData.u = { texs };
  const mapa = [...fecha(alvo, { dentro: DENTRO, marca: true, onde: (x, z, w, d) => max(w, d) > 20 ? 9 : min(2, max(0, floor((x + 33) / 22))) * 3 + min(2, max(0, floor((z + 33) / 22))) }).values()].map(q => { const o = new T.Mesh(malha(q), mapaCheio); o.userData.cheia = o.geometry; o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; s.add(o); return o; }); alvo.faces = alvo.caixas = null;

  // chão de grama com caminhos
  const tex = new T.CanvasTexture(pintura()); tex.flipY = false; tex.anisotropy = 4; const mc = new T.MeshLambertMaterial({ color: '#ffffff' }); mc.userData.u = { pinta: { value: tex }, texs };
  const chao = new T.Mesh(new T.PlaneGeometry(LADO * 2, LADO * 2).rotateX(-PI / 2), injeta(mc, 'uniform sampler2D pinta;' + (rico ? TEX : '') + RUIDO, `{vec2 p=vMu.xz;vec4 k=texture2D(pinta,p/${LADO * 2}.+.5);float a=no(p*.16),b=no(p*.9+7.),d=no(p*5.);
vec3 v=mix(vec3(.155,.40,.060),vec3(.30,.56,.075),smoothstep(.25,.75,a*.65+b*.35));v*=.90+.18*d;v=mix(v,v*1.18,step(.62,no(p*2.2+3.))*.5);
vec3 t=mix(vec3(.62,.41,.215),vec3(.74,.53,.30),b);t*=.93+.13*d;t=mix(t,t*.80,step(.80,no(p*4.1+11.)));float m=smoothstep(.42,.52,k.r+(d-.5)*.30+(b-.5)*.22);
v*=1.-.28*smoothstep(.12,.42,k.r)*(1.-m);vec3 f=mix(v,t,m)*(1.-.40*k.g);${rico ? 'f=tx(f*1.12,p/2.6,m>.5?10.:9.);' : ''}diffuseColor.rgb=f;}`, '', '', SOLAR)); chao.receiveShadow = true; s.add(chao);

  // grafite, sol pela janela, poças, poeira e folhas
  const ar = criarAr(s, DIR, RUIDO), daqui = new T.Group(); s.add(daqui); ar.grafites(alvo.arte, daqui); ar.aguas([[2.6, -10.2, 1.0, 1.4], [-15.4, .9, 1.2, 1.5], [1.2, 22.4, 1.1, .8], [14.8, -6.0, .9, 1.5]], daqui); let alivio = 0;

  // tufos de grama e flores
  let grama = null;
  { const b = [], c = [], n = []; for (const [a, h, i] of [[0, .32, .08], [2.1, .24, .12], [4.2, .28, .10]]) { const x = cos(a) * .05, z = sin(a) * .05, px = -sin(a) * .028, pz = cos(a) * .032; b.push(x - px, 0, z - pz, x + px, 0, z + pz, x + cos(a) * i, h, z + sin(a) * i); c.push(.20, .46, .06, .20, .46, .06, .40, .68, .12); n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); }
    const mg = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); mg.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); }; const gt = new T.BufferGeometry(); gt.setAttribute('position', new T.Float32BufferAttribute(b, 3)); gt.setAttribute('color', new T.Float32BufferAttribute(c, 3)); gt.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    const px = tex.image.getContext('2d').getImageData(0, 0, 1024, 1024).data, N = 5200, I = new T.InstancedMesh(gt, mg, N), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Vector3(), o = new T.Vector3(), Y = new T.Vector3(0, 1, 0); let k = 0;
    for (let i = 0; i < 24000 && k < N; i++) { const x = sorte(-31.3, 31.3), z = sorte(-31.3, 31.3), j = (floor((z + LADO) * 16) * 1024 + floor((x + LADO) * 16)) * 4; if (px[j] > 60 || px[j + 1] > 30 || (abs(x) < 6.2 && abs(z) < 4.7) || (x > -27 && x < -12.5 && z > 8.5 && z < 20) || (x > 14 && x < 24 && z > 9 && z < 18.5) || sin(x * .55 + 1) * cos(z * .47) + sorte(-.6, .9) < 0) continue; const f = sorte(.7, 1.5); M.compose(o.set(x, 0, z), q.setFromAxisAngle(Y, sorte(0, 6.28)), e.set(f, f * sorte(.8, 1.25) * (sorte() < .12 ? 1.6 : 1), f)); I.setMatrixAt(k++, M); }
    I.count = k; grama = I; I.receiveShadow = true; I.frustumCulled = false; s.add(I); }

  // praia, mar, céu, nuvens e ilhas longe
  let nuvem = null, montes = null;
  const areia = new T.Mesh(new T.CircleGeometry(1, 96).rotateX(-PI / 2), new T.MeshLambertMaterial({ color: '#f3dda3' })); { const p = areia.geometry.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 / max(abs(cos(a)), abs(sin(a))), f = (LADO + 6) * min(q, 1.32) + sin(a * 7) * 1.3 + sin(a * 13 + 1) * .7; p.setXYZ(i, cos(a) * f, 0, sin(a) * f); } } areia.position.y = -2.25; s.add(areia);
  const tempo = { value: 0 }, mar = new T.Mesh(new T.PlaneGeometry(1000, 1000).rotateX(-PI / 2), new T.ShaderMaterial({ uniforms: { t: tempo, meio: { value: new T.Vector2() }, lado: { value: 36 }, sol: { value: DIR } }, vertexShader: 'varying vec2 m;void main(){vec4 p=modelMatrix*vec4(position,1.);m=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec2 m;uniform float t,lado;uniform vec2 meio;uniform vec3 sol;${RUIDO}void main(){vec2 w=m-meio,a=abs(w);float d=max(max(a.x,a.y),length(w)*.76)-lado;float n=no(m*.10+t*.12);vec3 c=mix(vec3(.13,.78,.76),vec3(.03,.42,.72),smoothstep(0.,40.,d+n*9.));c=mix(c,vec3(.62,.86,.94),smoothstep(90.,360.,length(w)-lado+36.));float e=smoothstep(.62,.68,no(m*.42+vec2(t*.25,-t*.18)))*.16*(1.-smoothstep(20.,120.,length(w)-lado+36.));c+=e;c=mix(c,vec3(.96,1.,1.),(1.-smoothstep(1.4,2.2,abs(d-2.2+sin(t*.7)*.7+n*2.4)))*.75);vec3 oe=normalize(vec3(m.x,-2.45,m.y)-cameraPosition),q=reflect(oe,normalize(vec3((n-.5)*.22,1.,(no(m*.31-t*.4)-.5)*.22)));float f=pow(1.-max(0.,-oe.y),4.);c=mix(c,mix(vec3(.80,.93,.96),vec3(.20,.52,.90),clamp(q.y*1.6,0.,1.)),f*.55);float s=max(0.,dot(q,sol));c+=vec3(1.,.84,.52)*(pow(s,10.)*.20+pow(s,120.)*.9*step(.45,no(m*1.3+t)));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); mar.position.y = -2.45; mar.renderOrder = 4; s.add(mar);
  const ceu = new T.Mesh(new T.SphereGeometry(370, 24, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { d: { value: DIR } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 v;uniform vec3 d;void main(){vec3 q=normalize(v);float h=max(0.,q.y);vec3 c=mix(vec3(.74,.92,.97),vec3(.08,.40,.90),pow(min(1.,h*1.45),.60));float s=max(0.,dot(q,d));if(s>.70){vec3 a=normalize(cross(d,vec3(0.,1.,0.))),b=cross(a,d);float g=atan(dot(q,b),dot(q,a)),k=.5+.5*sin(g*9.)*sin(g*5.+1.);c+=vec3(1.,.78,.42)*(pow(s,7.)*smoothstep(.70,.84,s)*.20*(.45+k)+pow(s,40.)*.34+smoothstep(.9985,.9992,s));}gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); ceu.renderOrder = 5; /* por último: só pinta onde sobrou */ ceu.frustumCulled = false; s.add(ceu);
  { const partes = (lista, mat) => { const P = [], N = [], K = []; for (const [geo, x, y, z, a, b, c] of lista) { const q = geo.index ? geo.toNonIndexed() : geo.clone(); q.scale(a, b, c); q.translate(x, y, z); if (!q.userData.lisa) q.computeVertexNormals(); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); if (q.attributes.color) K.push(...q.attributes.color.array); } const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(P, 3)); f.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); if (K.length) f.setAttribute('color', new T.Float32BufferAttribute(K, 3)); const m = new T.Mesh(f, mat); m.frustumCulled = false; m.renderOrder = 3; s.add(m); return m; };
    const nuvens = [], ilhas = [], redonda = new T.IcosahedronGeometry(1, 1).toNonIndexed(); { const p = redonda.attributes.position, n = redonda.attributes.normal; for (let i = 0; i < p.count; i++) { n.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i)); if (p.getY(i) < -.22) p.setY(i, -.22); } redonda.userData.lisa = true; } // nuvem: bolas macias com a barriga reta
    const FOFA = [[-2.1, 0, .55], [-1.25, .10, .85], [-.25, .34, 1.12], [.85, .16, .95], [1.75, 0, .62], [.25, -.05, .9]]; for (let i = 0; i < 13; i++) { const a = i * .483 + sorte(0, .28), d = sorte(175, 265), y = sorte(44, 96), e = sorte(9, 17), v = i % 2 ? 1 : -1; for (const [u, h, r] of FOFA) nuvens.push([redonda, sin(a) * d + u * v * e * cos(a), y + h * e * .7, cos(a) * d - u * v * e * sin(a), e * r, e * r * .72, e * r]); }
    // montanha: cone amassado, verde embaixo, pedra lilás no meio e o topo claro; já com a cor do ar misturada
    const AR = new T.Color('#bfe6f7'), monte = k => { const g = new T.ConeGeometry(1, 1, 13, 6, true).toNonIndexed(), p = g.attributes.position, K = [], q = new T.Color(), am = (x, y, z) => { const a = Math.atan2(z, x), h = y + .5; return 1 + (.20 * sin(a * 3 + k * 2) + .13 * sin(a * 5 + k + h * 5) + .10 * sin(h * 13 + a * 2 + k)) * min(1, (1 - h) * 3); }; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = am(x, y, z); p.setXYZ(i, x * f, y + .05 * sin(Math.atan2(z, x) * 4 + k * 3) * min(1, (1 - y - .5) * 3) * (y > -.45 ? 1 : 0), z * f); }
      for (let i = 0; i < p.count; i += 3) { const h = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 + .5 + .05 * sin(i * 1.7); q.set(h > .74 ? '#fdf3ea' : h > .40 ? '#9c8fb0' : h > .22 ? '#6fae5a' : '#4f9a52').lerp(AR, .30); for (let j = 0; j < 3; j++) K.push(q.r, q.g, q.b); } g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g; }, MM = [0, 1, 2].map(monte);
    [[.5, 232, 52, 50], [.76, 262, 34, 44], [1.55, 268, 26, 40], [2.3, 240, 60, 48], [2.62, 262, 38, 46], [3.7, 236, 40, 54], [4.02, 258, 66, 46], [4.85, 270, 24, 42], [5.4, 244, 46, 52]].forEach(([a, d, h, l], i) => ilhas.push([MM[i % 3], sin(a) * d, h / 2 - 3, cos(a) * d, l, h, l]));
    nuvem = partes(nuvens, new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#9cc4dc', emissiveIntensity: .5, fog: false })); montes = partes(ilhas, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false })); }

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
    foto = new T.MeshBasicMaterial({ map: rt.texture }); foto.onBeforeCompile = x => { x.uniforms.grao = { value: grao }; if (rico) x.uniforms.texs = texs; x.fragmentShader = 'uniform sampler2D grao;\n' + (rico ? TEX : '') + x.fragmentShader.replace('#include <map_fragment>', rico ? `vec3 q=texture2D(map,vMapUv).rgb;q*=q;diffuseColor.rgb*=tx(q,vMapUv*${LADO * 2 / 2.6},q.g>q.r*1.12?9.:10.);` : 'vec3 q=texture2D(map,vMapUv).rgb;diffuseColor.rgb*=q*q*(.72+.56*texture2D(grao,vMapUv*14.).r);'); };
  };
  let mancha; const manchas = []; { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 4, 32, 32, 32); d.addColorStop(0, '#000'); d.addColorStop(.45, '#000a'); d.addColorStop(1, '#0000'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); const m = mancha = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), q = new T.PlaneGeometry(.95, 1.25).rotateX(-PI / 2);
    for (let i = 0; i < 8; i++) { const o = new T.Mesh(q, m); o.visible = false; o.rotation.y = Math.atan2(DIR.x, DIR.z); s.add(o); manchas.push(o); } }
  const usaLeve = () => { if (leve && !foto) fotografar(); chao.material = leve ? foto : chaoCheio; perto.visible = !leve; mancha.opacity = leve ? .5 : .30; for (const o of manchas) if (!leve) o.visible = false; };
  // modo bem leve: cada ponta do mapa já sai com a luz pronta, sem conta por ponto da tela; some a grama e as nuvens, e o mar vira cor lisa
  let turbo = false, mapaLeve = null, marLeve = null; const marCheio = mar.material;
  const usaTurbo = () => {
    if (turbo && !mapaLeve) { mapaLeve = materialLeve(); for (const o of mapa) o.userData.leve = malhaLeve(o.userData.cheia, DIR); marLeve = new T.MeshBasicMaterial({ color: '#1fa3bd' }); }
    for (const o of mapa) { o.geometry = turbo ? o.userData.leve : o.userData.cheia; o.material = turbo ? mapaLeve : mapaCheio; } mar.material = turbo ? marLeve : marCheio; if (nuvem) nuvem.visible = !turbo; grama.visible = !turbo && !naIlha; daqui.visible = !turbo && !naIlha; api.aoMudar?.();
  };
  let n = 0; const meio = new T.Vector3(), semSombra = [];
  let naIlha = false; const cheia = grama.count, api = { material: mapaCheio, malhas: mapa, RUIDO, injeta, get modo() { return { leve, turbo }; },
    // vai para a ilha do Battle Royale (centro x, z e meio lado) ou volta para o mapa pequeno: o céu, o mar e a neblina vão junto
    ilha(c) { naIlha = !!c; const [x, z, l] = c || [0, 0, LADO]; mar.position.x = x; mar.position.z = z; marCheio.uniforms.meio.value.set(x, z); marCheio.uniforms.lado.value = l + 4; mar.scale.setScalar(c ? 1.9 : 1); for (const o of [ceu, nuvem, montes]) if (o) { o.position.set(x, 0, z); o.scale.setScalar(c ? 1.75 : 1); } for (const o of mapa) o.visible = !c; chao.visible = areia.visible = !c; daqui.visible = !c && !turbo; grama.visible = !c && !turbo; s.fog.near = c ? 70 : 60; s.fog.far = c ? 520 : 330; cam.far = c ? 760 : 420; cam.updateProjectionMatrix(); },
     DIR, ar, rico, texs, TEX, SOLAR, bonecos: [], corpos: [], grama, leve(sim) { leve = sim; grama.count = sim ? 1600 : cheia; if (n > 2) usaLeve(); }, turbo(sim) { turbo = sim; if (n > 2) usaTurbo(); }, aliviar(n) { alivio = n; api.aoAliviar?.(n); if (api.grama) { const q = leve ? 2200 : cheia; api.grama.count = n < 2 ? q : n < 4 ? Math.min(q, 1500) : 0; } }, passo(p, c, dt = 0) {
    tempo.value += dt; n++; ar.passo(cam, dt, api.modo, alivio, api.dentroDe?.(cam.position) ?? +!DENTRO.some(([a, b, e, f, h]) => cam.position.x > a - 2 && cam.position.x < b + 2 && cam.position.z > e - 2 && cam.position.z < f + 2 && cam.position.y < h)); if (naIlha) { ceu.position.set(cam.position.x, 0, cam.position.z); api.aoPassar?.(cam, dt); }
    if (n === 1) { s.traverse(o => { if (!mapa.includes(o) && o.castShadow && o.isMesh) { semSombra.push(o); o.castShadow = false; } }); return; } // 1º quadro: só o mapa entra na sombra fixa
    if (n === 2) { sol.shadow.autoUpdate = false; for (const o of mapa) o.castShadow = false; for (const o of semSombra) o.castShadow = !o.userData.leve; }
    if (n === 3) { usaLeve(); usaTurbo(); }
    { const des = leve ? .18 : .03, vai = leve ? .6 : .1, tam = leve ? 1 : .82; /* a mancha no pé vale em todos os gráficos: sem ela, na sombra de uma casa o boneco parecia flutuar */ for (let i = 0; i < 8; i++) { const b = api.corpos[i], o = manchas[i]; o.visible = !!b && !b.ceu && b.raiz.visible; /* sem corpo, sem mancha */ if (o.visible) { const a = max(0, b.pos.y - b.solo); o.position.set(b.pos.x - DIR.x * (des + a * vai), b.solo + .015, b.pos.z - DIR.z * (des + a * vai)); o.scale.setScalar(max(.4, 1 - a * .4) * tam); } } if (leve) return; }
    // a sombra que se mexe cobre ele e, se couber, o outro boneco
    let q = 5; meio.copy(p); for (const b of api.bonecos) { const d = b.distanceTo(p); if (d < 34) { meio.lerp(b, .5); q = d < 6 ? 6 : d < 16 ? 11 : 20; } } const k = perto.shadow.camera; if (k.right !== q) { k.left = k.bottom = -q; k.right = k.top = q; k.updateProjectionMatrix(); }
    perto.target.position.copy(meio); perto.position.copy(meio).addScaledVector(DIR, 28);
  } };
  return api;
}
