// Bots do X1 ao 4x4. Ninguém começa partida com bot: quando alguém sai no meio, o personagem dele continua como bot, no mesmo lugar, com o mesmo nome, roupa, vida e arma (saiu). Se a pessoa volta, o bot dá o lugar.
// (eu.ligado: completar as vagas com bots, só para os testes)
// Um celular só comanda todos (o "dono") e manda cada bot como se fosse mais um jogador: os outros nem precisam saber a diferença.
// Se o dono sair ou travar, outro assume de onde parou: os totais (dano dado, abates) só crescem e todos guardam o maior que já viram.
import { foraDaZona } from './zona.js';
import { DUELO } from './duelo.js';
const T = window.THREE, { sin, cos, atan2, min, max, abs, hypot, PI, round, random } = Math, ale = (a, b) => a + (b - a) * random(), volta = a => atan2(sin(a), cos(a)), n2 = v => round(v * 100) / 100;
// ---- o que mexer: quão bons eles são ----
export const BOTS = {
  reage: [.40, .85], // segundos entre ver alguém e começar a atirar
  acerta: .20, cai: .0048, minimo: .045, // chance de acertar cada tiro de perto, quanto cai por metro, e o mínimo
  correndo: .62, // vezes isso se o alvo está correndo
  capa: .07, forca: .62, // chance de ser na cabeça; quanto do dano da arma eles tiram
  rajada: [.35, 1.0], pausa: [.5, 1.2], ve: 42,
  socorre: 20, // até quantos metros ele vai levantar um parceiro caído
};
export const NOMES_BOT = ['Bot Téo', 'Bot Lia', 'Bot Gil', 'Bot Nina', 'Bot Rui', 'Bot Bela', 'Bot Davi', 'Bot Mel'];
const LETRAS = 'abcdefgh', ESPERA = 2.4, FRESCO = 3000, inteiro = v => Number.isInteger(v) && v >= 0 && v < 1e6;
const total = (l, id) => { if (Array.isArray(l)) for (const p of l.slice(0, 16)) if (Array.isArray(p) && p[0] === id && Number.isFinite(p[1])) return min(1e6, max(0, p[1])); return 0; };

export function criarBots({ cena, jogador, amigos, duelo, gelo, trilha, BASE }) {
  // slots 0 a 3 são do time 0 e 4 a 7 do time 1
  const { mundo } = cena, saiu = new Map(), eu = { ligado: false, saiu, armas: [0], listas: null, rounds: null, dono: false }, mem = new Map(), usados = new Set(); let pa = 0, n = 0, tempo = 0, posse = 0, conta = 0, falta = [0, 0];
  const o = new T.Vector3(), d = new T.Vector3(), id = i => `b${pa}:${i}`, humanos = () => amigos.lista.filter(a => !a.bot), agora = () => performance.now();
  const lembra = i => { let m = mem.get(i); if (!m) mem.set(i, m = { d: new Map(), m: new Map(), u: new Map(), f: 0, lido: null, viu: null }); return m; };
  const meuD = () => duelo.saida?.() || {}, fontes = () => [[amigos.meu || 'eu', meuD()], ...humanos().map(a => [a.peer, a.dados || {}])];

  const RR = () => eu.rounds?.ativo ? eu.rounds : null, soma1 = (M, k, d) => M.set(k, [(M.get(k)?.[0] || 0) + 1, d]);
  // com que arma ele começa o round: no primeiro só pistola; depois melhora com os abates dele e os rounds do time, como na lojinha
  const armaDe = i => { const R = RR(), L = eu.listas, um = l => l[random() * l.length | 0]; if (!R || !L) return [eu.armas[(pa + i * 7) % eu.armas.length], -1, -1]; const nivel = lembra(i).f + R.pts[i > 3 ? 1 : 0], pistola = um(L.pistola); const longa = nivel >= 2 && random() < .7 && L.fuzil.length || !L.sub.length ? L.fuzil : L.sub; return [longa.length && !(pistola && (R.n === 1 || random() < .15)) ? um(longa) : -2, pistola ?? -2, -1]; };
  // quanto já andou o socorro de quem está levantando ele (0 a 1)
  const socorro = (peer, vezes) => { let p = 0; const ve = l => { if (Array.isArray(l) && l[0] === peer && l[2] === vezes && Number.isFinite(l[1])) p = max(p, l[1], .01); }; { const a = RR()?.ajuda; if (a) ve([a.peer, a.t, a.vezes]); } for (const q of amigos.lista) if (!q.morto && !q.caido) ve(q.cabeca ? q.ajuda : q.dados?.l); return p; };

  // ---------- a cabeça de um bot ----------
  const cabeca = (a, i) => {
    const { B, cmd: c } = a, M = lembra(i), peer = a.peer, p = B.pos; B.remoto = false; B.encher(); a.pulosB = a.pulos || 0; { const pula = B.pular; a.salta = () => { a.pulosB++; pula.call(B); }; }
    if (!M.lido) { M.lido = new Map(); M.viu = new Map(); for (const [k, x] of fontes()) { M.lido.set(k, total(x.d, peer)); M.viu.set(k, total(x.m, peer)); } }
    let faz = 'vem', t = ale(3, 6), rota = [], refaz = 0, lado = random() < .5 ? 1 : -1, trocaLado = 0, rajada = 0, pausa = .5, pulo = ale(3, 7), preso = 0, ax = p.x, az = p.z, alvo = null, olhou = ale(0, .25), via = 0, destino = null, erroX = 0, erroY = 0, tVolta = DUELO.volta, sem = 99, ve = false; a.vida ||= a.morto ? 0 : DUELO.vida; let escudo = a.escudo ? 1 : 0, trava = 0, algoz = null, vit = null, procura = 0, dedoT = 0; a.ajuda = 0; a.vezes ||= 0; if (RR()?.fase >= 2) a.rn = RR().n; const slotA = () => B.semFuzil ? 'pistola' : 'fuzil', alt = q => q.caido ? .42 : 1.15 - .35 * q.B.agacha - .45 * q.B.bruco;
    const muda = f => { faz = f; refaz = 0; rota = []; destino = null; t = { vem: ale(4, 8), lado: ale(2, 4.5), agacha: ale(1.2, 2.4), recua: ale(2, 3.5), socorre: 9 }[f]; };
    const nasce = vaga => { let m = null, q0 = -1e9; const maus = inimigos(a.time), nos = amigos.lista.filter(q => q !== a && q.time === a.time).map(q => q.B); if (duelo.time === a.time) nos.push(jogador); if (vaga >= 0) { const l = BASE[a.time][vaga % 4]; if (!nos.some(b => hypot(b.pos.x - l[0], b.pos.z - l[1]) < 2)) m = l; } if (!m) for (const [x, z] of BASE[a.time]) { const q = min(34, ...maus.map(e => hypot(e.B.pos.x - x, e.B.pos.z - z))) + ale(0, 6) - (nos.some(b => hypot(b.pos.x - x, b.pos.z - z) < 2) ? 50 : 0); if (q > q0) { q0 = q; m = [x, z]; } } const [x, z] = trilha.ponto(trilha.perto(...m)); B.colocar(x, z, atan2(-x, -z)); c.olha = B.vira; B.encher(); if (RR()) { const w = armaDe(i); B.semFuzil = w[0] < 0; a.dados = { ...a.dados, w }; } B.golpe = null; B.comecarCom(slotA()); a.vida = DUELO.vida; a.morto = a.caido = a.eraCaido = false; a.ajuda = 0; vit = null; algoz = null; escudo = RR() ? 0 : DUELO.escudo; ax = x; az = z; alvo = null; rajada = 0; muda('vem'); };
    const emPe = () => todos().some(q => q.time === a.time && q.peer !== peer && !q.morto && !q.caido), larga = () => { c.tiro = c.mira = c.agachado = false; c.v = 0; a.ajuda = 0; vit = null; };
    const morre = (de, x) => { a.vida = 0; a.morto = true; a.caido = false; tVolta = DUELO.volta; larga(); if (!de) return; soma1(M.m, de, x); const q = amigos.lista.find(q => q.peer === de && q.cabeca); if (q) lembra(q.slot).f++; algoz = null; };
    a.leva = (x, de) => {
      if (a.morto || escudo > 0 || RR() && !RR().vale || a.caido && trava > 0) return; a.vida -= x; sem = 0; if (a.caido) { if (a.vida <= 0) morre(algoz || de, !algoz || algoz === de ? M.lido.get(de) || 0 : 0); return; }
      if (a.vida > 0) { const q = todos().find(q => q.peer === de); if (q && !ve) { alvo = q; via = ale(.1, .3); } if (a.vida < 70 && random() < .35) muda('recua'); return; }
      if (RR() && emPe()) { a.caido = true; a.vida = DUELO.caido; a.vezes++; trava = DUELO.trava; algoz = de; soma1(M.u, de, M.lido.get(de) || 0); larga(); B.golpe = null; B.comecarCom(''); return; }
      morre(de, M.lido.get(de) || 0); };
    // o tiro saiu: acerta ou não, conforme a distância e se o alvo corre
    a.disparou = () => {
      const F = B.ficha[slotA()], q = alvo; if (!q || q.morto || !F || RR() && !RR().vale) return; o.set(p.x, p.y + 1.5 - .5 * B.agacha, p.z); d.set(q.B.pos.x, q.B.pos.y + alt(q), q.B.pos.z).sub(o); const l = d.length(); d.divideScalar(l || 1); const x = (F.dano || 20) * BOTS.forca * (1 - .5 * min(1, max(0, (l - (F.longe?.[0] || 30)) / 40)));
      const cheio = F.muro ? F.muro / F.dano : 1; /* na cabeça e no gelo vale o dano cheio da arma */ if (mundo.raio(o, d, l, .02) < l - .1) { if (mundo.pego?.gelo) gelo.leva(mundo.pego.gelo, x * cheio); return; } if (q.escudo) return;
      if (random() > max(BOTS.minimo, BOTS.acerta - BOTS.cai * l) * (hypot(q.B.vel.x, q.B.vel.z) > 3 ? BOTS.correndo : 1)) return; const y = round(x * (random() < BOTS.capa ? 2 * cheio : 1)); if (q.bot?.leva && q.bot.cabeca) q.bot.leva(y, peer); else M.d.set(q.peer, (M.d.get(q.peer) || 0) + y);
    };
    a.cabeca = dt => {
      // ---- o que os outros fizeram com ele, e quem ele derrubou ----
      for (const [k, x] of fontes()) { const u = total(x.d, peer), v = total(x.m, peer), u0 = M.lido.get(k) || 0, v0 = M.viu.get(k) || 0; if (u > u0) { M.lido.set(k, u); a.leva(min(200, u - u0), k); } if (v > v0) { M.viu.set(k, v); M.f += min(3, v - v0); } }
      const R = RR(); if (R && R.n !== a.rn && R.fase < 2) { a.rn = R.n; const l = amigos.lista.filter(q => q.bot && q.time === a.time).map(q => q.slot).sort(); nasce(n - 1 - l.indexOf(i)); } // round novo: volta para a base, com outra arma
      if (a.morto) { if (!R && (tVolta -= dt) <= 0) nasce(); return; } if (R && !R.vale) { larga(); alvo = null; ve = false; rajada = 0; escudo = 0; a.escudo = false; return; }
      if (a.caido) { // no chão: engatinha para perto de um parceiro e espera; sozinho ele vai sangrando
        trava -= dt; const s = socorro(peer, a.vezes); if (s >= 1) { a.caido = false; a.vida = DUELO.volta1; escudo = 1; algoz = null; B.comecarCom(slotA()); muda('vem'); return; } if (!s) a.vida -= DUELO.sangra * dt; if (a.vida <= 0 || !emPe()) return morre(algoz, 0);
        let q = null, l = 1e9; for (const k of todos()) if (k.time === a.time && k.peer !== peer && !k.morto && !k.caido) { const z = hypot(k.B.pos.x - p.x, k.B.pos.z - p.z); if (z < l) { l = z; q = k; } } c.v = !s && q && l > 1.7 ? .85 : 0; if (c.v) { c.x = (q.B.pos.x - p.x) / l; c.z = (q.B.pos.z - p.z) / l; c.olha = atan2(c.x, c.z); } return; } escudo = max(0, escudo - dt); a.escudo = escudo > 0; sem += dt; if (sem > DUELO.espera && a.vida < DUELO.vida) a.vida = min(DUELO.vida, a.vida + DUELO.cura * dt);
      const Z = R?.zona, NZ = Z?.prox, longeZ = Z ? hypot(p.x - NZ.x, p.z - NZ.z) : 0, foge = !!Z && (foraDaZona(Z, p, 1.5) || (Z.fecha || Z.falta < 9) && longeZ > max(1, NZ.r - 1.5)); if (Z && foraDaZona(Z, p)) { a.vida -= Z.dano * dt; sem = 0; if (a.vida <= 0) return morre('', 0); } // a zona também machuca bot
      // ---- em quem mirar: o mais perto que ele vê; evita todo mundo no mesmo ----
      if ((olhou -= dt) < 0) { olhou = .22; const l = inimigos(a.time).filter(q => !q.morto); let m = null, q0 = 1e9, viu = false; for (const q of l) { const s = hypot(q.B.pos.x - p.x, q.B.pos.z - p.z), v = s < BOTS.ve && enxerga(q), junto = amigos.lista.filter(k => k.cabeca && k !== a && k.mirando === q.peer).length, nota = s + (v ? 0 : 40) + junto * 9 + (q.caido ? 26 : 0) - (alvo?.peer === q.peer ? 4 : 0); if (nota < q0) { q0 = nota; m = q; viu = v; } } if (!viu) via = ale(...BOTS.reage); else if (alvo?.peer !== m.peer) via = max(via, ale(...BOTS.reage) * .6); alvo = m; ve = viu; a.mirando = ve ? m.peer : ''; erroX = ale(-.3, .3); erroY = ale(-.22, .22); }
      else if (alvo) { alvo = todos().find(q => q.peer === alvo.peer) || null; if (!alvo || alvo.morto) { alvo = null; ve = false; olhou = 0; } } if (ve) via -= dt;
      const P = alvo ? alvo.B.pos : null, dx = P ? P.x - p.x : 0, dz = P ? P.z - p.z : 1, dist = P ? hypot(dx, dz) : 99, para = P ? atan2(dx, dz) : c.olha;
      // ---- parceiro caído por perto e ninguém em cima dele: vai levantar ----
      if (R && (procura -= dt) < 0) { procura = .5; const l = amigos.lista.filter(k => k.cabeca && k !== a && k.vitima).map(k => k.vitima); let m = null, d0 = BOTS.socorre; for (const q of todos()) if (q.time === a.time && q.caido && !q.morto && q.peer !== peer && !l.includes(q.peer)) { const s = hypot(q.B.pos.x - p.x, q.B.pos.z - p.z); if (s < d0) { d0 = s; m = q; } } if (m && !(ve && !alvo?.caido && dist < 14 && !a.ajuda)) { if (vit?.peer !== m.peer) { vit = m; muda('socorre'); } } else if (!m) vit = null; }
      if (vit) { const q = todos().find(k => k.peer === vit.peer); if (!q || !q.caido || q.morto || faz !== 'socorre' || sem < .3 && a.vida < 90) { vit = null; a.ajuda = 0; if (faz === 'socorre') muda('vem'); } else vit = q; } a.vitima = vit ? vit.peer : '';
      if (vit) { const vx = vit.B.pos.x - p.x, vz = vit.B.pos.z - p.z, l = hypot(vx, vz); if (l < 1.35) { a.ajuda ||= [vit.peer, 0, vit.vezes || 0]; a.ajuda[1] = min(1, a.ajuda[1] + dt / DUELO.levanta); t = 3; c.tiro = c.mira = false; c.agachado = true; c.v = 0; c.olha += max(-7 * dt, min(7 * dt, volta(atan2(vx, vz) - c.olha))); c.olhaMira = c.olha; return; } a.ajuda = 0; }
      if ((t -= dt) < 0) { const r = random(); muda(!ve || dist > 26 ? 'vem' : a.vida < 60 && r < .5 ? 'recua' : r < .60 ? 'lado' : r < .74 ? 'agacha' : 'vem'); } if (faz === 'vem' && ve && dist < 15) muda(random() < .8 ? 'lado' : 'agacha'); if ((faz === 'lado' || faz === 'agacha') && !ve && t > .5) t = .5;
      // ---- para onde ir ----
      let x = 0, z = 0, v = 0; refaz -= dt; const seguir = () => { while (rota.length && hypot(rota[0][0] - p.x, rota[0][1] - p.z) < (rota.length > 1 ? .55 : .35)) rota.shift(); if (!rota.length) return false; x = rota[0][0] - p.x; z = rota[0][1] - p.z; const q = hypot(x, z) || 1; x /= q; z /= q; return true; };
      if (foge) { if (refaz <= 0) { const k = NZ.r * .7 / max(1, longeZ); rota = trilha.achar(p.x, p.z, NZ.x + (p.x - NZ.x) * min(1, k), NZ.z + (p.z - NZ.z) * min(1, k)); refaz = 1.2; } v = 5; if (!seguir()) { v = 0; refaz = min(refaz, .3); } }
      else if (faz === 'socorre' && vit) { if (refaz <= 0) { rota = trilha.achar(p.x, p.z, vit.B.pos.x, vit.B.pos.z); refaz = 1; } v = 5; if (!seguir()) { x = vit.B.pos.x - p.x; z = vit.B.pos.z - p.z; const q = hypot(x, z) || 1; x /= q; z /= q; v = 2; } }
      else if (faz === 'vem') { if (refaz <= 0) { const g = P ? [P.x + ale(-3, 3), P.z + ale(-3, 3)] : Z ? [Z.x + ale(-.6, .6) * min(Z.r, 36), Z.z + ale(-.6, .6) * min(Z.r, 36)] : [ale(-30, 30), ale(-30, 30)]; rota = trilha.achar(p.x, p.z, ...g); refaz = P ? ale(.9, 1.5) : 5; } v = ve && dist < 22 ? 3.6 : 5; if (!seguir()) { v = 0; refaz = min(refaz, .3); } }
      else if (faz === 'recua') { if (!destino) { const l = BASE[a.time]; destino = l[random() * l.length | 0]; rota = trilha.achar(p.x, p.z, ...destino); } v = 5; if (!seguir()) { v = 0; t = min(t, .2); } }
      else if (faz === 'lado') { trocaLado -= dt; const cx = cos(para), cz = -sin(para), cabe = s => trilha.livre[trilha.cel(p.x + cx * s * 1.1, p.z + cz * s * 1.1)]; if (trocaLado < 0) { lado = -lado; trocaLado = ale(.6, 1.6); } if (!cabe(lado)) { lado = -lado; trocaLado = ale(.6, 1.3); } const perto = dist < 5 ? -.6 : dist > 13 ? .5 : 0; x = cx * lado + sin(para) * perto; z = cz * lado + cos(para) * perto; const q = hypot(x, z) || 1; x /= q; z /= q; v = cabe(lado) ? 3 : 0; if (v && !trilha.livre[trilha.cel(p.x + x * .9, p.z + z * .9)]) { x = cx * lado; z = cz * lado; } }
      if (v > 1) { preso += dt; if (hypot(p.x - ax, p.z - az) > .45) { preso = 0; ax = p.x; az = p.z; } if (preso > .9) { preso = 0; refaz = 0; destino = null; lado = -lado; a.salta(); if (random() < .4) muda('recua'); } } else preso = 0;
      // ---- rajadas: em quem ele vê, ou na parede de gelo que tapou o alvo de perto ----
      let quebra = false; if (!ve && alvo && dist < 14) { o.set(p.x, p.y + 1.4, p.z); d.set(P.x, P.y + 1.1, P.z).sub(o); const l = d.length(); d.divideScalar(l || 1); quebra = mundo.raio(o, d, l, .02) < l - .1 && !!mundo.pego?.gelo; }
      if (ve && via <= 0 || quebra) { if (rajada > 0) { rajada -= dt; if (rajada <= 0) pausa = ale(...BOTS.pausa); } else if ((pausa -= dt) <= 0) rajada = ale(...BOTS.rajada); } else rajada = 0;
      c.tiro = rajada > 0 && !B.recarga; { const F = B.ficha[slotA()]; if (F?.modo === 'um' && c.tiro && (dedoT -= dt) <= 0) { B.dedo = false; dedoT = max(.26, F.cad * 1.5); } } /* arma de um tiro por toque: ele também solta o dedo */ c.mira = !B.semFuzil && (c.tiro || ve && (faz === 'agacha' || faz === 'lado')); c.agachado = faz === 'agacha' && ve; if ((pulo -= dt) < 0) { pulo = ale(4, 10); if (v > 4) a.salta(); }
      const quer = c.mira || c.tiro ? para : v ? atan2(x, z) : para; c.olha += max(-7 * dt, min(7 * dt, volta(quer - c.olha))); c.olhaMira = c.olha; c.x = x; c.z = z; c.v = c.agachado ? 0 : v; if (P) c.alvo.set(P.x + erroX, P.y + alt(alvo) - .05 + erroY, P.z + erroX); else c.alvo.set(p.x + sin(c.olha) * 12, p.y + 1.35, p.z + cos(c.olha) * 12);
      a.vida = max(0, a.vida);
    };
    const enxerga = q => { o.set(p.x, p.y + 1.5 - .5 * B.agacha, p.z); d.set(q.B.pos.x, q.B.pos.y + alt(q), q.B.pos.z).sub(o); const l = d.length(); d.divideScalar(l || 1); return mundo.raio(o, d, l, .02) >= l - .08; };
    if (B.alvo !== slotA() && !a.caido) B.usar(slotA()); a.nasce = nasce;
  };
  const euQ = () => ({ peer: amigos.meu || 'eu', B: jogador, morto: duelo.morto, caido: duelo.caido, vezes: duelo.vezes, escudo: duelo.escudo > 0, time: duelo.time }), todos = () => [euQ(), ...amigos.lista.map(a => ({ peer: a.peer, B: a.B, morto: a.morto, caido: a.caido, vezes: a.vezes, escudo: a.escudo, time: a.time, bot: a.bot ? a : null }))], inimigos = t => todos().filter(q => q.time !== t);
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
    for (const p of ps) { const q = p.presence; if (p.sameTab || !q || q.pa !== pa) continue; for (let i = 0; i < 8; i++) { const j = q['y' + LETRAS[i]], z = q['z' + LETRAS[i]]; if (!Array.isArray(z) || !Array.isArray(j)) continue; const M = lembra(i); for (const [k, x] of lista(z[1])) M.d.set(k, max(M.d.get(k) || 0, x)); for (const [k, x, y] of lista(z[2])) if (x > (M.m.get(k)?.[0] || 0)) M.m.set(k, [x, Number.isFinite(y) ? y : 0]); for (const [k, x, y] of lista(z[5])) if (x > (M.u.get(k)?.[0] || 0)) M.u.set(k, [x, Number.isFinite(y) ? y : 0]); if (inteiro(z[3])) M.f = max(M.f, z[3]); if (p.peer !== dono) continue; eu.vazio = false; mais.push({ peer: id(i), kind: p.kind, bot: true, slot: i, presence: { j, v: z[0], d: z[1], m: z[2], f: z[3], e: i > 3 ? 1 : 0, n: typeof z[7] === 'string' ? z[7] : NOMES_BOT[i], k: z[8], de: typeof z[9] === 'string' ? z[9] : '', w: Array.isArray(z[4]) ? z[4] : [z[4], -1, -1], u: z[5], l: z[6], pa } }); } }
    return [...ps, ...mais];
  };
  amigos.fica = a => a.bot && (a.cabeca || eu.vazio && agora() - a.quando < FRESCO + 1500); // trocando de dono: segura os bots no lugar um instante

  // ---------- partida ----------
  eu.comeca = (numero, porTime) => { eu.para(); pa = numero; n = porTime; tempo = 0; falta = [0, 0]; };
  eu.para = () => { saiu.clear(); if (pa) usados.size || amigos.manda({ db: null }); pa = 0; posse = 0; eu.dono = false; mem.clear(); if (usados.size) { const x = { db: null }; for (const i of usados) x['y' + LETRAS[i]] = x['z' + LETRAS[i]] = null; amigos.manda(x); usados.clear(); } };
  // quem saiu no meio: guarda como ele estava. Voltou: esquece
  eu.alguemSaiu = a => { if (!pa || a.bot || !amigos.aberto || amigos.estado !== 'dentro' || a.dados?.pa !== pa || RR()?.acabou()) return; const p = a.B.pos, k = a.dados; saiu.set(a.peer, { peer: a.peer, time: a.time, nome: a.nome || 'Jogador', k: k.k, w: Array.isArray(k.w) ? k.w : [-2, -2, -1], f: inteiro(k.f) ? k.f : 0, x: p.x, z: p.z, vira: a.B.vira, vida: a.vida, morto: a.morto || a.caido, n: RR()?.n || 0, t: 0 }); eu.aoSair?.(a.nome || 'Jogador'); };
  eu.alguemVoltou = a => { if (!a.bot && saiu.delete(a.peer)) eu.aoVoltar?.(a.nome || 'Jogador'); };
  const nasceBot = (i, r) => { const M = lembra(i), t = i > 3 ? 1 : 0, w = armaDe(i), R = RR(), l = BASE[t], [x, z] = trilha.ponto(trilha.perto(...l[i % 4])), v = atan2(-x, -z), a = amigos.cria({ peer: id(i), bot: true, slot: i, presence: { j: [++conta, n2(x), 0, n2(z), 0, 0, 0, 0, 0, n2(v), 0, 1, 0, 0, 1, 0, n2(v), 0], v: [DUELO.vida, 0, R ? 0 : 1, R?.n || 0, 0, 1], d: [], m: [], f: M.f, e: t, n: r ? r.nome : NOMES_BOT[i], ...(r ? { k: r.k, de: r.peer } : {}), w: r ? r.w : w, pa } }); if (a && r) { M.f = max(M.f, r.f); cabeca(a, i); a.nasce(); a.dados = { ...a.dados, w: r.w, f: M.f }; a.B.semFuzil = !(r.w[0] >= 0); a.B.comecarCom(a.B.semFuzil ? 'pistola' : 'fuzil'); if (R && R.n === r.n && R.fase >= 1) { const [x, z] = trilha.ponto(trilha.perto(r.x, r.z)); a.B.colocar(x, z, r.vira); a.cmd.olha = r.vira; a.rn = R.n; if (r.morto) { a.morto = true; a.vida = 0; } else a.vida = max(1, r.vida); } else if (R?.fase >= 2) { a.morto = true; a.vida = 0; } else if (R) a.rn = 0; return; } if (a) { cabeca(a, i); a.nasce(); if (R?.fase >= 2) { a.morto = true; a.vida = 0; } else if (R) a.rn = 0; } }; // entrou no meio do round: espera o próximo
  eu.passo = dt => {
    if (!pa) return; tempo += dt; confere(); if (!eu.dono) return;
    // o lugar de quem saiu; quem voltou pega o lugar de volta
    { const aqui = humanos(), nossos = amigos.lista.filter(a => a.bot && a.dados?.de); for (const a of nossos) { const de = a.dados.de; if (aqui.some(h => h.peer === de)) { amigos.tira(a); saiu.delete(de); } } for (const r of saiu.values()) { if (aqui.some(h => h.peer === r.peer) || nossos.some(a => a.dados.de === r.peer) || (r.t += dt) < 2) continue; for (let i = r.time * 4; i < r.time * 4 + 4; i++) if (!amigos.lista.some(a => a.slot === i && a.bot)) { nasceBot(i, r); break; } } }
    // completa as vagas; quando chega gente de verdade, um bot do time sai
    const gente = [0, 0]; gente[duelo.time]++; for (const a of humanos()) gente[a.time]++;
    for (const t of [0, 1]) { const l = amigos.lista.filter(a => a.bot && a.time === t && !a.dados?.de).sort((a, b) => a.slot - b.slot), quer = eu.ligado ? max(0, n - gente[t]) : 0; if (l.length > quer) { amigos.tira(l.at(-1)); falta[t] = 0; } else if (l.length < quer) { falta[t] += dt; if (tempo < ESPERA + 1.5 || falta[t] > 2.5) { for (let i = t * 4; i < t * 4 + 4; i++) if (!l.some(a => a.slot === i)) { nasceBot(i); break; } if (l.length + 1 >= quer) falta[t] = 0; } } else falta[t] = 0; }
  };
  // vai junto com o meu recado: y = onde ele está e o que faz, z = vida, dano que deu, quem o derrubou, abates e arma
  eu.manda = () => {
    if (!pa) return {}; const x = { db: posse || null }; if (eu.dono) for (const a of amigos.lista) if (a.cabeca) usados.add(a.slot);
    for (const i of usados) { const a = eu.dono && amigos.lista.find(a => a.cabeca && a.slot === i), y = 'y' + LETRAS[i], z = 'z' + LETRAS[i]; if (!a) { x[y] = x[z] = null; continue; } const { B, cmd: c } = a, M = lembra(i), p = B.pos;
      x[y] = [++conta, n2(p.x), n2(p.y), n2(p.z), n2(B.vel.x), n2(B.vel.z), n2(c.x), n2(c.z), n2(c.v), n2(c.olha % (2 * PI)), (c.agachado ? 1 : 0) | (c.mira ? 2 : 0) | (c.tiro || a.tirosM !== B.tiros ? 4 : 0) | (B.voando ? 8 : 0) | (B.recarga ? 16 : 0) | (B.naJanela ? 32 : 0), max(0, ['', 'fuzil', 'pistola'].indexOf(B.alvo)), a.pulosB, n2(c.alvo.x), n2(c.alvo.y), n2(c.alvo.z), n2(B.vira % (2 * PI)), B.tiros % 1000]; a.tirosM = B.tiros;
      const tres = m => [...m].map(([k, [q, w]]) => [k, q, w]), pres = { v: [Math.ceil(a.vida), a.morto ? 1 : a.caido ? 2 : 0, a.escudo ? 1 : 0, RR()?.n || 0, a.vezes, 1], d: [...M.d], m: tres(M.m), u: tres(M.u), l: a.ajuda ? [a.ajuda[0], round(a.ajuda[1] * 20) / 20, a.ajuda[2]] : 0, f: M.f }; x[z] = [pres.v, pres.d, pres.m, pres.f, a.dados.w, pres.u, pres.l, ...(a.dados.de ? [a.nome, a.dados.k, a.dados.de] : [])]; a.dados = { ...a.dados, ...pres }; }
    return x;
  };
  return eu;
}
