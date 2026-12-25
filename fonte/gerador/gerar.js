// Transforma as peças em triângulos, calcula sombra de contato e pesos, e grava site/dados/boneco.json
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync, mkdirSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier } from 'meshoptimizer/meshopt_simplifier.module.js';
import { malha, clamp, mix } from './sdf.js';
import { ossos, quatro, espelhaPesos, indice } from './esqueleto.js';
import { pecas, cores } from './manequim.js';

const MUNDO = [[-.75, -.03, -.42], [.75, 1.95, .32]];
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
  grava(partes); console.log('pronto em', ((Date.now() - t0) / 1000).toFixed(1) + 's');
}

// ---------- simplifica, calcula luz (sombra de contato + quina clara) e pesos ----------
function trabalha(p, m, eu) {
  const { lims } = workerData, ext = Math.max(...[0, 1, 2].map(k => { let a = 9, b = -9; for (let i = k; i < m.pos.length; i += 3) { a = Math.min(a, m.pos[i]); b = Math.max(b, m.pos[i]); } return b - a; }));
  const [ind] = MeshoptSimplifier.simplifyWithAttributes(m.idx, m.pos, 3, m.nor, 3, [.010 / ext, .010 / ext, .010 / ext], null, 0, p.erro / ext, []);
  const novo = new Map(), pos = [], nor = [], idx = [];
  for (const v of ind) { if (!novo.has(v)) { novo.set(v, novo.size); for (let k = 0; k < 3; k++) { pos.push(m.pos[v * 3 + k]); nor.push(m.nor[v * 3 + k]); } } idx.push(novo.get(v)); }
  const nv = pos.length / 3, luz = new Float32Array(nv), px = [], pw = [];
  const HS = [.006, .015, .032, .060, .100], WS = [1, .9, .75, .55, .4], W = WS.reduce((a, b) => a + b);
  const perto = pecas.map((q, j) => j).filter(j => [0, 1, 2].every(k => lims[j][0][k] - .12 < lims[eu][1][k] && lims[j][1][k] + .12 > lims[eu][0][k]) || pecas[j].espelha);
  const cena = (x, y, z) => { let d = y; for (const j of perto) { const L = lims[j], q = pecas[j]; for (const s of q.espelha ? [1, -1] : [1]) { const X = x * s; if (X < L[0][0] - .02 || X > L[1][0] + .02 || y < L[0][1] - .02 || y > L[1][1] + .02 || z < L[0][2] - .02 || z > L[1][2] + .02) { const a = Math.max(L[0][0] - X, X - L[1][0], 0), b = Math.max(L[0][1] - y, y - L[1][1], 0), c = Math.max(L[0][2] - z, z - L[1][2], 0); d = Math.min(d, Math.hypot(a, b, c) + .005); continue; } d = Math.min(d, q.f(X, y, z)); } } return d; };
  for (let i = 0; i < nv; i++) {
    const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], [a, b, c] = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]];
    let oc = 0; for (let k = 0; k < 5; k++) { const h = HS[k], d = cena(x + a * h, y + b * h, z + c * h); oc += WS[k] * clamp((h - d) / h, 0, 1.15); }
    const sombra = 1 - clamp(oc / W * 1.15) * .74 * (p.ao ?? 1);
    const e = .0042, conv = clamp((p.f(x - a * e, y - b * e, z - c * e) + e) / e - .10, 0, .7);
    luz[i] = clamp(sombra * (1 + conv * p.borda * .55), 0, 1.45);
    const q = quatro(p.peso([x, y, z])); for (let k = 0; k < 4; k++) { px.push(q[k]?.[0] ?? 0); pw.push(q[k]?.[1] ?? 0); }
  }
  let viradas = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => idx[i + k] * 3), u = [0, 1, 2].map(k => pos[b + k] - pos[a + k]), w = [0, 1, 2].map(k => pos[c + k] - pos[a + k]); if ((u[1] * w[2] - u[2] * w[1]) * nor[a] + (u[2] * w[0] - u[0] * w[2]) * nor[a + 1] + (u[0] * w[1] - u[1] * w[0]) * nor[a + 2] < 0) viradas++; }
  if (viradas > idx.length / 30) console.log(p.nome, 'faces viradas:', viradas, 'de', idx.length / 3);
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx), luz, px: new Uint8Array(px), pw: new Float32Array(pw), furos: m.furos };
}

function grava(partes) {
  const nomes = Object.keys(cores), par = ossos.map(o => o.nome.endsWith('E') ? indice[o.nome.slice(0, -1) + 'D'] ?? indice[o.nome] : indice[o.nome]);
  let nv = 0, ni = 0; const lista = [];
  partes.forEach((r, i) => { if (!r) return; const p = pecas[i]; lista.push([p, r, 1]); if (p.espelha) lista.push([p, r, -1]); });
  lista.sort((a, b) => cores[a[0].cor].mat.localeCompare(cores[b[0].cor].mat));
  for (const [, r] of lista) { nv += r.pos.length / 3; ni += r.idx.length; }
  const P = new Uint16Array(nv * 3), N = new Int8Array(nv * 3), SI = new Uint8Array(nv * 4), SW = new Uint8Array(nv * 4), C = new Uint8Array(nv), Z = new Uint8Array(nv), I = new Uint32Array(ni);
  const lo = [-.8, -.05, -.5], T = 2, grupos = [], infos = []; let v = 0, q = 0;
  for (const [p, r, s] of lista) {
    const mat = cores[p.cor].mat, c = nomes.indexOf(p.cor); if (c < 0) throw new Error('cor ' + p.cor);
    if (grupos.at(-1)?.mat !== mat) grupos.push({ mat, ini: q, n: 0 });
    infos.push({ nome: p.nome + (p.espelha ? (s > 0 ? 'E' : 'D') : ''), v0: v, nv: r.pos.length / 3, i0: q, ni: r.idx.length });
    const base = v;
    for (let i = 0; i < r.pos.length / 3; i++, v++) {
      for (let k = 0; k < 3; k++) { const a = r.pos[i * 3 + k] * (k ? 1 : s), b = r.nor[i * 3 + k] * (k ? 1 : s); P[v * 3 + k] = Math.round((a - lo[k]) / T * 65535); N[v * 3 + k] = Math.round(b * 127); }
      let resto = 255; for (let k = 3; k >= 0; k--) { const w = k ? Math.round(r.pw[i * 4 + k] * 255) : resto; resto -= w; SW[v * 4 + k] = w; const o = r.px[i * 4 + k]; SI[v * 4 + k] = s > 0 ? o : par[o]; }
      C[v] = c; Z[v] = Math.round(clamp(r.luz[i] / 1.5) * 255);
    }
    for (let i = 0; i < r.idx.length; i += 3) { const [a, b, d] = [r.idx[i], r.idx[i + 1], r.idx[i + 2]]; I[q++] = base + a; I[q++] = base + (s > 0 ? b : d); I[q++] = base + (s > 0 ? d : b); }
    grupos.at(-1).n = q - grupos.at(-1).ini;
  }
  const cab = { nv, ni, lo, T, ossos: ossos.map(o => [o.nome, o.pai, o.p.map(x => +x.toFixed(5))]), cores: nomes.map(n => [n, cores[n].hex]), grupos, pecas: infos };
  const b = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
  Object.assign(cab, { idx: b(nv < 65536 ? new Uint16Array(I) : I), pos: b(P), nor: b(N), osso: b(SI), peso: b(SW), cor: b(C), luz: b(Z) });
  mkdirSync(new URL('../site/dados/', import.meta.url), { recursive: true });
  const tudo = JSON.stringify(cab); writeFileSync(new URL('../site/dados/boneco.json', import.meta.url), tudo);
  console.log(`${lista.length} peças, ${nv} vértices, ${ni / 3} triângulos, ${(tudo.length / 1024).toFixed(0)} KB`);
}
