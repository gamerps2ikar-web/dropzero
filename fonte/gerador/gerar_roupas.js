// Igual ao gerar.js, para as peças das skins: cada uma vira um arquivo pequeno em skins/dados/p/. uso: node gerador/gerar_roupas.js [--so=raio,mare_bota] [--v]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync, mkdirSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier } from 'meshoptimizer/meshopt_simplifier.module.js';
import { malha, clamp, mix, suave, grad, unit } from './sdf.js';
import { ossos, quatro, espelhaPesos, indice } from './esqueleto.js';
import { pecas } from './roupas.js';

const MUNDO = [[-.75, -.03, -.42], [.75, 2.05, .32]];
function limites(f) { // acha a caixa da peça numa grade grossa
  const s = .02, lo = [9, 9, 9], hi = [-9, -9, -9];
  for (let z = MUNDO[0][2]; z <= MUNDO[1][2]; z += s) for (let y = MUNDO[0][1]; y <= MUNDO[1][1]; y += s) for (let x = MUNDO[0][0]; x <= MUNDO[1][0]; x += s)
    if (f(x, y, z) < s * .95) { const p = [x, y, z]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); } }
  return [lo.map(v => v - s * 1.1), hi.map(v => v + s * 1.1)];
}

if (!isMainThread) {
  await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true;
  const { limitesTodos } = workerData;
  parentPort.on('message', ({ i, fase }) => {
    const p = pecas[i];
    if (fase === 'lim') return parentPort.postMessage({ i, fase, r: limites(p.f) });
    const lim = limitesTodos[i] || p.lim; const t0 = Date.now();
    const m = malha(p.f, p.h, workerData.lims ? workerData.lims[i] : lim);
    parentPort.postMessage({ i, fase, r: trabalha(p, m, i), ms: Date.now() - t0 });
  });
} else {
  const args = process.argv.slice(2), so = args.find(a => a.startsWith('--so='))?.slice(5).split(',');
  const t0 = Date.now(), n = Math.min(4, cpus().length), eu = fileURLToPath(import.meta.url);
  const rodar = (fase, dados) => new Promise((ok, ruim) => {
    const fila = pecas.map((_, i) => i).filter(i => fase === 'lim' || !so || so.some(s => pecas[i].nome.startsWith(s))), out = []; let faltam = fila.length;
    if (fase !== 'lim') fila.sort((a, b) => custo(b, dados) - custo(a, dados));
    for (let w = 0; w < n; w++) {
      const k = new Worker(eu, { workerData: { lims: dados, limitesTodos: dados || [] } });
      const prox = () => { const i = fila.shift(); i === undefined ? k.terminate() : k.postMessage({ i, fase }); };
      k.on('message', ({ i, r, ms }) => { out[i] = r; if (args.includes('--v') && ms) console.log(pecas[i].nome.padEnd(20), String(r.pos.length / 3).padStart(6), 'vért', String(r.idx.length / 3).padStart(6), 'tri', ms + 'ms', r.furos ? 'FUROS ' + r.furos : ''); prox(); if (!--faltam) ok(out); });
      k.on('error', ruim); prox();
    }
  });
  const custo = (i, L) => L[i][0].reduce((q, _, k) => q * (L[i][1][k] - L[i][0][k]), 1) / pecas[i].h ** 3;
  const lims = await rodar('lim'), partes = await rodar('malha', lims);
  let tri = {}, bytes = 0; mkdirSync(new URL('../skins/dados/p/', import.meta.url), { recursive: true }); partes.forEach((r, i) => { if (!r) return; const p = pecas[i]; bytes += grava(p, r); tri[p.g] = (tri[p.g] || 0) + r.idx.length / 3 * (p.espelha ? 2 : 1); });
  writeFileSync(new URL('../skins/dados/ossos.json', import.meta.url), JSON.stringify(ossos.map(o => [o.nome, o.pai, o.p.map(x => +x.toFixed(5))])));
  console.log(tri, (bytes / 1024 | 0) + ' KB'); console.log('pronto em', ((Date.now() - t0) / 1000).toFixed(1) + 's');
}

// ---------- simplifica, calcula luz (sombra de contato + quina clara) e pesos ----------
function trabalha(p, m, eu) {
  const { lims } = workerData, ext = Math.max(...[0, 1, 2].map(k => { let a = 9, b = -9; for (let i = k; i < m.pos.length; i += 3) { a = Math.min(a, m.pos[i]); b = Math.max(b, m.pos[i]); } return b - a; }));
  const [ind] = MeshoptSimplifier.simplifyWithAttributes(m.idx, m.pos, 3, m.nor, 3, [.010 / ext, .010 / ext, .010 / ext], null, 0, p.erro / ext, []);
  const novo = new Map(), pos = [], nor = [], idx = [];
  for (const v of ind) { if (!novo.has(v)) { novo.set(v, novo.size); for (let k = 0; k < 3; k++) { pos.push(m.pos[v * 3 + k]); nor.push(m.nor[v * 3 + k]); } } idx.push(novo.get(v)); }
  const nv = pos.length / 3, luz = new Float32Array(nv), px = [], pw = [];
  const HS = [.006, .015, .032, .060, .100], WS = [1, .9, .75, .55, .4], W = WS.reduce((a, b) => a + b);
  const perto = pecas.map((q, j) => j).filter(j => (pecas[j].g === p.g || pecas[j].g === 'pele') && pecas[j].ao !== 0).filter(j => j === eu || [0, 1, 2].every(k => lims[j][0][k] - .12 < lims[eu][1][k] && lims[j][1][k] + .12 > lims[eu][0][k]) || pecas[j].espelha);
  const cena = (x, y, z) => { let d = y; for (const j of perto) { const L = lims[j], q = pecas[j]; for (const s of q.espelha ? [1, -1] : [1]) { const X = x * s; if (X < L[0][0] - .02 || X > L[1][0] + .02 || y < L[0][1] - .02 || y > L[1][1] + .02 || z < L[0][2] - .02 || z > L[1][2] + .02) { const a = Math.max(L[0][0] - X, X - L[1][0], 0), b = Math.max(L[0][1] - y, y - L[1][1], 0), c = Math.max(L[0][2] - z, z - L[1][2], 0); d = Math.min(d, Math.hypot(a, b, c) + .005); continue; } d = Math.min(d, q.f(X, y, z)); } } return d; };
  for (let i = 0; i < nv; i++) {
    const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], [a, b, c] = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]];
    let oc = 0; for (let k = 0; k < 5; k++) { const h = HS[k], d = cena(x + a * h, y + b * h, z + c * h); oc += WS[k] * clamp((h - d) / h, 0, 1.15); }
    const sombra = 1 - clamp(oc / W * 1.15) * .74 * (p.ao ?? 1);
    const e = .0042, conv = clamp((p.f(x - a * e, y - b * e, z - c * e) + e) / e - .10, 0, .7);
    if (p.crua) { const k = .88 * suave(-.02, .05, z) * suave(1.545, 1.585, y), G = unit(grad(p.crua, x, y, z, .004)), n = unit([0, 1, 2].map(j => mix(nor[i * 3 + j], G[j], k))); for (let j = 0; j < 3; j++) nor[i * 3 + j] = n[j]; } // rosto: luz lisa
    luz[i] = clamp(sombra * (1 + conv * p.borda * .55) * (p.crua ? 1.08 : 1), 0, 1.45);
    const q = quatro(p.peso([x, y, z])); for (let k = 0; k < 4; k++) { px.push(q[k]?.[0] ?? 0); pw.push(q[k]?.[1] ?? 0); }
  }
  let viradas = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => idx[i + k] * 3), u = [0, 1, 2].map(k => pos[b + k] - pos[a + k]), w = [0, 1, 2].map(k => pos[c + k] - pos[a + k]); if ((u[1] * w[2] - u[2] * w[1]) * nor[a] + (u[2] * w[0] - u[0] * w[2]) * nor[a + 1] + (u[0] * w[1] - u[1] * w[0]) * nor[a + 2] < 0) viradas++; }
  if (viradas > idx.length / 30) console.log(p.nome, 'faces viradas:', viradas, 'de', idx.length / 3);
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx), luz, px: new Uint8Array(px), pw: new Float32Array(pw), furos: m.furos };
}

function grava(p, r) { // posição em 16 bits, normal e pesos em 8; quem tem dois lados é guardado uma vez só e espelhado no celular
  const nv = r.pos.length / 3, lo = [-.8, -.05, -.5], T = 2.2, P = new Uint16Array(nv * 3), N = new Int8Array(nv * 3), W = new Uint8Array(nv * 4), Z = new Uint8Array(nv), b = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
  for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = Math.round((r.pos[i * 3 + k] - lo[k]) / T * 65535); N[i * 3 + k] = Math.round(r.nor[i * 3 + k] * 127); } let resto = 255; for (let k = 3; k >= 0; k--) { const w = k ? Math.round(r.pw[i * 4 + k] * 255) : resto; resto -= w; W[i * 4 + k] = w; } Z[i] = Math.round(clamp(r.luz[i] / 1.5) * 255); }
  const t = JSON.stringify({ c: p.c, par: p.espelha ? 1 : 0, nv, lo, T, idx: b(new Uint16Array(r.idx)), pos: b(P), nor: b(N), osso: b(r.px), peso: b(W), luz: b(Z) }); writeFileSync(new URL(`../skins/dados/p/${p.nome}.json`, import.meta.url), t); return t.length;
}
