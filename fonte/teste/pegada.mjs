// Procura o jeito mais confortável de segurar a arma: punho reto, antebraço sem torcer demais, cotovelo e coronha fora do corpo.
import * as THREE from 'three'; import { readFileSync } from 'fs'; globalThis.window = { THREE };
const { lerBoneco, montar } = await import('../site/js/boneco.js'), { Corpo, novaPose, V, Q, G } = await import('../site/js/corpo.js'), { giroCano } = await import('../site/js/arma.js');
const dados = lerBoneco(readFileSync(new URL('../site/dados/boneco.json', import.meta.url))), C = new Corpo(montar(dados, new THREE.MeshBasicMaterial())), p = novaPose(); p.quadP.set(0, .96, 0);
for (const s of ['E', 'D']) { p.pe[s].p.set(s === 'E' ? .1 : -.1, .09, 0); }
let semente = +(process.argv[2] || 1); const rnd = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 4294967296; }, gau = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.28318 * rnd());
// desejo: [lado, altura, frente, vira, sobe, rola]
const QUER = { parado: [-.070, -.120, .215, 34, -34, 4], andar: [-.072, -.120, .215, 34, -30, 4], correr: [-.100, -.140, .210, 48, 24, 10], agachado: [-.075, -.080, .230, 24, -8, 2], andarAgachado: [-.078, -.095, .230, 28, 4, 2], correrAgachado: [-.095, -.130, .220, 46, 24, 8] };
const nomes = Object.keys(QUER), elip = (q, c, r) => (Math.hypot((q.x - c[0]) / r[0], (q.y - c[1]) / r[1], (q.z - c[2]) / r[2]) - 1) * Math.min(...r), torso = q => Math.min(elip(q, [0, .02, 0], [.165, .17, .108]), elip(q, [0, -.16, 0], [.135, .16, .09]));
const T = V(0, .944, .33), F = V(0, -.33, .944), X = V(1, 0, 0);
export function pegada([psi, tilt, th, phi, cz]) {
  const N = X.clone().multiplyScalar(Math.cos(psi * G)).addScaledVector(F, Math.sin(psi * G)), up = T.clone().applyAxisAngle(N, tilt * G), D = V().crossVectors(N, up).normalize(), c = V(0, -.058, -.040).addScaledVector(N, -.0165 - .004 * Math.sin(psi * G));
  const NE = V(-Math.sin(th * G), Math.cos(th * G), 0), DE = V(-Math.cos(th * G) * Math.cos(phi * G), -Math.sin(th * G) * Math.cos(phi * G), Math.sin(phi * G)), cE = V(0, .022, cz).addScaledVector(NE, -.0325);
  return { D: { c, palma: N, dedos: D }, E: { c: cE, palma: NE, dedos: DE } };
}
const pol0 = { D: V(-.46, -.86, -.24).normalize(), E: V(.52, -.84, -.05).normalize() }, q = Q(), a = V(), b = V(), d = V();
function custo(pg, h, quer, info) {
  d.set(Math.sin(h[3] * G) * Math.cos(h[4] * G), Math.sin(h[4] * G), Math.cos(h[3] * G) * Math.cos(h[4] * G)); giroCano(d, h[5], q); const g0 = V(h[0], h[1], h[2]); let k = 0; const W = [];
  for (const s of ['D', 'E']) {
    const g = pg[s], m = p.mao[s]; a.copy(g.dedos).applyQuaternion(q); b.copy(g.palma).applyQuaternion(q); m.p.copy(g.c).applyQuaternion(q).add(g0).addScaledVector(a, -.056).addScaledVector(b, -.015); C.maoGiro(s, a, b, m.r); m.p.add(C.P.peito);
    const eixo = m.p.clone().sub(C.P['braco' + s]).normalize(); m.polo.copy(pol0[s]).applyAxisAngle(eixo, h[s === 'D' ? 6 : 7] * G);
  }
  C.resolver(p);
  for (const s of ['D', 'E']) {
    const k1 = s === 'E' ? 1 : -1, W1 = C.W['mao' + s], Dm = C.maoBind[s].D.clone().applyQuaternion(W1), Nm = C.maoBind[s].N.clone().applyQuaternion(W1), S = V().crossVectors(Nm, Dm).multiplyScalar(k1), f = C.braco[s].d2.clone().applyQuaternion(C.W['ante' + s]);
    const fl = Math.atan2(f.dot(Nm), f.dot(Dm)) / G, dv = Math.atan2(f.dot(S), f.dot(Dm)) / G, to = C['torcao' + s], cot = C.P['ante' + s].clone().sub(C.P.peito), L = C.P['mao' + s].distanceTo(C.P['braco' + s]) / C.bracoMax;
    const pen = (v, l) => Math.max(0, Math.abs(v) - l); k += (pen(fl, 28) / 12) ** 2 + (pen(dv, 14) / 8) ** 2 + (pen(to, 55) / 16) ** 2 + (Math.max(0, .055 - torso(cot)) / .015) ** 2 + (Math.max(0, L - .95) / .02) ** 2 + ((s === 'D' ? h[6] : h[7]) / 32) ** 2 + (Math.max(0, cot.y - .02) / .03) ** 2 + (C.P['mao' + s].distanceTo(m0(s)) / .003) ** 2;
    if (s === 'D') for (const u of [.1, .35, .6]) { const pt = cot.clone().lerp(m0(s).clone().sub(C.P.peito), u); let mn = 9; for (const z of [-.11, -.17, -.23, -.28]) mn = Math.min(mn, V(0, -.005, z).applyQuaternion(q).add(g0).distanceTo(pt)); k += (Math.max(0, .070 - mn) / .012) ** 2; }
    W.push(`${s}: dobra ${fl.toFixed(0)} desvio ${dv.toFixed(0)} torce ${to.toFixed(0)} alcance ${(L * 100).toFixed(0)}% cotovelo ${cot.toArray().map(v => (v * 100).toFixed(0))}`);
  }
  let mn = 9; for (const [y, z] of [[.05, -.29], [-.055, -.29], [.02, -.2], [.05, -.05], [-.02, .05], [-.15, .09], [.02, .2]]) mn = Math.min(mn, torso(V(0, y, z).applyQuaternion(q).add(g0))); k += (Math.max(0, .024 - mn) / .008) ** 2;
  const es = [.022, .022, .022, 7, 7, 6]; for (let i = 0; i < 6; i++) k += .55 * ((h[i] - quer[i]) / es[i]) ** 2;
  if (info) info.push(W.join(' | ') + ` | arma-corpo ${(mn * 100).toFixed(1)}`); return k;
}
const m0 = s => p.mao[s].p;
let G0 = [6, 0, 20, 40, .245], H = Object.fromEntries(nomes.map(n => [n, [...QUER[n], 0, 0]]));
const limG = v => [Math.min(28, Math.max(-6, v[0])), Math.min(10, Math.max(-14, v[1])), Math.min(48, Math.max(5, v[2])), Math.min(62, Math.max(22, v[3])), Math.min(.30, Math.max(.205, v[4]))], somaG = v => ((v[0] - 8) / 14) ** 2 + (v[1] / 8) ** 2 + ((v[2] - 24) / 16) ** 2 + ((v[3] - 40) / 14) ** 2;
const tot = (g, HH) => { const pg = pegada(g); let k = somaG(g); for (const n of nomes) k += custo(pg, HH[n], QUER[n]); return k; };
let melhor = tot(G0, H), t0 = Date.now(), pas = 1; const S = [.02, .02, .02, 5, 5, 4, 12, 12], SG = [6, 5, 8, 8, .02];
while (Date.now() - t0 < 14000) {
  for (const n of nomes) { const pg = pegada(G0); let c = custo(pg, H[n], QUER[n]); for (let i = 0; i < 60; i++) { const h = H[n].map((v, j) => v + (rnd() < .5 ? gau() * S[j] * pas : 0)), k = custo(pg, h, QUER[n]); if (k < c) { c = k; H[n] = h; } } }
  melhor = tot(G0, H); for (let i = 0; i < 40; i++) { const g = limG(G0.map((v, j) => v + (rnd() < .6 ? gau() * SG[j] * pas : 0))), k = tot(g, H); if (k < melhor) { melhor = k; G0 = g; } } pas = Math.max(.04, pas * .985);
}
console.log('custo', melhor.toFixed(2), 'pegada', G0.map(v => +v.toFixed(3)).join(', ')); const pg = pegada(G0); const f3 = v => v.toArray().map(x => +x.toFixed(3)); console.log(JSON.stringify({ D: { c: f3(pg.D.c), palma: f3(pg.D.palma), dedos: f3(pg.D.dedos) }, E: { c: f3(pg.E.c), palma: f3(pg.E.palma), dedos: f3(pg.E.dedos) } }));
for (const n of nomes) { const i = [], k = custo(pg, H[n], QUER[n], i); console.log(n.padEnd(15), k.toFixed(2), JSON.stringify([...H[n].slice(0, 3).map(v => +v.toFixed(3)), ...H[n].slice(3, 6).map(v => +v.toFixed(1)), ...f3(p.mao.D.polo), ...f3(p.mao.E.polo)]), '\n   ', i[0]); }
