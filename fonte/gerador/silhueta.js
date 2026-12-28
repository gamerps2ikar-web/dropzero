// silhueta de mulher adulta, por cima de qualquer roupa: cintura marcada, quadril mais largo e busto natural. Todas as camadas da roupa mexem juntas, então nada atravessa.
// p = ponto [x, y, z] com o boneco em pé; braco = quanto o ponto é do braço (0 a 1). curvas = 0: só ombro e braço mais finos
import { ombro, cotovelo, pulso } from './esqueleto.js';
const { abs, exp } = Math, sino = (v, c, l) => exp(-(((v - c) / l) ** 2)), suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const FEMININAS = ['bia', 'mare', 'rainha', 'lila', 'nina'], ADULTAS = ['bia', 'mare', 'rainha'];
// braço e ombro mais finos: cada ponto chega mais perto do osso. No pulso volta ao normal, porque a mão é a mesma e segura a arma no mesmo lugar
const osso = (p, a, b) => { const u = [0, 1, 2].map(e => b[e] - a[e]), l = u.reduce((s, v) => s + v * v, 0), t = Math.min(1, Math.max(0, u.reduce((s, v, e) => s + v * (p[e] - a[e]), 0) / l)); return [t, [0, 1, 2].map(e => a[e] + u[e] * t)]; };
const afina = ([x, y, z]) => { const l = x < 0 ? -1 : 1, p = [abs(x), y, z], dentro = -.085 - ((p[0] - ombro[0]) + (y - ombro[1])) * .7071, k = suave(.030, -.045, dentro) * suave(.095, .150, p[0]) * (1 - suave(1.480, 1.520, y)); /* só o braço: nunca o pescoço nem a cabeça */ if (!k) return [x, y, z]; const [t1, a] = osso(p, ombro, cotovelo), [t2, b] = osso(p, cotovelo, pulso), d = q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), da = d(a), db = d(b), w = suave(-.02, .02, da - db), q = [0, 1, 2].map(e => a[e] + (b[e] - a[e]) * w), s = 1 - .20 * k * (1 - suave(.72, .98, t2 * w)); return [(q[0] + (p[0] - q[0]) * s) * l, q[1] + (y - q[1]) * s, q[2] + (z - q[2]) * s]; };
export const silhueta = (p0, braco = 0, curvas = 1) => {
  let [x, y, z] = afina(p0); x *= 1 - .055 * sino(y, 1.375, .075) * (1 - braco); // costas menos largas
  if (!curvas) return [x, y, z];
  if (y > 1.50 && z > -.02) { const f = suave(-.02, .045, z); x *= 1 - .085 * sino(y, 1.600, .038) * f; y -= .011 * (1 - suave(1.575, 1.650, y)) * suave(.028, .060, z) * suave(1.52, 1.56, y); } // rosto adulto: bochecha mais seca e queixo mais comprido
  const f = 1 - braco, cint = sino(y, 1.130, .100) * f, quad = sino(y, .925, .088) * f, a = abs(x), costas = suave(.02, -.08, z);
  const X = x * (1 - .225 * cint + .125 * quad), busto = .033 * sino(a, .066, .052) * sino(y, 1.318, y > 1.318 ? .066 : .046) * suave(.015, .075, z) * f;
  return [X, y, z * (1 - .15 * cint) + busto - .022 * costas * quad];
};
// a luz acompanha a forma nova
export const normal = (p, n, braco = 0, curvas = 1) => { const h = 1e-4, J = [0, 1, 2].map(k => { const a = [...p], b = [...p]; a[k] += h; b[k] -= h; const A = silhueta(a, braco, curvas), B = silhueta(b, braco, curvas); return A.map((v, e) => (v - B[e]) / (2 * h)); }), c = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], C = [c(J[1], J[2]), c(J[2], J[0]), c(J[0], J[1])], r = [0, 1, 2].map(e => C[0][e] * n[0] + C[1][e] * n[1] + C[2][e] * n[2]), l = Math.hypot(...r) || 1; return r.map(v => v / l); };
// numa malha inteira. osso/peso: quatro por ponto; un: quanto vale uma normal inteira (127 em bytes, 1 em números)
export const aplica = (P, N, osso, peso, ossos, un = 1, passo = 3, curvas = 1) => { for (let i = 0; i < P.length / 3; i++) { let t = 0, soma = 0; for (let e = 0; e < 4; e++) { const w = peso[i * 4 + e]; soma += w; if (/^(braco|cotov|ante|punho|mao|indi|medio|anel|mini|poleg)/.test(ossos[osso[i * 4 + e]])) t += w; } const p = [0, 1, 2].map(e => P[i * 3 + e]), k = t / (soma || 1), q = silhueta(p, k, curvas), n = normal(p, [0, 1, 2].map(e => N[i * passo + e]), k, curvas); for (let e = 0; e < 3; e++) { P[i * 3 + e] = q[e]; N[i * passo + e] = n[e] * un; } } };
