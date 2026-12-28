// Kit médico, inalador e parede de gelo no chão: passou por cima, pegou; tocou no botão, cura aos poucos. Atirar ou recarregar interrompe.
// Os lugares são sorteados de novo a cada round e a cada partida (sorteia), iguais em todos os celulares. Cada item tem um contador de quantas vezes já foi pego; quem pega avisa, e vale sempre o maior contador.
import { nevoa } from './cura.js';
const T = window.THREE, { min, max, hypot, abs, floor, PI } = Math, $ = id => document.getElementById(id);
// ---- o que mexer: vida que devolve (de 200), segundos para usar, quantos cabem na mochila ----
export const REMEDIOS = { kit: { nome: 'Kit médico', cura: 75, tempo: 4, cabe: 3, bot: 'bKit' }, inala: { nome: 'Inalador', cura: 35, tempo: 1.5, cabe: 4, bot: 'bInala' }, gelo: { nome: 'Parede de gelo', cabe: 5, /* sem gelo infinito ele começa sem nenhum: compra na lojinha ou acha no chão */ bot: 'bGelo' } };
const REPOE = 25, ANDA = { kit: 2.2, inala: 4.2 }; // segundos para o item voltar ao chão; velocidade máxima enquanto se cura (com o inalador dá para ir trotando)
const LUGARES = [['inala', 3, -20], ['kit', -9, -17], ['inala', 12, -14], ['kit', 0, 0], ['inala', -14, -3], ['inala', 14, 4], ['kit', 22, -8], ['kit', -22, 8], ['inala', -3, 18], ['kit', 9, 17], ['inala', -13, 14], ['inala', 25, 20], ['inala', -25, -22], ['gelo', -6, -11], ['gelo', 18, -18], ['gelo', 6, 10], ['gelo', -19, 17], ['gelo', -24, -6], ['gelo', 24, 8]];

const pecas = l => { // junta caixas e tubos coloridos numa geometria só
  const pos = [], nor = [], cor = [], c = new T.Color(); for (const [g0, hex] of l) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); c.set(hex); for (let i = 0; i < g.attributes.position.count; i++) cor.push(c.r, c.g, c.b); }
  const g = new T.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', cor]]) g.setAttribute(n, new T.Float32BufferAttribute(a, 3)); return g; };
const cx = (x, y, z, w, h, d) => new T.BoxGeometry(w, h, d).translate(x, y, z), tubo = (r, h, x, y, z, deita = 0, tomba = 0) => new T.CylinderGeometry(r, r, h, 14).rotateX(deita).rotateZ(tomba).translate(x, y, z);
const FORMA = {
  kit: () => pecas([[cx(0, .15, 0, .50, .27, .34), '#f4f6f8'], [cx(0, .15, 0, .515, .05, .355), '#c9ced6'], [cx(0, .287, 0, .24, .012, .075), '#1fae5b'], [cx(0, .287, 0, .075, .012, .24), '#1fae5b'], [cx(0, .15, -.182, .17, .055, .012), '#1fae5b'], [cx(0, .15, -.182, .055, .17, .012), '#1fae5b'], [cx(0, .15, .182, .17, .055, .012), '#1fae5b'], [cx(0, .15, .182, .055, .17, .012), '#1fae5b'], [cx(-.09, .31, .115, .03, .06, .03), '#4a5260'], [cx(.09, .31, .115, .03, .06, .03), '#4a5260'], [cx(0, .345, .115, .21, .03, .035), '#4a5260']]),
  inala: () => pecas([[tubo(.075, .30, 0, .085, 0, PI / 2), '#2f8fff'], [tubo(.056, .12, 0, .085, -.20, PI / 2), '#e8edf3'], [tubo(.062, .03, 0, .085, -.265, PI / 2), '#ff8a1f'], [cx(.115, .075, .10, .17, .115, .12), '#2f8fff'], [cx(.21, .075, .10, .035, .10, .10), '#ffffff']]),
  gelo: () => pecas([[new T.IcosahedronGeometry(.15, 0).translate(0, .15, 0), '#7fd4fa'], [new T.OctahedronGeometry(.10).translate(.10, .24, .03), '#d9f5ff'], [new T.OctahedronGeometry(.09).translate(-.10, .25, -.04), '#b4e8fd'], [new T.OctahedronGeometry(.11).translate(0, .30, 0), '#ffffff'], [tubo(.165, .035, 0, .13, 0), '#2b4a78']]),
};

// a parede de gelo do jeito que ele segura na mão
let gGranada = null, mGranada = null; export const criarGranada = () => { gGranada ||= FORMA.gelo().translate(0, -.18, 0).scale(.40, .40, .40); mGranada ||= new T.MeshLambertMaterial({ vertexColors: true, emissive: '#2a7fb0', emissiveIntensity: .35 }); const m = new T.Mesh(gGranada, mGranada); m.visible = false; m.castShadow = true; return m; };

export { FORMA as FORMAS, pecas };
export function criarRemedios({ cena, b, jogador: B, cmd, trilha, gelo }) {
  const eu = { tem: { kit: 0, inala: 0, gelo: 0 }, usando: null, ger: LUGARES.map(() => 0) }, tipos = Object.keys(REMEDIOS), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), E = new T.Vector3(), Y = new T.Vector3(0, 1, 0), aviso = $('pegou'); let tAviso = 0, dito = '', tBrilho = 0; nevoa.poe(cena);
  const itens = LUGARES.map(([tipo, x, z], i) => { const [a, c] = trilha.ponto(trilha.perto(x, z)); return { tipo, x: a, z: c, y: cena.mundo.chao(a, c, .4), vira: i * 1.9, some: 0 }; }), malhas = {}; eu.itens = itens;
  for (const t of tipos) { const l = itens.filter(i => i.tipo === t), m = malhas[t] = new T.InstancedMesh(FORMA[t](), new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: .10 }), l.length); m.frustumCulled = false; m.visible = false; l.forEach((i, k) => { i.k = k; i.m = m; }); cena.s.add(m); }
  const poe = i => { const e = i.some > 0 ? 0 : { kit: 1.15, inala: 1.5, gelo: 1.3 }[i.tipo]; i.m.setMatrixAt(i.k, M.compose(P.set(i.x, i.y, i.z), Q.setFromAxisAngle(Y, i.vira), E.set(e, e, e))); i.m.instanceMatrix.needsUpdate = true; }; itens.forEach(poe);
  const conta = () => { for (const t of tipos) { const e = $(REMEDIOS[t].bot), sem = t === 'gelo' && eu.infinito, n = sem ? '∞' : eu.tem[t]; if (!e) continue; e.dataset.n = n; e.querySelector('em').textContent = n; e.setAttribute('aria-label', `${REMEDIOS[t].nome}: ${sem ? 'infinito' : n}`); } };
  const fala = t => { if (!aviso) return; aviso.textContent = dito = t; tAviso = 1.4; };
  gelo.aoNegar = () => fala('Muito longe. Mire mais para baixo'); eu.fala = fala; eu.para = () => { if (!eu.usando) return; $(REMEDIOS[eu.usando.tipo].bot)?.setAttribute('aria-pressed', false); eu.usando = null; B.pararCura(); };
  eu.mais = (t, n) => { eu.tem[t] = max(0, min(eu.semLimite ? 999 : REMEDIOS[t].cabe, eu.tem[t] + n)); conta(); }; // semLimite: no Battle Royale cabe quantos ele achar
  eu.infinito = false; eu.semFim = sim => { eu.infinito = !!sim; conta(); }; // gelo infinito: regra da sala (no treino é sempre)
  eu.zera = novoRound => { eu.para(); for (const t of tipos) if (!novoRound || t !== 'gelo') eu.tem[t] = 0; /* o gelo comprado passa para o round seguinte; quem morreu perde (lojinha.js) */ for (const i of itens) if (i.some > 0) { i.some = 0; poe(i); } fala(''); conta(); };
  // lugares novos: o mesmo número dá os mesmos lugares em todos os celulares. Cada item fica longe dos outros, e mais longe ainda dos iguais a ele
  let casas = null; eu.sorteia = n => { if (!casas) { casas = []; trilha.livre.forEach((v, k) => { if (!v) return; const [x, z] = trilha.ponto(k); if (abs(x) < 27 && abs(z) < 20.5) casas.push([x, z]); }); } let s = (Math.imul(n % 4294967296 | 0, 2654435761) ^ floor(n / 4294967296)) | 0; const r = () => { s = s + 1831565813 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, ja = [];
    for (const i of itens) { let m = null, q0 = -1; for (let k = 0; k < 9; k++) { const [x, z] = casas[floor(r() * casas.length)]; let q = 30; for (const o of ja) q = min(q, hypot(o.x - x, o.z - z) * (o.tipo === i.tipo ? .6 : 1)); if (q > q0) { q0 = q; m = [x, z]; } } [i.x, i.z] = m; i.y = cena.mundo.chao(i.x, i.z, .4); i.vira = r() * 6.28; i.some = 0; ja.push(i); poe(i); } };
  eu.renasce = () => { if (B.alvo === 'gelo') { B.golpe = null; B.comecarCom(B.antes); } conta(); };
  B.temGelo = () => eu.infinito || eu.tem.gelo > 0; eu.joga = () => { const d = eu.duelo; if (!d || d.morto || d.caido || !eu.pode || !eu.tem.gelo && !eu.infinito) return; if (gelo.usar() && !eu.infinito) { eu.tem.gelo--; conta(); } }; // na hora em que sai da mão
  eu.usar = t => { const r = REMEDIOS[t], d = eu.duelo; if (!d || d.morto || d.caido || d.rounds?.ajuda || !eu.pode) return; if (t === 'gelo') { if (B.golpe?.gelo || B.alvo === 'gelo' && B.gTiros) { if (B.alvo !== 'gelo') B.usar('gelo'); B.gMais = min(3, B.gMais + 1); return; } /* ainda está jogando: pega outro em seguida */ if (B.alvo === 'gelo') { if (B.atual === 'gelo') B.usar(B.antes); return; } if (!eu.tem.gelo && !eu.infinito) return fala(eu.duelo.rounds?.ativo ? 'Sem gelo. Compre na lojinha' : 'Acabou. Pegue mais no chão'); eu.para(); B.usar('gelo'); return; } /* põe na mão ou guarda; quem solta é o botão de atirar */ if (eu.usando) { const era = eu.usando.tipo; eu.para(); if (era === t) return; } if (!eu.tem[t]) return; if (d.vida >= d.cheia) return fala('Sua vida está cheia'); if (B.recarga || cmd.tiro) return; eu.usando = { tipo: t, t: 0 }; B.curar(t, r.tempo); $(r.bot)?.setAttribute('aria-pressed', true); eu.aoUsar?.(t); };
  for (const t of tipos) { const e = $(REMEDIOS[t].bot); if (!e) continue; let foi = false; e.addEventListener('pointerdown', a => { if (a.button > 0) return; foi = true; eu.usar(t); }); e.addEventListener('click', () => { if (foi) { foi = false; return; } eu.usar(t); }); }
  // o que os outros já pegaram; na primeira vez que vejo alguém só copio a conta, sem sumir com os itens
  eu.ouve = (l, novo) => { if (!Array.isArray(l)) return; itens.forEach((i, k) => { const g = l[k]; if (!Number.isInteger(g) || g <= eu.ger[k] || g > 1e6) return; eu.ger[k] = g; if (!novo) { i.some = REPOE; poe(i); } }); };
  eu.passo = (dt, vale) => { // vale: tem partida acontecendo
    nevoa.passo(dt);
    eu.pode = vale; for (const t of tipos) { const v = vale && !eu.semChao; if (malhas[t].visible !== v) malhas[t].visible = v; } tAviso -= dt; if (tAviso <= 0 && dito) aviso.textContent = dito = ''; if (!vale) { eu.para(); return; } const d = eu.duelo;
    if (!eu.semChao) itens.forEach((i, k) => { // semChao: no Battle Royale os itens são outros (br.js)
      if (i.some > 0) { if ((i.some -= dt) <= 0) { i.some = 0; poe(i); } return; } if (d.morto || d.caido || hypot(i.x - B.pos.x, i.z - B.pos.z) > .95 || abs(i.y - B.pos.y) > 1.2) return;
      const r = REMEDIOS[i.tipo]; if (eu.tem[i.tipo] >= r.cabe) { if (dito === '') fala(`${r.nome}: não cabe mais`); return; } eu.tem[i.tipo]++; eu.ger[k]++; i.some = REPOE; poe(i); conta(); fala(`Pegou ${r.nome.toLowerCase()}`); eu.aoPegar?.(i.tipo); });
    const u = eu.usando; if (!u) return; const r = REMEDIOS[u.tipo]; if (d.morto || d.caido || cmd.tiro || B.recarga || !B.cura) return eu.para(); /* !B.cura: pegou uma arma no meio */ if (u.tipo === 'kit' && (tBrilho -= dt) < 0) { tBrilho = .11; nevoa.brilho(B.pos.x, B.pos.y + .2, B.pos.z); }
    u.t += dt / r.tempo; if (u.t < 1) return; eu.tem[u.tipo]--; d.vida = min(d.cheia, d.vida + r.cura); eu.para(); conta(); fala(`+${r.cura} de vida`); for (let i = 0; i < 9; i++) nevoa.brilho(B.pos.x, B.pos.y + .2, B.pos.z); eu.aoCurar?.();
  };
  eu.freia = c => eu.usando && c.v > ANDA[eu.usando.tipo] ? { ...c, v: ANDA[eu.usando.tipo] } : c; conta(); return eu;
}
