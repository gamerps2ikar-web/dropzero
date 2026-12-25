// versão leve do boneco: os mesmos vértices, com menos triângulos. Uma para ele longe, outra para a sombra
import fs from 'fs'; import { MeshoptSimplifier as S } from 'meshoptimizer/meshopt_simplifier.module.js'; await S.ready;
const c = JSON.parse(fs.readFileSync(new URL('../site/dados/boneco.json', import.meta.url))), b = s => { const x = Buffer.from(s, 'base64'); return x.buffer.slice(x.byteOffset, x.byteOffset + x.length); };
const idx = new Uint32Array(c.nv < 65536 ? new Uint16Array(b(c.idx)) : new Uint32Array(b(c.idx))), P = new Uint16Array(b(c.pos)), pos = new Float32Array(c.nv * 3); for (let i = 0; i < c.nv * 3; i++) pos[i] = P[i] / 65535 * c.T + c.lo[i % 3];
// para a sombra só a forma importa: junta os vértices que estão no mesmo lugar
const m = new Map(), igual = new Uint32Array(c.nv); for (let i = 0; i < c.nv; i++) { const k = P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2]; if (!m.has(k)) m.set(k, i); igual[i] = m.get(k); }
const [longe, e1] = S.simplify(idx, pos, 3, 14000 * 3, .02), [sombra, e2] = S.simplify(idx.map(i => igual[i]), pos, 3, 5000 * 3, .03);
console.log('longe', longe.length / 3, e1.toFixed(4), 'sombra', sombra.length / 3, e2.toFixed(4)); const f = a => Buffer.from(new Uint16Array(a).buffer).toString('base64');
fs.writeFileSync(new URL('../mapa/dados/leve.json', import.meta.url), JSON.stringify({ longe: f(longe), sombra: f(sombra) }));
