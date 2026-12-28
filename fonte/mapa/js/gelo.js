// Parede de gelo: abre na frente de quem usa (já segura tiro no mesmo instante; só o desenho abre do meio para os lados), segura tiro e gente, racha com o dano e quebra.
// Cada um manda a lista das suas paredes e o total de dano que já deu em cada uma. Todos somam do mesmo jeito, então ela quebra igual para todo mundo.
import { comPano } from './tecido.js';
import { nevoa } from './cura.js';
import { girada } from './pista.js';
const T = window.THREE, { sin, cos, min, max, abs, PI, random } = Math;
// ---- o que mexer ----
export const GELO = { vida: 760, dura: 30, espera: .12, abre: .17, // vida; segundos até derreter; tempo entre uma e outra; segundos que ela leva para abrir
  alcance: [[.60, .95], [.25, 1.5], [.08, 2.2], [0, 3.2], [-.14, 7]], limite: -.26 }; // [inclinação da câmera, metros na frente]: olhando para baixo sobe colada, levantando a mira vai para longe; acima do limite fica vermelha e não sai
const metros = i => { const l = GELO.alcance; if (i >= l[0][0]) return l[0][1]; for (let k = 1; k < l.length; k++) if (i >= l[k][0]) { const [a, m] = l[k - 1], [b, n] = l[k]; return m + (n - m) * (a - i) / (a - b); } return l[l.length - 1][1]; };
const LARGO = 1.3, ALTO = 2.08, CURVA = .20, MAX = 5, /* quantas cada um pode ter em pé: na sexta a primeira some */ n2 = v => Math.round(v * 100) / 100, num = v => typeof v === 'number' && isFinite(v);

const forma = () => { // cinco blocos de gelo em pé, cada um de um tamanho, com as quinas cortadas
  const pos = [], cor = [], c = new T.Color(), v = new T.Vector3(), Y = new T.Vector3(0, 1, 0); [[-1.12, 1.80, .10], [-.57, 2.04, -.05], [0, 2.16, .03], [.56, 1.96, .06], [1.12, 1.74, -.09]].forEach(([x, h, g], i) => {
    const b = new T.CylinderGeometry(.27, .40, h, 6, 2).toNonIndexed(), p = b.attributes.position; for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); const alto = v.y / h + .5; v.z *= .62; v.x *= 1.06; if (alto > .95) v.y += v.x * .42 * (i % 2 ? 1 : -1); v.applyAxisAngle(Y, g); pos.push(v.x + x, v.y + h / 2 - .06, v.z - CURVA * (x / LARGO) ** 2); if (k % 3 === 0) c.set(['#a9e2fb', '#d9f5ff', '#8fd3f5', '#c4edfd'][(k / 3 * 7 + i * 3) % 4]).lerp(new T.Color('#ffffff'), alto * .35); cor.push(c.r, c.g, c.b); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.computeVertexNormals(); return g; };

export function criarGelo({ cena, jogador: B, amigos }) {
  const { mundo } = cena, geo = forma(), eu = { lista: new Map(), forma: geo }, { lista } = eu, livres = [], dei = new Map(), quebradas = new Set(), o = new T.Vector3(), d = new T.Vector3(); let conta = 0, espera = 0;
  const CACOS = 48, cacos = Array.from({ length: CACOS }, () => ({ p: new T.Vector3(), v: new T.Vector3(), g: 0, t: 0, s: 1 })), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), E = new T.Euler(), pedras = new T.InstancedMesh(new T.OctahedronGeometry(.13), new T.MeshLambertMaterial({ emissive: '#8fd0ea', emissiveIntensity: .16 }), CACOS), COR = new T.Color('#c9f0ff'); let ci = 0; for (let i = 0; i < CACOS; i++) pedras.setColorAt(i, COR); pedras.frustumCulled = false; pedras.visible = false; cena.s.add(pedras);
  const meu = 't' + amigos.t, solta = w => { for (const s of w.solidos) mundo.tira(s); w.m.visible = false; livres.push(w.m); lista.delete(w.id); };
  const nova = () => new T.Mesh(geo, comPano(new T.MeshLambertMaterial({ vertexColors: true, emissive: '#4fb4e6', emissiveIntensity: .22, transparent: true, opacity: .93 }), .22)); eu.guarda = () => { const m = nova(), sk = eu.skin(null); if (sk) m.geometry = sk.geo(); m.visible = false; cena.s.add(m); livres.push(m); }; // já deixa uma parede pronta
  eu.skin = () => null; // lobby.js diz qual é a skin de cada um: { geo, cor }, ou nada para o gelo comum
  // o estalo: névoa gelada que corre para os lados, lascas e a geada que fica no chão
  const FRIO = document.createElement('canvas'); FRIO.width = FRIO.height = 128; { const g = FRIO.getContext('2d'), r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.55, 'rgba(214,241,255,.55)'); r.addColorStop(1, 'rgba(190,232,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI + (i % 3) * .1, l = 34 + (i * 37 % 24); g.beginPath(); g.moveTo(64 + cos(a) * 12, 64 + sin(a) * 12); g.lineTo(64 + cos(a) * l, 64 + sin(a) * l); for (const q of [.55, .8]) for (const s of [-1, 1]) { const x = 64 + cos(a) * l * q, z = 64 + sin(a) * l * q; g.moveTo(x, z); g.lineTo(x + cos(a + s * .7) * 7, z + sin(a + s * .7) * 7); } g.stroke(); } }
  const geadaT = new T.CanvasTexture(FRIO);
  const geadas = Array.from({ length: 6 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: geadaT, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.visible = false; m.userData.t = 0; cena.s.add(m); return m; }); let gi = 0;
  const estala = w => { const c = cos(w.vira), s = sin(w.vira), cor = w.sk?.cor || '#d9f3ff'; for (let i = 0; i < 12; i++) { const u = (i + .5) / 6 - 1, f = i % 2 ? 1 : -1; nevoa.solta(w.x + c * u * .35 + s * f * .10, w.y + .10 + random() * .5 + (i % 3) * .55, w.z - s * u * .35 + c * f * .10, c * u * 7 + s * f * 1.1, .15 + random() * .5, -s * u * 7 + c * f * 1.1, .55, 1.25 + random() * .6, .36 + random() * .24, i % 3 ? '#ffffff' : cor); }
    for (let i = 0; i < 7; i++) lasca(w, (random() * 2 - 1) * LARGO, .3 + random() * 1.7, .55, 2.6); const g = geadas[gi = (gi + 1) % geadas.length]; g.position.set(w.x, w.y + .015, w.z); g.rotation.y = w.vira + random(); g.userData.t = 1.5; g.visible = true; };
  const lasca = (w, a, y, tam, forca) => { const c = cacos[ci = (ci + 1) % CACOS]; c.p.set(w.x + cos(w.vira) * a, w.y + y, w.z - sin(w.vira) * a); c.v.set((random() - .5) * forca, .6 + random() * forca * .8, (random() - .5) * forca); c.g = random() * 6; c.s = tam * (.6 + random() * .8); c.t = .5; pedras.setColorAt(ci, COR.set(w.sk?.cor || '#e2f7ff')); pedras.instanceColor.needsUpdate = true; pedras.visible = true; };
  const poe = (dono, n, x, y, z, vira, sk) => {
    const id = dono + ':' + n, m = livres.pop() || nova(); if (!m.parent) cena.s.add(m); m.visible = true; m.position.set(x, y, z); m.rotation.y = vira; m.scale.set(.10, 1, .30); m.geometry = sk ? sk.geo() : geo; m.material.emissive.set(sk ? '#ffffff' : '#4fb4e6'); m.material.opacity = sk ? 1 : .93; m.material.emissiveIntensity = sk ? .3 : .72; // aparece na hora, já na altura certa, e estala abrindo do meio para os lados
   
    const morro = mundo.morro(x, z), sob = morro > y && morro - y < 1 ? morro - y : 0, alt = (ALTO + sob) / ALTO; m.scale.y = alt; // na ladeira ela é mais alta, para o topo ficar na mesma altura
    const w = { id, dono, alt, minha: dono === meu, n, x, y, z, vira, m, idade: 0, levou: 0, pisca: 1, sk, ve: 1, solidos: [] }; { const f = -CURVA * .35, s = girada(x + sin(vira) * f, z + cos(vira) * f, vira, LARGO + .20, .25, y - .4, y + ALTO + sob, { gelo: w }); w.solidos.push(s); mundo.poe(s); } // uma peça só e lisa: quem passa encostado escorrega, sem tropeçar
    lista.set(id, w); estala(w); eu.aoSubir?.(x, z); return w; };
  const quebra = w => { quebradas.add(w.id); if (quebradas.size > 80) quebradas.delete(quebradas.values().next().value); solta(w); for (let i = 0; i < 16; i++) { const c = cacos[ci = (ci + 1) % CACOS], a = (random() * 2 - 1) * LARGO; c.p.set(w.x + cos(w.vira) * a, w.y + random() * 1.8, w.z - sin(w.vira) * a); c.v.set((random() - .5) * 4, 1 + random() * 3, (random() - .5) * 4); c.g = random() * 6; c.s = .6 + random() * 1.3; c.t = .8; pedras.setColorAt(ci, COR.set(w.sk?.cor || '#c9f0ff')); } pedras.instanceColor.needsUpdate = true; pedras.visible = true; eu.aoQuebrar?.(w.x, w.z); };

  // onde ela vai subir: na frente dele, virada para onde a câmera olha
  const onde = () => { const g = cena.giroY + PI, fx = sin(g), fz = cos(g); o.set(B.pos.x, B.pos.y + .9, B.pos.z); d.set(fx, 0, fz); const quer = metros(cena.giroX), l = max(.62, min(quer, mundo.raio(o, d, quer + .5, .05) - .22)); /* encostado em alguma coisa ela sobe colada nele, nunca deixa de subir */
    const x = B.pos.x + fx * l, z = B.pos.z + fz * l, c = mundo.chao(x, z, B.pos.y + .6), h = mundo.morro(x, z); let y = c; if (h && abs(c - h) < .06) for (const u of [-1.35, 1.35]) y = min(y, max(h - .95, mundo.chao(x + cos(g) * u, z - sin(g) * u, h + 1.2))); return { x, y, z, g, sob: c - y }; }; // na ladeira ela nasce mais embaixo, para não sobrar vão numa ponta
  const longe = () => cena.giroX < GELO.limite; B.naoDa = () => { if (!longe()) return false; eu.aoNegar?.(); return true; };
  eu.usar = () => { if (espera > 0) return false; espera = GELO.espera; const { x, y, z, g } = onde(), minhas = [...lista.values()].filter(w => w.minha); while (minhas.length >= MAX) solta(minhas.shift()); poe(meu, ++conta, n2(x), n2(y), n2(z), n2(g % (2 * PI)), eu.skin(null)); return true; };
  eu.leva = (w, x) => { if (!lista.has(w.id) || !(x > 0)) return; dei.set(w.id, (dei.get(w.id) || 0) + Math.round(x)); w.pisca = 1; eu.aoBater?.(w.x, w.z); };
  // o que vai para os outros: g = minhas paredes, h = dano que dei em cada uma
  eu.manda = () => ({ g: [...lista.values()].filter(w => w.minha).map(w => [w.n, w.x, w.y, w.z, w.vira]), h: [...dei].slice(-10) });
  eu.zera = () => { for (const w of [...lista.values()]) solta(w); dei.clear(); espera = 0; };
  // com o gelo na mão aparece uma sombra dela no lugar onde vai subir (só para quem segura)
  const sombra = new T.Mesh(geo, new T.MeshBasicMaterial({ color: '#9fe0ff', transparent: true, opacity: .20, depthWrite: false })); sombra.visible = false; cena.s.add(sombra);
  // o gelo não segura a câmera: se ele ficar entre a câmera e a pessoa (ou colado na câmera), fica quase transparente
  const tapa = w => { const c = cena.cam.position, s = sin(w.vira), k = cos(w.vira), l = (p, y) => [(p.x - w.x) * k - (p.z - w.z) * s, (p.x - w.x) * s + (p.z - w.z) * k, y - w.y], [a, f, y] = l(c, c.y), [b, g, h] = l(B.pos, B.pos.y + 1.2); if (abs(a) < LARGO + .5 && abs(f) < .55 && y < ALTO + .4) return cena.perto < .5 && !cena.primeira; if (f * g >= 0) return false; const t = f / (f - g); return abs(a + (b - a) * t) < LARGO + .45 && y + (h - y) * t < ALTO + .3; };
  eu.passo = dt => {
    if (sombra.visible = B.naMao === 'gelo' && B.alvo === 'gelo' && !eu.semSombra) { const q = onde(); sombra.position.set(q.x, q.y, q.z); sombra.rotation.y = q.g; sombra.scale.y = 1 + q.sob / ALTO; const nao = longe(); if (nao !== eu.vermelha) { eu.vermelha = nao; sombra.material.color.set(nao ? '#ff2a1f' : '#9fe0ff'); sombra.material.opacity = nao ? .5 : .30; } }
    espera -= dt; const soma = new Map(dei);
    for (const a of amigos.lista) {
      const { g, h } = a.dados || {}; if (Array.isArray(h)) for (const e of h.slice(-10)) if (Array.isArray(e) && typeof e[0] === 'string' && num(e[1])) soma.set(e[0], (soma.get(e[0]) || 0) + max(0, e[1]));
      a.gelo = new Set(); const dele = num(a.dados?.t) ? 't' + a.dados.t : a.peer; if (Array.isArray(g)) for (const e of g.slice(0, MAX)) { if (!Array.isArray(e) || e.length < 5 || !e.slice(0, 5).every(num)) continue; const id = dele + ':' + e[0]; a.gelo.add(id); if (!lista.has(id) && !quebradas.has(id)) { const A = amigos.area, k = A.l + 1; poe(dele, e[0], min(A.x + k, max(A.x - k, e[1])), min(20, max(-1, e[2])), min(A.z + k, max(A.z - k, e[3])), e[4], eu.skin(a)); } }
    }
    for (const w of [...lista.values()]) {
      w.idade += dt; const minha = w.minha, a = minha ? null : amigos.lista.find(q => q.gelo?.has(w.id)); w.levou = soma.get(w.id) || 0;
      if (w.levou >= GELO.vida) { quebra(w); continue; } if (minha ? w.idade > GELO.dura : !a) { solta(w); continue; }
      const falta = GELO.dura - w.idade, dano = w.levou / GELO.vida; w.m.scale.y = w.alt * (falta < 1 ? max(.05, falta) : 1); if (!w.aberta) { const u = min(1, w.idade / GELO.abre), v = 1 - u, k = 1 - v * v * v + sin(u * PI) * .07 * u; w.m.scale.x = .10 + .90 * k; w.m.scale.z = .30 + .70 * k; if (u >= 1) { w.aberta = true; w.m.scale.x = w.m.scale.z = 1; } } w.pisca = max(0, w.pisca - dt * 6); w.ve += ((tapa(w) ? .26 : 1) - w.ve) * (1 - Math.exp(-dt / .07)); w.m.material.opacity = ((w.sk ? 1 : .93) - dano * .38) * w.ve; w.m.material.emissiveIntensity = w.sk ? w.pisca * .3 + dano * .05 : .22 + w.pisca * .5 + dano * .12;
    }
    for (const g of geadas) if (g.visible) { const d = g.userData, t = d.t -= dt, u = min(1, (1.5 - t) / .16), k = 1.4 + 3.4 * (1 - (1 - u) * (1 - u)); g.scale.set(k, 1, k * .62); g.material.opacity = min(.85, max(0, t) * 1.1); if (t <= 0) g.visible = false; }
    if (pedras.visible) { let vivo = false; cacos.forEach((c, i) => { if (c.t > 0) { c.t -= dt; vivo = true; c.v.y -= 12 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < .05) { c.p.y = .05; c.v.set(0, 0, 0); } } const s = c.t > 0 ? c.s * min(1, c.t * 4) : 0; pedras.setMatrixAt(i, M.compose(c.p, Q.setFromEuler(E.set(c.g + c.t * 5, c.g, 0)), S.set(s, s, s))); }); pedras.instanceMatrix.needsUpdate = true; pedras.visible = vivo; }
  };
  return eu;
}
