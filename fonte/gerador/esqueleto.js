// Esqueleto do boneco em pose "A" (braços a 45 graus). Medidas em metros, +Y para cima, +Z é a frente, +X é a esquerda dele.
import { soma, sub, esc, unit, cruz, dot, suave, clamp } from './sdf.js';

const J = {};
export const ossos = []; // [nome, pai, posição]
const osso = (nome, pai, p) => { J[nome] = p; ossos.push({ nome, pai, p }); };

osso('quadril', null, [0, .96, 0]);
osso('coluna1', 'quadril', [0, 1.06, -.008]);
osso('coluna2', 'coluna1', [0, 1.17, -.014]);
osso('peito', 'coluna2', [0, 1.29, -.018]);
osso('pescoco', 'peito', [0, 1.475, -.024]);
osso('cabeca', 'pescoco', [0, 1.56, -.008]);

export const ombro = [.192, 1.414, -.024], dBraco = unit([1, -1, 0]);
export const cotovelo = soma(ombro, esc(dBraco, .282)), dAnte = unit([.66, -.74, .14]);
export const pulso = soma(cotovelo, esc(dAnte, .25)), meioAnte = soma(cotovelo, esc(dAnte, .125));
export const palma = unit(sub([-.74, -.66, 0], esc(dAnte, dot([-.74, -.66, 0], dAnte)))), polegarLado = cruz(palma, dAnte);
// ponto da mão: d ao longo dos dedos, t para o lado do polegar, n saindo da palma
export const naMao = (d, t, n) => soma(pulso, soma(esc(dAnte, d), soma(esc(polegarLado, t), esc(palma, n))));

export const coxa = [.090, .915, -.002], joelho = [.101, .495, .012], tornozelo = [.105, .090, -.012], bola = [.115, .026, .112];

// dedos: base e três falanges
const D = [['indi', .090, .0320, .05, [.043, .027, .022]], ['medio', .094, .0108, .005, [.047, .030, .023]], ['anel', .089, -.0105, -.04, [.044, .028, .022]], ['mini', .080, -.0300, -.10, [.034, .022, .019]]];
export const dedos = D.map(([nome, d, t, leque, L]) => {
  const p = [naMao(d, t, 0)], dir = unit(soma(dAnte, soma(esc(polegarLado, leque), esc(palma, .04))));
  let a = p[0]; for (const l of L) p.push(a = soma(a, esc(dir, l)));
  return { nome, p, r: nome === 'mini' ? [.0104, .0094, .0084, .0072] : [.0118, .0106, .0095, .0082] };
});
dedos.push({ nome: 'poleg', p: [naMao(.020, .027, .008), naMao(.055, .050, .014), naMao(.085, .063, .018), naMao(.110, .070, .022)], r: [.0165, .0134, .0118, .0098] });

const v = (p, s) => [p[0] * s, p[1], p[2]];
for (const [L, s] of [['E', 1], ['D', -1]]) {
  osso('clav' + L, 'peito', v([.028, 1.428, -.006], s));
  osso('ombro' + L, 'clav' + L, v(ombro, s));      // meio-giro: mantém o volume do ombro
  osso('braco' + L, 'clav' + L, v(ombro, s));
  osso('cotov' + L, 'braco' + L, v(cotovelo, s));  // meio-giro do cotovelo
  osso('ante' + L, 'braco' + L, v(cotovelo, s));
  osso('anteM' + L, 'ante' + L, v(meioAnte, s));   // metade da torção do antebraço
  osso('punho' + L, 'ante' + L, v(pulso, s));      // torção inteira, no pulso
  osso('mao' + L, 'ante' + L, v(pulso, s));
  for (const d of dedos) for (let i = 0; i < 3; i++) osso(d.nome + (i + 1) + L, i ? d.nome + i + L : 'mao' + L, v(d.p[i], s));
  osso('viril' + L, 'quadril', v(coxa, s));        // meio-giro do quadril
  osso('coxa' + L, 'quadril', v(coxa, s));
  osso('joelho' + L, 'coxa' + L, v(joelho, s));    // meio-giro do joelho
  osso('canela' + L, 'coxa' + L, v(joelho, s));
  osso('pe' + L, 'canela' + L, v(tornozelo, s));
  osso('ponta' + L, 'pe' + L, v(bola, s));
}
export const juntas = J;
export const indice = Object.fromEntries(ossos.map((o, i) => [o.nome, i]));

// ---------- pesos: quanto cada osso puxa cada ponto (sempre calculado para o lado esquerdo e espelhado) ----------
const tres = (u, a, b, c) => u < .5 ? [[a, 1 - 2 * u], [b, 2 * u]] : [[b, 2 - 2 * u], [c, 2 * u - 1]];
const multiplica = (l, k) => l.map(([n, w]) => [n, w * k]);
const ao = (p, o, d) => (p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1] + (p[2] - o[2]) * d[2];
const espelhaNome = n => n.endsWith('E') ? n.slice(0, -1) + 'D' : n;
export const espelhaPesos = l => l.map(([n, w]) => [espelhaNome(n), w]);
const nosDoisLados = f => p => p[0] >= 0 ? f(p) : espelhaPesos(f([-p[0], p[1], p[2]]));

const pTronco = p => {
  const y = p[1], a = suave(1.00, 1.12, y), b = suave(1.11, 1.23, y), c = suave(1.22, 1.36, y);
  return [['quadril', 1 - a], ['coluna1', a - b], ['coluna2', b - c], ['peito', c]];
};
const pBraco = p => { // do ombro até o pulso
  const t = ao(p, cotovelo, dBraco);
  const u = suave(-.055, .055, t);
  if (u <= 0) return [['bracoE', 1]];
  const w = tres(u, 'bracoE', 'cotovE', 'anteE');
  if (u < 1) return w;
  const g = clamp((ao(p, cotovelo, dAnte) - .045) / .195);
  return tres(g, 'anteE', 'anteME', 'punhoE');
};
const pVestido = p => { // tronco com mangas
  const [x, y] = p, t = ao(p, ombro, dBraco), q = ((x - ombro[0]) + (y - ombro[1])) * Math.SQRT1_2;
  const u = suave(-.075, .075, t) * suave(-.115, -.062, q);
  const cl = suave(.03, .13, x) * suave(1.30, 1.42, y) * .85;
  const corpo = [...multiplica(pTronco(p), 1 - cl), ['clavE', cl]];
  if (u <= 0) return corpo;
  const l = u < .5 ? [...multiplica(corpo, 1 - 2 * u), ['ombroE', 2 * u]] : [['ombroE', 2 - 2 * u], ...multiplica(pBraco(p), 2 * u - 1)];
  return l;
};
const pPerna = p => {
  const y = p[1], z = p[2];
  if (y > .72) {
    const lado = suave(-.004, .035, p[0]), u = suave(-.075, .085, .905 - y + z * .22) * lado;
    return tres(u, 'quadril', 'virilE', 'coxaE');
  }
  if (y > .30) return tres(suave(-.075, .075, .50 - y), 'coxaE', 'joelhoE', 'canelaE');
  const u = suave(.175, .095, y); return [['canelaE', 1 - u], ['peE', u]];
};
const pPe = p => { const u = suave(.085, .150, p[2]); const a = suave(.190, .105, p[1]); return [['canelaE', 1 - a], ['peE', a * (1 - u)], ['pontaE', a * u]]; };
const pCabeca = p => { const y = p[1] + p[2] * .35, a = suave(1.440, 1.500, y), b = suave(1.515, 1.590, y); return [['peito', 1 - a], ['pescoco', a - b], ['cabeca', b]]; };
const pDedo = k => p => {
  const d = dedos[k]; let w = [[d.nome + '1E', 1]];
  for (let i = 1; i < 3; i++) { const dir = unit(sub(d.p[i + 1], d.p[i])), u = suave(-.008, .008, ao(p, d.p[i], dir)); if (u > 0) w = [[d.nome + i + 'E', 1 - u], [d.nome + (i + 1) + 'E', u]]; }
  const u0 = k === 4 ? 1 : suave(-.012, .006, ao(p, d.p[0], unit(sub(d.p[1], d.p[0]))));
  return u0 >= 1 ? w : [['maoE', 1 - u0], ...multiplica(w, u0)];
};
const pMao = p => {
  const g = suave(-.02, .015, ao(p, pulso, dAnte)); let l = [['punhoE', 1 - g], ['maoE', g]];
  const t = suave(.020, .050, ao(p, pulso, polegarLado)) * suave(.085, .055, ao(p, pulso, dAnte)) * suave(.0, .03, ao(p, pulso, dAnte));
  if (t > 0) l = [...multiplica(l, 1 - t * .8), ['poleg1E', t * .8]];
  return l;
};

export const pesos = {
  tronco: nosDoisLados(pTronco), vestido: nosDoisLados(pVestido), braco: nosDoisLados(pBraco), perna: nosDoisLados(pPerna),
  pe: nosDoisLados(pPe), cabeca: pCabeca, dedo: k => nosDoisLados(pDedo(k)), mao: nosDoisLados(pMao),
  fixo: (...l) => nosDoisLados(() => l.length === 1 && typeof l[0] === 'string' ? [[l[0], 1]] : l),
};
// deixa no máximo 4 ossos por ponto, somando 1
export const quatro = l => {
  const m = new Map(); for (const [n, w] of l) if (w > 1e-3) m.set(n, (m.get(n) || 0) + w);
  const s = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), t = s.reduce((q, e) => q + e[1], 0) || 1;
  return s.map(([n, w]) => { if (!(n in indice)) throw new Error('osso ' + n); return [indice[n], w / t]; });
};
export { clamp };
