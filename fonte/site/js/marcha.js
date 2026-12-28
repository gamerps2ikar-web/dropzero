// Jeitos de andar. Cada marcha descreve um ciclo completo (dois passos) da perna esquerda; a direita faz o mesmo meio ciclo depois.
import { G, clamp, mix, suave, curva } from './corpo.js';
const { sin, cos, sqrt, min, max } = Math;

export const ALT_QUADRIL = .96, ALT_COXA = .915, TORN = .09;       // alturas do boneco em pé
const L1 = .4204, L2 = .4057, CALC = -.058, BOLA = .124, PONTA = .200; // coxa, canela e pontos do pé em relação ao tornozelo

// pé que rola no chão: angulo > 0 apoia no calcanhar, < 0 sobe o calcanhar e empurra com a ponta
export function rolar(ang, o) {
  if (ang >= 0) { const c = cos(ang * G), s = sin(ang * G); o.dz = CALC - CALC * c - TORN * s; o.y = -CALC * s + TORN * c; o.ponta = 0; return o; }
  const a = -ang, k = suave(32, 78, a), p = mix(BOLA, PONTA, k), c = cos(a * G), s = sin(a * G);
  o.dz = p - p * c + TORN * s; o.y = p * s + TORN * c; o.ponta = min(a, 52) * (1 - k) + 46 * k; return o;
}

// caminho do pé no ar pelos ângulos da coxa e do joelho: [tempo, coxa, joelho, pé]
const porAngulo = pts => { const c = curva(pts); return (t, alt, r, F0, F1, o) => { const v = c(t), a = v[0] * r * G, b = a - mix(12, v[1], r) * G; o.z = L1 * sin(a) + L2 * sin(b); o.y = alt - L1 * cos(a) - L2 * cos(b); o.ang = v[2] * r; }; };
// caminho do pé no ar direto por posição: [tempo, quanto já avançou, altura do tornozelo, pé]
const porLugar = pts => { const c = curva(pts); return (t, alt, r, F0, F1, o) => { const v = c(t); o.z = mix(F1, F0, v[0]); o.y = mix(TORN + .05, v[1], r); o.ang = v[2] * r; }; };
// meia volta escrita à mão, a outra metade é o espelho: [fase, altura, lado, vira, tomba, inclina]
const espelhar = m => curva([...m, ...m.map(([f, y, x, a, b, c]) => [f + .5, y, -x, -a, -b, c])], 1);

export const MARCHAS = {
  andar: {
    v: 1.45, T: 1.02, apoio: .61, f0: .305, larg: .080, fora: 7,
    pisada: curva([[0, 21], [.05, 15], [.13, 2], [.20, 0], [.46, 0], [.60, -8], [.75, -25], [.88, -44], [1, -63]]),
    ar: porAngulo([[0, -8, 38, -64], [.14, 3, 54, -58], [.30, 15, 62, -40], [.48, 24, 53, -16], [.66, 28.5, 32, 3], [.82, 28.5, 12, 16], [1, 25, 4, 21]]),
    quad: espelhar([[0, -.052, 0, -13, .8, 4], [.06, -.057, .015, -11.5, 5, 5], [.15, -.038, .030, -6.5, 7, 4.5], [.29, -.014, .036, 2.5, 3, 3], [.41, -.036, .022, 11.5, 0, 3.5]]),
    peito: { pende: 2, inc: 4, osc: 2.6, vira: 14, tomba: 2.6, ombro: 11, avanca: .008, surto: .008, atraso: .03 }, cab: { inc: 1 },
    braco: { a: -3, A: 21, b: 9, e: 17, E: 11, r: 14, pr: 24, atraso: .02 }, dedos: [24, 32, 38, 42, 16],
  },
  correr: { // corrida de atleta: joelho alto na frente, calcanhar subindo atrás, quadril nivelado e o peito firme para onde ele vai
    v: 5.0, T: .525, apoio: .29, f0: .238, larg: .072, fora: 3,
    pisada: curva([[0, 5], [.10, 0], [.20, 0], [.44, 0], [.58, -10], [.73, -30], [.87, -53], [1, -74]]),
    ar: porAngulo([[0, -24, 27, -76], [.11, -19, 58, -86], [.25, -5, 98, -92], [.40, 19, 121, -86], [.55, 42, 116, -58], [.69, 56, 95, -30], [.81, 55, 63, -10], [.91, 43, 34, 2], [1, 29, 18, 5]]),
    quad: espelhar([[0, -.034, .004, -9, 0, 10], [.06, -.060, .010, -6, 3.0, 12], [.13, -.076, .015, 0, 4.4, 13], [.22, -.050, .013, 7, 2.6, 12], [.30, -.006, .007, 10, .2, 10], [.40, .034, .001, 11, -.8, 9]]),
    peito: { pende: 13, inc: 21, osc: 4.8, vira: 20, tomba: 3.6, ombro: 17, avanca: .040, surto: .010, atraso: .02 }, cab: { inc: 4 },
    braco: { a: -2, A: 46, b: 15, e: 94, E: 14, r: 12, R: 11, pr: 8, atraso: .015 }, dedos: [48, 56, 62, 66, 30],
  },
  andarAgachado: {
    v: 1.35, T: .98, apoio: .64, f0: .44, larg: .105, fora: 10,
    pisada: curva([[0, 13], [.08, 7], [.17, 0], [.50, 0], [.66, -10], [.80, -25], [.91, -40], [1, -52]]),
    ar: porLugar([[0, .06, .200, -54], [.22, .20, .232, -50], [.45, .50, .200, -28], [.68, .80, .150, -4], [.86, .96, .118, 11], [1, 1, .100, 13]]),
    quad: espelhar([[0, -.322, 0, -10, .8, 21], [.07, -.333, .012, -8, 4, 22], [.16, -.324, .026, -4.5, 5, 21.5], [.31, -.302, .034, 2.5, 2.2, 19.5], [.42, -.313, .020, 8.5, 0, 20]]),
    peito: { pende: 3, inc: 33, osc: 1.6, vira: 9, tomba: 3.2, ombro: 5, atraso: .03 }, cab: { inc: 6 },
    braco: { a: 19, A: 12, b: 19, e: 92, E: 7, r: 27, pr: 18, atraso: .03 }, dedos: [30, 36, 40, 44, 20],
  },
  correrAgachado: { // é este que vale no jogo: baixo, pernas abertas, passinho rápido e o tronco quase parado para a frente
    v: 3.2, T: .53, apoio: .46, f0: .385, larg: .118, fora: 11,
    pisada: curva([[0, 8], [.10, 2], [.20, 0], [.47, 0], [.62, -10], [.77, -26], [.89, -42], [1, -55]]),
    ar: porLugar([[0, .05, .205, -57], [.18, .13, .262, -66], [.36, .33, .285, -58], [.54, .61, .250, -36], [.72, .87, .180, -10], [.87, .99, .125, 5], [1, 1, .100, 8]]),
    quad: espelhar([[0, -.352, .006, -8, 1, 21], [.08, -.368, .018, -4, 4, 22], [.18, -.374, .028, 1.5, 5, 23], [.30, -.358, .024, 7, 2, 21.5], [.42, -.343, .008, 10, -1, 20.5]]),
    peito: { pende: 7, inc: 33, osc: 2, vira: 9, tomba: 3.5, ombro: 6, atraso: .02 }, cab: { inc: 5 },
    braco: { a: 12, A: 24, b: 19, e: 90, E: 10, r: 27, pr: 14, atraso: .02 }, dedos: [40, 48, 54, 58, 26],
  },
};
for (const m of Object.values(MARCHAS)) m.passada = m.v * m.T * m.apoio;
export const NOMES = Object.keys(MARCHAS);

// duração do ciclo nesta velocidade: mais devagar = passo menor e mais lento
export const periodo = (m, v) => m.T * sqrt(m.v / clamp(v, m.v * .30, m.v * 1.5));

const A = {}, B = {}, C = {}, D = {}, R = {};
const LADO_ALT = ALT_COXA - ALT_QUADRIL;
// posição do pé dentro da marcha: s é o tempo dentro do apoio (chao=true) ou do balanço (0 a 1); trav é quanto o corpo avança num apoio
export function pePasso(m, chao, s, trav, o, rola = 1, frente = 0) { // andando de costas: rola < 1 (pé rola menos) e frente > 0 (passo mais adiantado)
  const k = clamp(trav / m.passada, 0, 1.25), F0 = m.f0 * k + frente, F1 = F0 - trav, r = min(1, k);
  const apoia = (t, q) => { const a = m.pisada(t)[0] * r * rola; rolar(a, R); q.z = F0 - trav * t + R.dz; q.y = R.y; q.ang = a; q.ponta = R.ponta; };
  if (chao) { apoia(s, o); o.pivo = F0 - trav * s; return o; }
  const alt = f => ALT_QUADRIL + m.quad(f)[0] + LADO_ALT, fase = t => m.apoio + (1 - m.apoio) * t, base = (t, q) => m.ar(t, alt(fase(t)), r, F0, F1, q);
  const e = .02, esc = (1 - m.apoio) / m.apoio, [w0, w1] = m.costura || [.34, .34];
  base(s, o);
  // costura: posição e velocidade batem com o apoio nas duas pontas, então o pé não dá tranco nem escorrega (só mexe perto das pontas)
  if (s < w0) {
    const u = s / w0, u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = (u3 - 2 * u2 + u) * w0; apoia(1, A); apoia(1 - e, B); base(0, C); base(e, D);
    for (const c of ['z', 'y', 'ang']) o[c] += h0 * (A[c] - C[c]) + h1 * ((A[c] - B[c]) / e * esc - (D[c] - C[c]) / e);
  }
  if (s > 1 - w1) {
    const u = (s - 1 + w1) / w1, u2 = u * u, u3 = u2 * u, h0 = 3 * u2 - 2 * u3, h1 = (u3 - u2) * w1; apoia(0, A); apoia(e, B); base(1, C); base(1 - e, D);
    for (const c of ['z', 'y', 'ang']) o[c] += h0 * (A[c] - C[c]) + h1 * ((B[c] - A[c]) / e * esc - (C[c] - D[c]) / e);
  }
  apoia(1, A); o.ponta = A.ponta * (1 - suave(0, .35, s)); o.pivo = null;
  // nada do pé pode furar o chão: confere calcanhar, bola do pé e ponta do dedo já dobrada (a folga entra e sai aos poucos)
  const a = o.ang * G, d = a + o.ponta * G, c = cos(a), q = sin(a), baixo = o.y + min(-.09 * c - .058 * q, -.09 * c + .124 * q, -.064 * c + .124 * q - .026 * cos(d) + .076 * sin(d));
  const folga = .012 * suave(0, .25, s) * suave(0, .2, 1 - s); if (baixo < folga) o.y += folga - baixo;
  return o;
}
