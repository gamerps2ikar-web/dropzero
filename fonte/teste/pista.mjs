// Boneco na pista: sobe, desce, pula, bate, passa por baixo. Mede onde chegou, tranco, pé ou corpo dentro dos blocos, pé boiando.
import * as THREE from 'three'; import { readFileSync } from 'fs'; globalThis.window = { THREE };
const { lerBoneco, montar } = await import('../site/js/boneco.js'), { Boneco } = await import('../site/js/movimento.js'), { Mundo, PISTA } = await import('../site/js/pista.js'), { V } = await import('../site/js/corpo.js');
const dados = lerBoneco(readFileSync(new URL('../site/dados/boneco.json', import.meta.url))), dt = 1 / 60, M = new Mundo(), so = process.env.SO && new RegExp(process.env.SO);
// quanto um ponto está para dentro de um bloco
const dentro = p => { let m = 0; for (const s of PISTA) { const h = M.topo(s, Math.min(s.x1, Math.max(s.x0, p.x)), Math.min(s.z1, Math.max(s.z0, p.z)), true); const f = Math.min(p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z, h - p.y, p.y - s.y0 + (s.y0 ? 0 : 9)); if (f > m) m = f; } return Math.max(m, -p.y); };
const casos = { // [x, z, para onde, velocidade, segundos, opções]
  'plano correndo': [20, 0, 0, 5, 2], 'escada andando': [4.4, 2.5, 0, 1.5, 6.5], 'escada correndo': [4.4, 1, 0, 5, 3.2], 'escada descendo andando': [4.4, 9.5, 180, 1.5, 6], 'escada descendo correndo': [4.4, 10.5, 180, 5, 3], 'escada parado no meio': [4.4, 2.5, 0, 1.5, 6, { para: 3 }],
  'rampa subindo andando': [4.4, 18, 180, 1.5, 6.5], 'rampa subindo correndo': [4.4, 19, 180, 5, 3], 'rampa descendo correndo': [4.4, 9.5, 0, 5, 2.5], 'rampa agachado': [4.4, 18, 180, 1.2, 6, { ag: 1 }], 'rampa de lado': [4.4, 14, 90, 1.5, 3, { olha: 0 }],
  'ponte por baixo': [7, 9.6, -90, 1.5, 4], 'mureta correndo': [0, 1.5, 0, 5, 2.2, { pula: [.42] }], 'mureta 50': [0, 6, 0, 5, 1.6, { pula: [.19] }], 'mureta sem pular': [0, 3, 0, 5, 2],
  'túnel em pé (bate)': [0, 10, 0, 1.5, 3], 'túnel agachado': [0, 10, 0, 1.2, 5.5, { ag: 1 }], 'túnel levanta dentro': [0, 10, 0, 1.2, 6, { ag: 1, solta: 3 }], 'barra agachado': [0, 16.5, 0, 1.2, 3, { ag: 1 }],
  'blocos parado e pula': [-4, 4, 0, 1.5, 6, { pula: [.6, 2.1, 3.6] }], 'blocos correndo': [-4, 2.4, 0, 5, 5, { pula: [.32, 1.3, 2.3] }], 'cai do bloco': [-4, 5.4, 90, 1.5, 2.5, { alto: 1 }], 'cai alto correndo': [-4, 8.8, 0, 5, 1.8, { alto: 1 }],
  'rampa e salta': [-4, 10.5, 0, 5, 2.4, { pula: [.85] }], 'pilares': [-7.4, 5.05, 0, 2.8, 3.4, { alto: 1, pula: [.05, .9, 1.75, 2.6] }], 'pula embaixo da ponte': [4.4, 9.6, 0, 0, 1.2, { pula: [.2] }], 'canto do bloco': [-5.2, 3, 20, 5, 2], 'cai da ponte': [4.4, 9.6, 90, 5, 1.8, { alto: 1 }],
};
let ruim = 0;
for (const [nome, [x, z, rumo, v, seg, o = {}]] of Object.entries(casos)) {
  if (so && !so.test(nome)) continue; const b = montar(dados, new THREE.MeshBasicMaterial()), B = new Boneco(b, new THREE.Group(), new THREE.Group(), M), a = rumo * Math.PI / 180, olha = o.olha !== undefined ? o.olha * Math.PI / 180 : a;
  B.colocar(x, z, olha); if (!o.alto) { B.solo = B.pos.y = rumo === 180 && nome.startsWith('escada') || nome.startsWith('rampa') ? B.solo : 0; for (const s of 'ED') B.pe[s].g = B.solo; }
  const cmd = { x: 0, z: 0, v: 0, agachado: !!o.ag, olha }, ant = {}, vel = {}; let t = 0, furo = 0, furoQ = '', tranco = 0, trancoQ = '', corpo = 0, corpoQ = '', boia = 0, boiaQ = '', ymax = 0, nan = 0, reg = 0; const pula = [...(o.pula || [])]; for (let i = 0; i < 40; i++) B.atualizar(dt, cmd);
  for (; t < seg; t += dt) {
    const anda = !(o.para && t > o.para); cmd.x = anda ? Math.sin(a) : 0; cmd.z = anda ? Math.cos(a) : 0; cmd.v = anda ? v : 0; if (o.solta && t > o.solta) cmd.agachado = false; if (pula.length && t >= pula[0]) { pula.shift(); B.pular(); }
    B.atualizar(dt, cmd); ymax = Math.max(ymax, B.pos.y); B.raiz.updateMatrixWorld(true); const P = B.corpo.P, W = B.corpo.W; if (!isFinite(P.cabeca.y + P.peE.y + P.peD.x)) { nan++; break; }
    for (const s of 'ED') { let piso = 9; for (const [k, zz] of [['calcanhar', -.045], ['meio', .05], ['ponta', .12]]) { const p = V(0, -.075, zz).applyQuaternion(W['pe' + s]).add(P['pe' + s]).applyMatrix4(B.raiz.matrixWorld), f = dentro(p); if (f > furo) { furo = f; furoQ = `${k} ${s} ${t.toFixed(2)}`; } piso = Math.min(piso, p.y - M.chao(p.x, p.z, p.y + .1, 0, true)); }
      if (!B.voando && B.pe[s].chao && B.andando && B.saida >= 1 || (!B.andando && !B.pe[s].passo && !B.pulo)) if (piso > boia && piso < 1) { boia = piso; boiaQ = `${s} ${t.toFixed(2)}`; } }
    for (const n of ['cabeca', 'peito', 'quadril', 'canelaE', 'canelaD', 'maoE', 'maoD', 'anteE', 'anteD']) { const p = P[n].clone(); if (n === 'cabeca') p.y += .12; p.applyMatrix4(B.raiz.matrixWorld); const f = dentro(p); if (f > corpo) { corpo = f; corpoQ = `${n} ${t.toFixed(2)}`; } }
    for (const n of ['quadril', 'cabeca', 'canelaE', 'canelaD', 'peE', 'peD']) { const p = P[n].clone().applyMatrix4(B.raiz.matrixWorld); if (ant[n]) { const w = p.clone().sub(ant[n]).divideScalar(dt); if (vel[n]) { const d = w.distanceTo(vel[n]); if (d > tranco) { tranco = d; trancoQ = `${n} ${t.toFixed(2)}`; } } vel[n] = w; } ant[n] = p; }
  }
  if (nan) ruim++; console.log(nome.padEnd(24), nan ? 'NaN!' : `fim ${B.pos.x.toFixed(1)},${B.pos.y.toFixed(2)},${B.pos.z.toFixed(1)} ymax ${ymax.toFixed(2)} v=${B.rapidez.toFixed(1)} ag=${B.agacha.toFixed(1)}`.padEnd(48), `pé dentro ${(furo * 100).toFixed(1)} (${furoQ})`.padEnd(38), `boia ${(boia * 100).toFixed(1)} (${boiaQ})`.padEnd(20), `corpo dentro ${(corpo * 100).toFixed(1)} (${corpoQ})`.padEnd(34), `tranco ${tranco.toFixed(1)} m/s (${trancoQ})`);
}
