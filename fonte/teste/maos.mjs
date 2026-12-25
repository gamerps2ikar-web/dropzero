// Mão, dedos e antebraço contra a forma real do corpo (a mesma que gera o boneco) e contra o coldre. Negativo = entrou.
import * as THREE from 'three'; import { readFileSync } from 'fs'; globalThis.window = { THREE };
const M = process.argv[2] || '../site/js/movimento.js';
const { lerBoneco, montar } = await import('../site/js/boneco.js'), { Boneco, COLDRE } = await import(M), { V, Q } = await import('../site/js/corpo.js'), { formas } = await import('../gerador/manequim.js');
const dados = lerBoneco(readFileSync(new URL('../site/dados/boneco.json', import.meta.url))), HZ = 60;
const mx = Math.max, faixa = (f, a, b) => (x, y, z) => mx(f(x, y, z), a - y, y - b), T = formas.tronco, coxa = faixa(formas.pernaC, .47, .86);
const partes = [['quadril', 'quadril', faixa(T, .85, 1.06)], ['barriga', 'coluna1', faixa(T, 1.05, 1.17)], ['barriga', 'coluna2', faixa(T, 1.16, 1.29)], ['peito', 'peito', faixa(T, 1.26, 1.40)]]; const esp = f => (x, y, z) => f(-x, y, z);
partes.push(['coxaE', 'coxaE', coxa], ['coxaD', 'coxaD', esp(coxa)], ['canelaE', 'canelaE', faixa(formas.pernaB, .12, .48)], ['canelaD', 'canelaD', esp(faixa(formas.pernaB, .12, .48))]);
const cx = (p, c, h) => { const x = Math.abs(p.x - c[0]) - h[0], y = Math.abs(p.y - c[1]) - h[1], z = Math.abs(p.z - c[2]) - h[2]; return Math.hypot(mx(x, 0), mx(y, 0), mx(z, 0)) + Math.min(mx(x, y, z), 0); };
const pts = s => [['mao', V(0, 0, 0), .024], ...['indi', 'medio', 'anel', 'mini'].flatMap(d => [[d + '1', null, .012], [d + '2', null, .011], [d + '3', null, .010]]), ['poleg2', null, .013], ['poleg3', null, .011]].map(([o, , r]) => [o + s, r]);
const novo = a => { const b = montar(dados, new THREE.MeshBasicMaterial()), B = new Boneco(b, new THREE.Group(), new THREE.Group()); if (a) B.comecarCom(a); return B; }, v = V(), u = V(), q = Q();
function rodar(nome, B, seg, cmd, antes = 1.5) { if (process.env.SO && !new RegExp(process.env.SO).test(nome)) return 9;
  const pior = {}; for (let k = 0; k < antes * HZ; k++) B.atualizar(1 / HZ, cmd(-1, B)); let t = 0;
  for (let k = 0; k < seg * HZ; k++, t += 1 / HZ) {
    B.atualizar(1 / HZ, cmd(t, B)); const { W, P } = B.corpo, bind = B.b.bind; B.raiz.position.set(0, 0, 0); B.raiz.rotation.y = 0; B.raiz.updateMatrixWorld(true);
    { const C = B.corpo, z = (o, p) => v.copy(p).sub(P[o]).applyQuaternion(q.copy(W[o]).invert()).add(bind[o]); const L = []; for (const [a, b, i, n, r1, r2] of [['coxaE', 'canelaE', .42, 1, .062, .050], ['canelaE', 'peE', .1, 1, .046, .034]]) for (let j = 0; j <= 6; j++) { const f = i + (n - i) * j / 6; L.push([a[0] === 'c' && a[1] === 'o' ? 'coxa' : 'canela', r1 + (r2 - r1) * f, V().lerpVectors(P[a], P[b], f)]); }
      for (const f of [-.04, .03, .10, .16]) L.push(['pe', .034, V(0, -.05, f).applyQuaternion(W.peE).add(P.peE)]);
      for (const [o, r, p] of L) for (const [m, osso, f] of [['coxa', 'coxaD', esp(faixa(formas.pernaC, .47, .74))], ['canela', 'canelaD', esp(faixa(formas.pernaB, .05, .50))], ['pe', 'peD', null]]) { z(osso, p); const d = (f ? f(v.x, v.y, v.z) : cx(v, [-.11, .045, .045], [.022, .02, .09]) - .012) - r - .004, c = 'pernas ' + o + '-' + m; if (!(pior[c]?.[0] <= d)) pior[c] = [d, '', t, B.fase]; } }
    for (const s of ['E', 'D']) {
      const L = pts(s).map(([o, r]) => [o, r, V().setFromMatrixPosition(B.b.O[o].matrixWorld)]), a = P['ante' + s], m = P['mao' + s]; for (const f of [.35, .6, .85]) L.push(['ante' + s, .037 - .012 * f, V().lerpVectors(a, m, f)]);
      for (const [o, r, p] of L) {
        for (const [n, osso, f] of partes) { v.copy(p).sub(P[osso]).applyQuaternion(q.copy(W[osso]).invert()).add(bind[osso]); const d = f(v.x, v.y, v.z) - r - (o.startsWith('ante') ? .004 : 0) - .004, c = s + ' ' + n; if (!(pior[c]?.[0] <= d)) pior[c] = [d, o, t, B.fase]; }
        if (B.naMao !== 'pistola' && !(B.gesto?.qual === 'pistola' && s === 'D')) { v.copy(p).sub(P.coxaD).applyQuaternion(q.copy(W.coxaD).invert()).sub(COLDRE.p).applyQuaternion(q.copy(COLDRE.q).invert()); const d = cx(v, [.004, .008, .052], [.026, .038, .095]) - r, c = s + ' coldre'; if (!(pior[c]?.[0] <= d)) pior[c] = [d, o, t, B.fase]; }
      }
    }
  }
  const l = Object.entries(pior).filter(([c]) => !process.env.PERNAS || c.startsWith('pernas')).sort((a, b) => a[1][0] - b[1][0]).slice(0, 4); console.log(nome.padEnd(26), l.map(([c, [d, o, t, f]]) => `${c} ${(d * 100).toFixed(1)}cm (${o} f${f.toFixed(2)})`).join(' | ')); return l[0][1][0];
}
const G = Math.PI / 180, c = (v, ag, g = 0) => () => ({ x: Math.sin(g * G), z: Math.cos(g * G), v, agachado: !!ag, olha: 0 }), arma = process.argv[3] || ''; let ruim = 9; const R = (...a) => { ruim = Math.min(ruim, rodar(...a)); };
console.log('== mãos ' + (arma || 'livres'));
for (const [n, v, ag] of [['parado', 0], ['agachado', 0, 1], ['andar', 1.45], ['correr', 5], ['agachado andando', 1.35, 1]]) R(n, novo(arma), v ? 2 : 8, c(v, ag));
for (const [n, v, ag] of [['andar', 1.45], ['correr', 5], ['agachado', 1.35, 1]]) for (const g of [45, 60, 75, 90, 115, 180, -90]) R(`${n} ${g}°`, novo(arma), 2, c(v, ag, g));
R('agacha e levanta', novo(arma), 3, t => c(0, t > .3 && t < 1.7)()); R('corre, agacha, corre', novo(arma), 4, t => c(t > .5 && t < 2.2 ? 1.35 : 5, t > .5 && t < 2.2)()); R('para e corre', novo(arma), 4, t => c(t > .5 && t < 2 ? 0 : 5, 0)()); R('zigue-zague', novo(arma), 4, t => c(5, 0, 100 * Math.sin(t * 2.5))());
if (!arma) for (const q of ['fuzil', 'pistola']) for (const [n, v, ag] of [['parado', 0], ['correndo', 5], ['agachado', 0, 1]]) { let f = 0; R(`puxar ${q} ${n}`, novo(''), 1.4, (t, B) => { if (t >= 0 && !f) { f = 1; B.usar(q); } return c(v, ag)(); }); }
if (!arma) for (const [n, v, g] of [['parado', 0, 0], ['andando', 1.45, 0], ['correndo', 5, 0], ['de lado', 1.45, 90], ['correndo de lado', 5, 90], ['de costas', 1.45, 180]]) for (const k of [.1, .25]) { let f = 0; R(`pular ${n} ${k}`, novo(''), 1.7, (t, B) => { if (t >= k && !f) { f = 1; B.pular(); } return c(v, 0, g)(); }); }
if (!arma) for (const [de, pa] of [['', 'fuzil'], ['', 'pistola'], ['fuzil', 'pistola'], ['pistola', 'fuzil']]) for (const v of [0, 5]) { let i = 0; R(`troca no pulo ${de}>${pa} v${v}`, novo(de), 2.8, (t, B) => { if (t >= .1 && i < 1) { i = 1; B.pular(); } if (t >= .32 && i < 2) { i = 2; B.usar(pa); } return c(v, 0)(); }); }
console.log('pior', (ruim * 100).toFixed(1) + 'cm');
