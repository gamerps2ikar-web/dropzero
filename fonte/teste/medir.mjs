// Mede o que o olho não pega: pé escorregando, perna esticada, tranco, mão fora da arma, arma ou mão dentro do corpo.
// uso: node teste/medir.mjs [nome do teste]
import * as THREE from 'three'; import { readFileSync } from 'fs';
globalThis.window = { THREE };
const { lerBoneco, montar } = await import('../site/js/boneco.js'), { Boneco, PUXAR } = await import('../site/js/movimento.js'), { MARCHAS } = await import('../site/js/marcha.js'), { V, Q, G } = await import('../site/js/corpo.js'), { Mundo } = await import('../site/js/pista.js');
const buf = readFileSync(new URL('../site/dados/boneco.json', import.meta.url)), dados = lerBoneco(buf), HZ = 120, dt = 1 / HZ, L = ['E', 'D'];
const novo = arma => { const b = montar(dados, new THREE.MeshBasicMaterial()), B = new Boneco(b, new THREE.Group(), new THREE.Group(), new Mundo(process.env.PISTA ? [{ x0: 500, x1: 501, z0: 500, z1: 501, y0: 0, y1: 1 }] : [])); if (arma) B.comecarCom(arma); return B; };
const ossos = ['quadril', 'peito', 'cabeca', ...L.flatMap(s => ['coxa', 'canela', 'pe', 'braco', 'ante', 'mao'].map(n => n + s))];

// distância de um ponto (espaço do peito ou da cabeça) até o corpo: negativo = dentro
const elip = (p, c, r) => { const x = (p.x - c[0]) / r[0], y = (p.y - c[1]) / r[1], z = (p.z - c[2]) / r[2], k = Math.hypot(x, y, z); return (k - 1) * Math.min(...r); };
const peitoD = p => Math.min(elip(p, [0, .02, .0], [.165, .17, .108]), elip(p, [0, -.16, .0], [.135, .16, .09]));
const cabD = p => elip(p, [0, .115, .012], [.082, .125, .105]);

export function rodar(nome, B, passos, cmdDe, antes = 0) {
  const r = { escorrega: 0, escQ: '', fura: 0, flutua: 0, perna: 0, vel: {}, tranco: 0, trancoQ: '', maoD: 0, maoE: 0, punho: 0, torc: 0, armaCorpo: 9, armaQ: '', maoCorpo: 9 }, W0 = {}, v0 = {}, ct = { E: null, D: null }; let t = 0, n = 0;
  for (let k = 0; k < antes * HZ; k++) B.atualizar(dt, cmdDe(-1, B));
  const picos = [];
  for (let k = 0; k < passos * HZ; k++, t += dt) {
    B.atualizar(dt, cmdDe(t, B)); const C = B.corpo, { W, P } = C, mundo = p => p.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), B.vira).add(B.pos);
    for (const s of L) {
      const e = B.pe[s], ponto = (y, z) => mundo(V(0, y, z).applyQuaternion(W['pe' + s]).add(P['pe' + s])), cal = ponto(-.09, -.058), bola = ponto(-.09, .124), dedo = mundo(V(0, -.026, .076).applyQuaternion(W['ponta' + s]).add(V(0, -.064, .124).applyQuaternion(W['pe' + s])).add(P['pe' + s])), baixo = Math.min(cal.y, bola.y, dedo.y);
      r.perna = Math.max(r.perna, P['pe' + s].distanceTo(B.p.pe[s].p));
      const apoiado = !B.voando && (B.andando ? e.chao : !e.passo); if (apoiado) { r.fura = Math.min(r.fura, baixo); r.flutua = Math.max(r.flutua, baixo); }
      const c = !apoiado ? null : cal.y < bola.y - .004 ? ['cal', cal] : dedo.y < bola.y - .004 ? ['dedo', dedo] : ['bola', bola];
      if (c && ct[s] && ct[s][0] === c[0]) { const v = Math.hypot(c[1].x - ct[s][1].x, c[1].z - ct[s][1].z) * HZ; if (v > r.escorrega) { r.escorrega = v; r.escQ = `${s} t${t.toFixed(2)} f${B.fase.toFixed(2)} ang${e.ang.toFixed(0)}`; } } ct[s] = c;
      const m = B.p.mao[s], er = P['mao' + s].distanceTo(m.p); r['mao' + s] = Math.max(r['mao' + s], er);
      const fa = C.braco[s].d2.clone().applyQuaternion(W['ante' + s]), dd = C.maoBind[s].D.clone().applyQuaternion(W['mao' + s]); const pu = fa.angleTo(dd) / G; if (pu > r.punho) { r.punho = pu; r.punhoQ = `${s} t${t.toFixed(2)}`; }
      const to = Math.abs(C['torcao' + s]); if (to > r.torc) { r.torc = to; r.torcQ = `${s} t${t.toFixed(2)}`; }
      const mc = C.maoBind[s].D.clone().multiplyScalar(.07).applyQuaternion(W['mao' + s]).add(P['mao' + s]).sub(P.peito).applyQuaternion(W.peito.clone().invert()); const md = peitoD(mc); if (md < r.maoCorpo) { r.maoCorpo = md; r.maoCorpoQ = `${s} t${t.toFixed(2)} f${B.fase.toFixed(2)}`; }
    }
    for (const o of ossos) { const w = W[o]; if (W0[o]) { const d = w.clone().multiply(W0[o].clone().invert()); if (d.w < 0) { d.x *= -1; d.y *= -1; d.z *= -1; d.w *= -1; } const a = 2 * Math.acos(Math.min(1, d.w)), sn = Math.sqrt(1 - d.w * d.w) || 1, v = V(d.x / sn, d.y / sn, d.z / sn).multiplyScalar(a / G * HZ); if (v0[o]) { const ac = v.distanceTo(v0[o]); r.vel[o] = Math.max(r.vel[o] || 0, v.length()); picos.push([ac, o, t, B.fase]); } v0[o] = v; } W0[o] = w.clone(); }
    if (B.naMao) { const pi = B.naMao === 'pistola', a = pi ? B.pistola : B.arma; for (const [y, z] of pi ? [[.03, -.05], [-.1, -.04], [.03, .05], [.03, .135]] : [[.02, -.28], [-.04, -.28], [.03, -.15], [.05, .05], [.03, .25], [.03, .50], [-.14, .09]]) { const g = V(0, y, z).applyQuaternion(a.quaternion).add(a.position), c1 = peitoD(g.clone().sub(P.peito).applyQuaternion(W.peito.clone().invert())), c2 = cabD(g.clone().sub(P.cabeca).applyQuaternion(W.cabeca.clone().invert())), d = Math.min(c1, c2); if (d < r.armaCorpo) { r.armaCorpo = d; r.armaQ = `${c1 < c2 ? 'peito' : 'cabeça'} z${z} t${t.toFixed(2)}`; } } }
  }
  picos.sort((a, b) => b[0] - a[0]); const vistos = []; for (const p of picos) { if (vistos.length >= 3) break; if (!vistos.some(v => v[1] === p[1] && Math.abs(v[2] - p[2]) < .1)) vistos.push(p); }
  const cm = v => (v * 100).toFixed(1); console.log(`${nome.padEnd(24)} pé: escorrega ${cm(r.escorrega)} cm/s (${r.escQ}) fura ${cm(r.fura)} flutua ${cm(r.flutua)} erro ${cm(r.perna)} | mão erro D ${cm(r.maoD)} E ${cm(r.maoE)} punho ${r.punho.toFixed(0)}° (${r.punhoQ}) torção ${r.torc.toFixed(0)}° (${r.torcQ}) | mão-corpo ${cm(r.maoCorpo)} (${r.maoCorpoQ})${B.naMao ? ` arma-corpo ${cm(r.armaCorpo)} (${r.armaQ})` : ''}\n${' '.repeat(25)}trancos °/s por quadro: ${vistos.map(p => `${p[1]} ${p[0].toFixed(0)} t${p[2].toFixed(2)} f${p[3].toFixed(2)}`).join(' · ')}`);
  return r;
}
const anda = (m, ag) => () => ({ x: 0, z: m ? 1 : 0, v: m ? MARCHAS[m].v : 0, agachado: !!ag });
const T = {
  ciclos() { for (const arma of ['', 'fuzil', 'pistola']) { console.log('\n== ' + (arma || 'sem arma')); rodar('parado', novo(arma), 6, anda(null), 2); rodar('andar', novo(arma), 5, anda('andar'), 2); rodar('correr', novo(arma), 5, anda('correr'), 2); rodar('agachado', novo(arma), 6, anda(null, 1), 2); rodar('andarAgachado', novo(arma), 5, anda('andarAgachado', 1), 2); rodar('correrAgachado', novo(arma), 5, anda('correrAgachado', 1), 2); } },
  puxar(arma = 'fuzil') { console.log('\n== puxar e guardar ' + arma); for (const [n, m, ag] of [['parado', null], ['andar', 'andar'], ['correr', 'correr'], ['agachado', null, 1], ['correrAgachado', 'correrAgachado', 1]]) { let f = 0; rodar('puxar ' + n, novo(''), 1.6, (t, B) => { if (t >= 0 && !f) { f = 1; B.usar(arma); } return anda(m, ag)(); }, 2); let g = 0; rodar('guardar ' + n, novo(arma), 1.6, (t, B) => { if (t >= 0 && !g) { g = 1; B.usar(''); } return anda(m, ag)(); }, 2); } },
  pistola() { T.puxar('pistola'); },
  lado() {
    console.log('\n== de lado e de costas (olhando para a frente)'); const R2 = Math.PI / 180;
    for (const [n, v, ag] of [['andar', 1.45], ['correr', 5], ['agachado', 1.35, 1], ['correr agachado', 3.2, 1]]) for (const g of [45, 90, 135, 180, -90]) rodar(`${n} ${g}°`, novo(''), 3, () => ({ x: Math.sin(g * R2), z: Math.cos(g * R2), v, agachado: !!ag, olha: 0 }), 2);
    rodar('zigue-zague correndo', novo(''), 5, t => ({ x: Math.sin(t * 2.5), z: Math.cos(t * 2.5), v: 5, agachado: false, olha: 0 }), 1);
  },
  pulo() {
    console.log('\n== pulo'); const c = (v, g = 0, ag) => ({ x: Math.sin(g), z: Math.cos(g), v, agachado: !!ag, olha: 0 }), P = (n, f, a, q = [.3]) => { let i = 0; rodar(n, novo(a), 2.2, (t, B) => { if (t >= 0 && i < q.length && t >= q[i]) { i++; B.pular(); } return f(t); }, 1.5); };
    P('pula parado', () => c(0)); P('pula andando', () => c(1.45)); P('pula correndo', () => c(5)); P('pula correndo f2', () => c(5), 0, [.45]); P('pula correndo f3', () => c(5), 0, [.60]); P('pula de lado', () => c(1.45, 1.571)); P('pula correndo de lado', () => c(5, 1.571)); P('pula para trás', () => c(1.45, 3.14)); P('pula e solta no ar', t => c(t < .6 ? 5 : 0)); P('pula parado e sai', t => c(t < .6 ? 0 : 5)); P('agachado', () => c(0, 0, 1)); P('dois seguidos', () => c(5), 0, [.2, .95]); P('fuzil correndo', () => c(5), 'fuzil'); P('pistola parado', () => c(0), 'pistola');
    for (const [de, pa] of [['', 'fuzil'], ['', 'pistola'], ['fuzil', 'pistola'], ['pistola', 'fuzil']]) for (const v of [0, 5]) { let i = 0; rodar(`troca ${de || '-'}→${pa} v${v}`, novo(de), 3, (t, B) => { if (t >= .3 && i < 1) { i = 1; B.pular(); } if (t >= .52 && i < 2) { i = 2; B.usar(pa); } return c(v); }, 1.5); }
  },
  trocas() {
    console.log('\n== transições'); const c = (x, z, v, ag = false) => ({ x, z, v, agachado: ag });
    rodar('parado→correr→parado', novo(0), 4, t => t < .5 || t > 2.3 ? c(0, 0, 0) : c(0, 1, 5), 1);
    rodar('parado→andar→parado', novo(0), 4, t => t < .5 || t > 2.3 ? c(0, 0, 0) : c(0, 1, 1.45), 1);
    rodar('meia-volta correndo', novo(0), 4, t => t < 1.5 ? c(0, 1, 5) : c(0, -1, 5), 1);
    rodar('curva 90 andando', novo(0), 4, t => t < 1.5 ? c(0, 1, 1.45) : c(1, 0, 1.45), 1);
    rodar('agachar e levantar', novo(0), 4, t => c(0, 0, 0, t > .5 && t < 2.3), 1);
    rodar('correr→correr agachado', novo(0), 4, t => t > 1 && t < 2.6 ? c(0, 1, 3.2, true) : c(0, 1, 5), 1);
    rodar('andar→correr→andar', novo(0), 4, t => t > 1 && t < 2.6 ? c(0, 1, 5) : c(0, 1, 1.45), 1);
    rodar('vira parado 180', novo(0), 3, t => t < .5 ? c(0, 0, 0) : t < .62 ? c(0, -1, 1.1) : c(0, 0, 0), 1);
  },
};
const so = process.argv[2]; for (const k in T) if (!so || so === k) T[k]();
