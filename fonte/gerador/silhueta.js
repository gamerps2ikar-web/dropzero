// silhueta de mulher adulta, por cima de qualquer roupa: cintura marcada, quadril mais largo e busto natural. Todas as camadas da roupa mexem juntas, então nada atravessa.
// p = ponto [x, y, z] com o boneco em pé; braco = quanto o ponto é do braço (0 a 1): o braço não muda
const { abs, exp } = Math, sino = (v, c, l) => exp(-(((v - c) / l) ** 2)), suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const ADULTAS = ['bia', 'mare', 'rainha'];
export const silhueta = ([x, y, z], braco = 0) => {
  const f = 1 - braco, cint = sino(y, 1.130, .100) * f, quad = sino(y, .925, .088) * f, a = abs(x), costas = suave(.02, -.08, z);
  const X = x * (1 - .225 * cint + .125 * quad), busto = .033 * sino(a, .066, .052) * sino(y, 1.318, y > 1.318 ? .066 : .046) * suave(.015, .075, z) * f;
  return [X, y, z * (1 - .15 * cint) + busto - .022 * costas * quad];
};
// a luz acompanha a forma nova
export const normal = (p, n, braco = 0) => { const h = 1e-4, J = [0, 1, 2].map(k => { const a = [...p], b = [...p]; a[k] += h; b[k] -= h; const A = silhueta(a, braco), B = silhueta(b, braco); return A.map((v, e) => (v - B[e]) / (2 * h)); }), c = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], C = [c(J[1], J[2]), c(J[2], J[0]), c(J[0], J[1])], r = [0, 1, 2].map(e => C[0][e] * n[0] + C[1][e] * n[1] + C[2][e] * n[2]), l = Math.hypot(...r) || 1; return r.map(v => v / l); };
// numa malha inteira. osso/peso: quatro por ponto; un: quanto vale uma normal inteira (127 em bytes, 1 em números)
export const aplica = (P, N, osso, peso, ossos, un = 1, passo = 3) => { for (let i = 0; i < P.length / 3; i++) { let t = 0, soma = 0; for (let e = 0; e < 4; e++) { const w = peso[i * 4 + e]; soma += w; if (/^(braco|cotov|ante|punho|mao|indi|medio|anel|mini|poleg)/.test(ossos[osso[i * 4 + e]])) t += w; } const p = [0, 1, 2].map(e => P[i * 3 + e]), k = t / (soma || 1), q = silhueta(p, k), n = normal(p, [0, 1, 2].map(e => N[i * passo + e]), k); for (let e = 0; e < 3; e++) { P[i * 3 + e] = q[e]; N[i * passo + e] = n[e] * un; } } };
