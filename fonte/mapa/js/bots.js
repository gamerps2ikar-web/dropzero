// Bots que completam as vagas do 2x2, 3x3 e 4x4.
// Um celular só comanda todos (o "dono") e manda cada bot como se fosse mais um jogador: os outros nem precisam saber a diferença.
// Se o dono sair ou travar, outro assume de onde parou: os totais (dano dado, abates) só crescem e todos guardam o maior que já viram.
import { DUELO } from './duelo.js';
const T = window.THREE, { sin, cos, atan2, min, max, abs, hypot, PI, round, random } = Math, ale = (a, b) => a + (b - a) * random(), volta = a => atan2(sin(a), cos(a)), n2 = v => round(v * 100) / 100;
// ---- o que mexer: quão bons eles são ----
export const BOTS = {
  reage: [.40, .85], // segundos entre ver alguém e começar a atirar
  acerta: .46, cai: .011, minimo: .10, // chance de acertar cada tiro de perto, quanto cai por metro, e o mínimo
  correndo: .62, // vezes isso se o alvo está correndo
  capa: .07, forca: .62, // chance de ser na cabeça; quanto do dano da arma eles tiram
  rajada: [.35, 1.0], pausa: [.5, 1.2], ve: 42,
};
export const NOMES_BOT = ['Bot Téo', 'Bot Lia', 'Bot Gil', 'Bot Nina', 'Bot Rui', 'Bot Bela', 'Bot Davi', 'Bot Mel'];
const LETRAS = 'abcdefgh', ESPERA = 2.4, FRESCO = 3000, inteiro = v => Number.isInteger(v) && v >= 0 && v < 1e6;
const total = (l, id) => { if (Array.isArray(l)) for (const p of l.slice(0, 16)) if (Array.isArray(p) && p[0] === id && Number.isFinite(p[1])) return min(1e6, max(0, p[1])); return 0; };

export function criarBots({ cena, jogador, amigos, duelo, gelo, trilha, BASE }) {
  // slots 0 a 3 são do time 0 e 4 a 7 do time 1
  const { mundo } = cena, eu = { ligado: true, armas: [0], dono: false }, mem = new Map(), usados = new Set(); let pa = 0, n = 0, tempo = 0, posse = 0, conta = 0, falta = [0, 0];
  const o = new T.Vector3(), d = new T.Vector3(), id = i => `b${pa}:${i}`, humanos = () => amigos.lista.filter(a => !a.bot), agora = () => performance.now();
  const lembra = i => { let m = mem.get(i); if (!m) mem.set(i, m = { d: new Map(), m: new Map(), f: 0, lido: null, viu: null }); return m; };
  const meuD = () => duelo.saida?.() || {}, fontes = () => [[amigos.meu || 'eu', meuD()], ...humanos().map(a => [a.peer, a.dados || {}])];

  // ---------- a cabeça de um bot ----------
  const cabeca = (a, i) => {
    const { B, cmd: c } = a, M = lembra(i), peer = a.peer, p = B.pos; B.remoto = false; B.encher(); a.pulosB = a.pulos || 0; { const pula = B.pular; a.salta = () => { a.pulosB++; pula.call(B); }; }
    if (!M.lido) { M.lido = new Map(); M.viu = new Map(); for (const [k, x] of fontes()) { M.lido.set(k, total(x.d, peer)); M.viu.set(k, total(x.m, peer)); } }
    let faz = 'vem', t = ale(3, 6), rota = [], refaz = 0, lado = random() < .5 ? 1 : -1, trocaLado = 0, rajada = 0, pausa = .5, pulo = ale(3, 7), preso = 0, ax = p.x, az = p.z, alvo = null, olhou = ale(0, .25), via = 0, destino = null, erroX = 0, erroY = 0, tVolta = DUELO.volta, sem = 99, ve = false; a.vida ||= a.morto ? 0 : DUELO.vida; let escudo = a.escudo ? 1 : 0;
    const muda = f => { faz = f; refaz = 0; rota = []; destino = null; t = { vem: ale(4, 8), lado: ale(2, 4.5), agacha: ale(1.2, 2.4), recua: ale(2, 3.5) }[f]; };
    const nasce = () => { let m = null, q0 = -1e9; const maus = inimigos(a.time), nos = amigos.lista.filter(q => q !== a && q.time === a.time).map(q => q.B); if (duelo.time === a.time) nos.push(jogador); for (const [x, z] of BASE[a.time]) { const q = min(34, ...maus.map(e => hypot(e.B.pos.x - x, e.B.pos.z - z))) + ale(0, 6) - (nos.some(b => hypot(b.pos.x - x, b.pos.z - z) < 2) ? 50 : 0); if (q > q0) { q0 = q; m = [x, z]; } } const [x, z] = trilha.ponto(trilha.perto(...m)); B.colocar(x, z, atan2(-x, -z)); c.olha = B.vira; B.encher(); B.comecarCom('fuzil'); a.vida = DUELO.vida; a.morto = false; escudo = DUELO.escudo; ax = x; az = z; alvo = null; rajada = 0; muda('vem'); };
    a.leva = (x, de) => { if (a.morto || escudo > 0) return; a.vida -= x; sem = 0; if (a.vida > 0) { const q = todos().find(q => q.peer === de); if (q && !ve) { alvo = q; via = ale(.1, .3); } if (a.vida < 70 && random() < .35) muda('recua'); return; } a.vida = 0; a.morto = true; tVolta = DUELO.volta; c.tiro = c.mira = false; c.v = 0; M.m.set(de, [(M.m.get(de)?.[0] || 0) + 1, M.lido.get(de) || 0]); const q = amigos.lista.find(q => q.peer === de && q.cabeca); if (q) lembra(q.slot).f++; };
    // o tiro saiu: acerta ou não, conforme a distância e se o alvo corre
    a.disparou = () => {
      const F = B.ficha.fuzil, q = alvo; if (!q || q.morto || !F) return; o.set(p.x, p.y + 1.5 - .5 * B.agacha, p.z); d.set(q.B.pos.x, q.B.pos.y + 1.15 - .35 * q.B.agacha, q.B.pos.z).sub(o); const l = d.length(); d.divideScalar(l || 1); const x = (F.dano || 20) * BOTS.forca * (1 - .5 * min(1, max(0, (l - (F.longe?.[0] || 30)) / 40)));
      if (mundo.raio(o, d, l, .02) < l - .1) { if (mundo.pego?.gelo) gelo.leva(mundo.pego.gelo, x); return; } if (q.escudo) return;
      if (random() > max(BOTS.minimo, BOTS.acerta - BOTS.cai * l) * (hypot(q.B.vel.x, q.B.vel.z) > 3 ? BOTS.correndo : 1)) return; const y = round(x * (random() < BOTS.capa ? 2 : 1)); if (q.bot?.leva && q.bot.cabeca) q.bot.leva(y, peer); else M.d.set(q.peer, (M.d.get(q.peer) || 0) + y);
    };
    a.cabeca = dt => {
      // ---- o que os outros fizeram com ele, e quem ele derrubou ----
      for (const [k, x] of fontes()) { const u = total(x.d, peer), v = total(x.m, peer), u0 = M.lido.get(k) || 0, v0 = M.viu.get(k) || 0; if (u > u0) { M.lido.set(k, u); a.leva(min(200, u - u0), k); } if (v > v0) { M.viu.set(k, v); M.f += min(3, v - v0); } }
      if (a.morto) { if ((tVolta -= dt) <= 0) nasce(); return; } escudo = max(0, escudo - dt); a.escudo = escudo > 0; sem += dt; if (sem > DUELO.espera && a.vida < DUELO.vida) a.vida = min(DUELO.vida, a.vida + DUELO.cura * dt);
      // ---- em quem mirar: o mais perto que ele vê; evita todo mundo no mesmo ----
      if ((olhou -= dt) < 0) { olhou = .22; const l = inimigos(a.time).filter(q => !q.morto); let m = null, q0 = 1e9, viu = false; for (const q of l) { const s = hypot(q.B.pos.x - p.x, q.B.pos.z - p.z), v = s < BOTS.ve && enxerga(q), junto = amigos.lista.filter(k => k.cabeca && k !== a && k.mirando === q.peer).length, nota = s + (v ? 0 : 40) + junto * 9 - (alvo?.peer === q.peer ? 4 : 0); if (nota < q0) { q0 = nota; m = q; viu = v; } } if (!viu) via = ale(...BOTS.reage); else if (alvo?.peer !== m.peer) via = max(via, ale(...BOTS.reage) * .6); alvo = m; ve = viu; a.mirando = ve ? m.peer : ''; erroX = ale(-.3, .3); erroY = ale(-.22, .22); }
      else if (alvo) { alvo = todos().find(q => q.peer === alvo.peer) || null; if (!alvo || alvo.morto) { alvo = null; ve = false; olhou = 0; } } if (ve) via -= dt;
      const P = alvo ? alvo.B.pos : null, dx = P ? P.x - p.x : 0, dz = P ? P.z - p.z : 1, dist = P ? hypot(dx, dz) : 99, para = P ? atan2(dx, dz) : c.olha;
      if ((t -= dt) < 0) { const r = random(); muda(!ve || dist > 26 ? 'vem' : a.vida < 60 && r < .5 ? 'recua' : r < .60 ? 'lado' : r < .74 ? 'agacha' : 'vem'); } if (faz === 'vem' && ve && dist < 15) muda(random() < .8 ? 'lado' : 'agacha'); if ((faz === 'lado' || faz === 'agacha') && !ve && t > .5) t = .5;
      // ---- para onde ir ----
      let x = 0, z = 0, v = 0; refaz -= dt; const seguir = () => { while (rota.length && hypot(rota[0][0] - p.x, rota[0][1] - p.z) < (rota.length > 1 ? .55 : .35)) rota.shift(); if (!rota.length) return false; x = rota[0][0] - p.x; z = rota[0][1] - p.z; const q = hypot(x, z) || 1; x /= q; z /= q; return true; };
      if (faz === 'vem') { if (refaz <= 0) { const g = P ? [P.x + ale(-3, 3), P.z + ale(-3, 3)] : [ale(-20, 20), ale(-20, 20)]; rota = trilha.achar(p.x, p.z, ...g); refaz = P ? ale(.9, 1.5) : 5; } v = ve && dist < 22 ? 3.6 : 5; if (!seguir()) { v = 0; refaz = min(refaz, .3); } }
      else if (faz === 'recua') { if (!destino) { const l = BASE[a.time]; destino = l[random() * l.length | 0]; rota = trilha.achar(p.x, p.z, ...destino); } v = 5; if (!seguir()) { v = 0; t = min(t, .2); } }
      else if (faz === 'lado') { trocaLado -= dt; const cx = cos(para), cz = -sin(para), cabe = s => trilha.livre[trilha.cel(p.x + cx * s * 1.1, p.z + cz * s * 1.1)]; if (trocaLado < 0) { lado = -lado; trocaLado = ale(.6, 1.6); } if (!cabe(lado)) { lado = -lado; trocaLado = ale(.6, 1.3); } const perto = dist < 5 ? -.6 : dist > 13 ? .5 : 0; x = cx * lado + sin(para) * perto; z = cz * lado + cos(para) * perto; const q = hypot(x, z) || 1; x /= q; z /= q; v = cabe(lado) ? 3 : 0; if (v && !trilha.livre[trilha.cel(p.x + x * .9, p.z + z * .9)]) { x = cx * lado; z = cz * lado; } }
      if (v > 1) { preso += dt; if (hypot(p.x - ax, p.z - az) > .45) { preso = 0; ax = p.x; az = p.z; } if (preso > .9) { preso = 0; refaz = 0; destino = null; lado = -lado; a.salta(); if (random() < .4) muda('recua'); } } else preso = 0;
      // ---- rajadas: em quem ele vê, ou na parede de gelo que tapou o alvo de perto ----
      let quebra = false; if (!ve && alvo && dist < 14) { o.set(p.x, p.y + 1.4, p.z); d.set(P.x, P.y + 1.1, P.z).sub(o); const l = d.length(); d.divideScalar(l || 1); quebra = mundo.raio(o, d, l, .02) < l - .1 && !!mundo.pego?.gelo; }
      if (ve && via <= 0 || quebra) { if (rajada > 0) { rajada -= dt; if (rajada <= 0) pausa = ale(...BOTS.pausa); } else if ((pausa -= dt) <= 0) rajada = ale(...BOTS.rajada); } else rajada = 0;
      c.tiro = rajada > 0 && !B.recarga; c.mira = c.tiro || ve && (faz === 'agacha' || faz === 'lado'); c.agachado = faz === 'agacha' && ve; if ((pulo -= dt) < 0) { pulo = ale(4, 10); if (v > 4) a.salta(); }
      const quer = c.mira ? para : v ? atan2(x, z) : para; c.olha += max(-7 * dt, min(7 * dt, volta(quer - c.olha))); c.olhaMira = c.olha; c.x = x; c.z = z; c.v = c.agachado ? 0 : v; if (P) c.alvo.set(P.x + erroX, P.y + 1.1 - .35 * alvo.B.agacha + erroY, P.z + erroX); else c.alvo.set(p.x + sin(c.olha) * 12, p.y + 1.35, p.z + cos(c.olha) * 12);
      a.vida = max(0, a.vida);
    };
    const enxerga = q => { o.set(p.x, p.y + 1.5 - .5 * B.agacha, p.z); d.set(q.B.pos.x, q.B.pos.y + 1.15 - .35 * q.B.agacha, q.B.pos.z).sub(o); const l = d.length(); d.divideScalar(l || 1); return mundo.raio(o, d, l, .02) >= l - .08; };
    if (B.alvo !== 'fuzil') B.usar('fuzil'); a.nasce = nasce;
  };
  const euQ = () => ({ peer: amigos.meu || 'eu', B: jogador, morto: duelo.morto, escudo: duelo.escudo > 0, time: duelo.time }), todos = () => [euQ(), ...amigos.lista.map(a => ({ peer: a.peer, B: a.B, morto: a.morto, escudo: a.escudo, time: a.time, bot: a.bot ? a : null }))], inimigos = t => todos().filter(q => q.time !== t);
  const solta = a => { a.cabeca = null; a.B.remoto = true; a.quando = agora(); };

  // ---------- quem manda ----------
  const mando = () => { // o mais antigo que já assumiu; se ninguém assumiu, quem abriu o jogo primeiro
    const l = humanos().filter(a => agora() - a.quando < FRESCO), c = l.filter(a => Number.isFinite(a.dados?.db)).map(a => [a.dados.db, a.peer]); if (posse) c.push([posse, amigos.meu]); const ord = (a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1); if (c.length) return c.sort(ord)[0][1];
    if (tempo < ESPERA || !amigos.meu) return ''; return [...l.map(a => [Number.isFinite(a.dados?.t) ? a.dados.t : 1e15, a.peer]), [amigos.t, amigos.meu]].sort(ord)[0][1];
  };
  const assume = () => { if (!posse) posse = Date.now(); for (const a of amigos.lista) if (a.bot && !a.cabeca) cabeca(a, a.slot); eu.dono = true; }, larga = () => { posse = 0; eu.dono = false; for (const a of amigos.lista) if (a.cabeca) solta(a); };
  const confere = () => { const q = mando(), sou = !!q && q === amigos.meu; if (sou && !eu.dono) assume(); else if (!sou && eu.dono) larga(); return q; };

  // o que chegou pela sala vira jogadores a mais: só os bots de quem manda; os totais aprendo de qualquer um
  const lista = v => Array.isArray(v) ? v.filter(e => Array.isArray(e) && typeof e[0] === 'string' && Number.isFinite(e[1])).slice(0, 16) : [];
  amigos.expande = ps => {
    if (!pa) return ps; const dono = confere(), mais = []; eu.vazio = true;
    for (const p of ps) { const q = p.presence; if (p.sameTab || !q || q.pa !== pa) continue; for (let i = 0; i < 8; i++) { const j = q['y' + LETRAS[i]], z = q['z' + LETRAS[i]]; if (!Array.isArray(z) || !Array.isArray(j)) continue; const M = lembra(i); for (const [k, x] of lista(z[1])) M.d.set(k, max(M.d.get(k) || 0, x)); for (const [k, x, y] of lista(z[2])) if (x > (M.m.get(k)?.[0] || 0)) M.m.set(k, [x, Number.isFinite(y) ? y : 0]); if (inteiro(z[3])) M.f = max(M.f, z[3]); if (p.peer !== dono) continue; eu.vazio = false; mais.push({ peer: id(i), kind: p.kind, bot: true, slot: i, presence: { j, v: z[0], d: z[1], m: z[2], f: z[3], e: i > 3 ? 1 : 0, n: NOMES_BOT[i], w: [z[4], -1, -1], pa } }); } }
    return [...ps, ...mais];
  };
  amigos.fica = a => a.bot && (a.cabeca || eu.vazio && agora() - a.quando < FRESCO + 1500); // trocando de dono: segura os bots no lugar um instante

  // ---------- partida ----------
  eu.comeca = (numero, porTime) => { eu.para(); pa = numero; n = porTime; tempo = 0; falta = [0, 0]; };
  eu.para = () => { if (pa) usados.size || amigos.manda({ db: null }); pa = 0; posse = 0; eu.dono = false; mem.clear(); if (usados.size) { const x = { db: null }; for (const i of usados) x['y' + LETRAS[i]] = x['z' + LETRAS[i]] = null; amigos.manda(x); usados.clear(); } };
  const nasceBot = i => { const M = lembra(i), t = i > 3 ? 1 : 0, w = eu.armas[(pa + i * 7) % eu.armas.length], l = BASE[t], [x, z] = trilha.ponto(trilha.perto(...l[i % 4])), v = atan2(-x, -z), a = amigos.cria({ peer: id(i), bot: true, slot: i, presence: { j: [++conta, n2(x), 0, n2(z), 0, 0, 0, 0, 0, n2(v), 0, 1, 0, 0, 1, 0, n2(v), 0], v: [DUELO.vida, 0, 1], d: [], m: [], f: M.f, e: t, n: NOMES_BOT[i], w: [w, -1, -1], pa } }); if (a) { cabeca(a, i); a.nasce(); } };
  eu.passo = dt => {
    if (!pa) return; tempo += dt; confere(); if (!eu.dono) return;
    // completa as vagas; quando chega gente de verdade, um bot do time sai
    const gente = [0, 0]; gente[duelo.time]++; for (const a of humanos()) gente[a.time]++;
    for (const t of [0, 1]) { const l = amigos.lista.filter(a => a.bot && a.time === t).sort((a, b) => a.slot - b.slot), quer = eu.ligado ? max(0, n - gente[t]) : 0; if (l.length > quer) { amigos.tira(l.at(-1)); falta[t] = 0; } else if (l.length < quer) { falta[t] += dt; if (tempo < ESPERA + 1.5 || falta[t] > 2.5) { for (let i = t * 4; i < t * 4 + 4; i++) if (!l.some(a => a.slot === i)) { nasceBot(i); break; } if (l.length + 1 >= quer) falta[t] = 0; } } else falta[t] = 0; }
  };
  // vai junto com o meu recado: y = onde ele está e o que faz, z = vida, dano que deu, quem o derrubou, abates e arma
  eu.manda = () => {
    if (!pa) return {}; const x = { db: posse || null }; if (eu.dono) for (const a of amigos.lista) if (a.cabeca) usados.add(a.slot);
    for (const i of usados) { const a = eu.dono && amigos.lista.find(a => a.cabeca && a.slot === i), y = 'y' + LETRAS[i], z = 'z' + LETRAS[i]; if (!a) { x[y] = x[z] = null; continue; } const { B, cmd: c } = a, M = lembra(i), p = B.pos;
      x[y] = [++conta, n2(p.x), n2(p.y), n2(p.z), n2(B.vel.x), n2(B.vel.z), n2(c.x), n2(c.z), n2(c.v), n2(c.olha % (2 * PI)), (c.agachado ? 1 : 0) | (c.mira ? 2 : 0) | (c.tiro || a.tirosM !== B.tiros ? 4 : 0) | (B.voando ? 8 : 0) | (B.recarga ? 16 : 0) | (B.naJanela ? 32 : 0), 1, a.pulosB, n2(c.alvo.x), n2(c.alvo.y), n2(c.alvo.z), n2(B.vira % (2 * PI)), B.tiros % 1000]; a.tirosM = B.tiros;
      const pres = { v: [Math.ceil(a.vida), a.morto ? 1 : 0, a.escudo ? 1 : 0], d: [...M.d], m: [...M.m].map(([k, [q, w]]) => [k, q, w]), f: M.f }; x[z] = [pres.v, pres.d, pres.m, pres.f, a.dados.w[0]]; a.dados = { ...a.dados, ...pres }; }
    return x;
  };
  return eu;
}
