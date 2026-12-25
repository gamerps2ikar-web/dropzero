// Em que fase do ciclo cada parte dá tranco: aceleração por quadro do pé, do quadril e do quanto ele "desce" para a perna alcançar.
import * as THREE from 'three'; import { readFileSync } from 'fs'; globalThis.window = { THREE };
const { lerBoneco, montar } = await import('../site/js/boneco.js'), { Boneco } = await import('../site/js/movimento.js'), { MARCHAS } = await import('../site/js/marcha.js');
const dados = lerBoneco(readFileSync(new URL('../site/dados/boneco.json', import.meta.url))), dt = 1 / 240;
for (const m of process.argv.slice(2)) {
  const b = montar(dados, new THREE.MeshBasicMaterial()), B = new Boneco(b, null), cmd = { x: 0, z: 1, v: MARCHAS[m].v, agachado: /gach/.test(m) }; for (let i = 0; i < 960; i++) B.atualizar(dt, cmd);
  const linhas = [], h = {}; let maxD = 0, dq = [], esticada = [0, 0];
  const mede = (n, v) => { const o = h[n] || (h[n] = {}); let ac = 0; if (o.v !== undefined) { const d = (v - o.v) / dt; if (o.d !== undefined) ac = (d - o.d); o.d = d; } o.v = v; return ac; };
  for (let i = 0; i < 480; i++) {
    B.atualizar(dt, cmd); const p = B.p, C = B.corpo; maxD = Math.max(maxD, B.desce); const hip = C.P.coxaE, r = hip.distanceTo(p.pe.E.p) / C.pernaMax; if (r > esticada[0]) esticada = [r, B.fase];
    linhas.push([B.fase, mede('pz', p.pe.E.p.z), mede('py', p.pe.E.p.y), mede('ang', B.pe.E.ang), mede('qy', p.quadP.y), mede('desce', B.desce), mede('lx', p.pe.E.p.x)]);
  }
  const pico = (k, n, u) => { const s = linhas.slice(3).sort((a, b) => Math.abs(b[k]) - Math.abs(a[k])); const f = []; for (const l of s) { if (f.length > 3) break; if (!f.some(x => Math.abs(x[0] - l[0]) < .02)) f.push(l); } return `${n}: ` + f.map(l => `${l[k].toFixed(2)}@${l[0].toFixed(3)}`).join(' '); };
  console.log(m, `desce máx ${(maxD * 100).toFixed(1)} cm · perna até ${(esticada[0] * 100).toFixed(1)}% em f${esticada[1].toFixed(2)}\n  `, pico(1, 'pé z m/s'), '|', pico(2, 'pé y m/s'), '|', pico(3, 'âng °/s'), '|', pico(4, 'quadril y m/s'), '|', pico(5, 'desce'));
}
