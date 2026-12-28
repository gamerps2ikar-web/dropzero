// Contra: quando tem outra pessoa na sala, os tiros valem. Cada um tem 200 de vida.
// Quem atira confere no próprio celular se acertou e manda "quanto já tirei de cada um"; quem leva desconta da própria vida e diz quem o eliminou.
// São sempre totais, e não "acertei agora": se uma mensagem se perder, a próxima acerta a conta. O que chega é conferido.
import { criarPing } from './ping.js';
const T = window.THREE, { min, max, abs, PI, sin } = Math, $ = id => document.getElementById(id);
// ---- o que mexer para eliminar mais rápido ou mais devagar ----
export const DUELO = { vida: 200, dano: { fuzil: { cabeca: 50, corpo: 20, membro: 14 }, pistola: { cabeca: 60, corpo: 24, membro: 16 } }, volta: 3, escudo: 2, espera: 8, cura: 0,
  caido: 100, sangra: 3.3, trava: .5, levanta: 3.5, volta1: 80 }; // caído (2x2 em diante): vida que ele tem no chão, quanto perde por segundo, segundos sem levar dano logo que cai, segundos para levantar, e com quanta vida ele levanta // volta, escudo e espera em segundos; cura sozinha por segundo, depois de "espera" sem levar tiro (0: só cura com kit médico e inalador)
const PARTES = [['cabeca', 'cabeca', 'cabeca', .135, .10, .20] /* do queixo ao topo, do tamanho da cabeça que aparece; o pescoço vale corpo */, ['corpo', 'quadril', 'pescoco', .20]]; for (const s of 'ED') PARTES.push(['membro', 'coxa' + s, 'canela' + s, .11], ['membro', 'canela' + s, 'pe' + s, .09], ['membro', 'braco' + s, 'ante' + s, .08], ['membro', 'ante' + s, 'mao' + s, .07]);

// cai para trás com os joelhos dobrando; k de 0 (em pé) a 1 (no chão)
export const tomba = (b, k) => { const r = b.raiz, q = k * k * (3 - 2 * k); if (r.rotation.order !== 'YXZ') r.rotation.order = 'YXZ'; r.rotation.x = -1.48 * q; r.position.y += .17 * q; };
export const CAIDO = c => ({ ...c, x: 0, z: 0, v: 0, agachado: true, mira: false, tiro: false });
const RASTEJA = c => ({ ...c, v: c.v > .05 ? .85 : 0, olha: c.v > .05 ? undefined : c.olha, agachado: true, mira: false, tiro: false }); // caído ele engatinha virado para onde vai
// a: quem está jogando (morto, caido); B: o boneco dele. Devolve o que ele pode fazer e quanto do tombo já foi
export const noChao = (a, B, b, c, dt, anda) => { if (a.caido) a.eraCaido = true; else if (!a.morto) a.eraCaido = false; B.caidoQ = !!(a.caido || a.morto && a.eraCaido); B.deitaQ = !!(a.morto && a.eraCaido); anda(dt, a.morto || a.caido && a.socorro ? CAIDO(c) : a.caido ? RASTEJA(c) : c); a.cai = a.morto && !a.eraCaido ? min(1, (a.cai || 0) + dt / .55) : 0; if (a.cai || b.raiz.rotation.x) tomba(b, a.cai); };

export function criarDuelo({ cena, b, jogador: B, amigos, nascer, remedios, gelo }) {
  const eu = { equipe: null, time: 0, pontos: [0, 0], cheia: DUELO.vida, // equipe: { meta } nos modos de time
    abates: 0, vida: DUELO.vida, morto: false, caido: false, vezes: 0, socorro: 0, atraso: false, rounds: null, escudo: 0, fiz: 0, levei: 0, ativo: false }, dano = new Map(), quem = new Map(), derruba = new Map(), lido = new Map(), golpes = new Map(), o = new T.Vector3(), d = new T.Vector3(), a = new T.Vector3(), c = new T.Vector3(), u = new T.Vector3(), w = new T.Vector3(), fim = new T.Vector3();
  const ping = eu.ping = criarPing(amigos), horas = new Map(), ignora = new Map(), visto = new Map(), vivi = new Map(); let pend = null, queda = null, nQueda = 0; // horas: quando saiu cada tiro meu que pegou; pend: zerei a vida e estou conferindo se quem me acertou já não tinha morrido antes; queda: [quem me zerou, número, hora do tiro no relógio dele, diferença dos relógios, 1 se morri mesmo]; vivi: de quem já recebi todos os tiros e continuo de pé (ele não precisa esperar mais)
  let volta = 0, sem = 99, trava = 0, algoz = null, guardei = '', tRecado = 0, tDano = 0, placar = '';
  const barra = $('vida'), caixa = $('duelo'), recado = $('recado'), acerto = $('acerto'), sangue = $('dano'), fala = (t, s) => { recado.textContent = t; tRecado = s; };

  // risco do tiro, só para ver de onde vem
  const riscos = []; { const g = new T.BoxGeometry(.014, .014, 1).translate(0, 0, .5), m = new T.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: .8, depthWrite: false }); for (let i = 0; i < 8; i++) { const r = new T.Mesh(g, m); r.visible = false; r.t = 0; r.frustumCulled = false; cena.s.add(r); riscos.push(r); } } let ri = 0;
  const risca = (B2, ate) => { const r = riscos[ri = (ri + 1) % 8], f = B2.atual === 'fuzil', g = f ? B2.arma : B2.pistola, [by, bz] = g.userData.boca || [.026, f ? .56 : .16]; g.updateWorldMatrix(true, false); r.position.set(0, by, bz).applyMatrix4(g.matrixWorld); r.scale.z = max(.1, r.position.distanceTo(ate)); r.lookAt(ate); r.visible = true; r.t = .05; };

  // raio (o, d) contra um pedaço do corpo (de a até c, grosso r): devolve a distância até ele ou -1
  const pega = r => { u.subVectors(c, a); w.subVectors(o, a); const A = u.dot(u), B1 = u.dot(d), C = u.dot(w), D = d.dot(w), n = A - B1 * B1; let s = n > 1e-6 ? (C - B1 * D) / n : 0; s = min(1, max(0, s)); const t = B1 * s - D; if (t < 0) return -1; const x = w.x + d.x * t - u.x * s, y = w.y + d.y * t - u.y * s, z = w.z + d.z * t - u.z * s; return x * x + y * y + z * z < r * r ? t : -1; };
  // eu.treino: boneco de treino (não perde vida, só mostra quanto tiraria); eu.aoAcertar(dano, parte)
  { let r = null; Object.defineProperty(eu, 'rounds', { get: () => eu.br ? null : r, set: x => { r = x; } }); } // no Battle Royale não tem round
  // eu.br: regras do Battle Royale { vale, protege(alvo, dano, parte), morreu(de), passo(real) }
  const alvos = () => eu.treino ? [eu.treino] : eu.br && !eu.br.vale ? [] : eu.ativo && !eu.morto && !eu.caido && !pend && (!eu.rounds || eu.rounds.vale) ? amigos.lista.filter(q => !q.aliado) : [], ve = l => cena.mundo.raio(a, u, l, .01);
  // cada bala que pega mostra o próprio dano ao lado da mira, vermelho na cabeça e amarelo no resto do corpo. A doze mostra um número para cada chumbo, todos juntinhos; nas outras armas um tiro vai entrando do lado do outro
  const ONDE = [[22, -25], [43, -18], [24, -8], [46, -1], [22, 9], [44, 16], [65, -10], [66, 8]], FILA = [[22, -28], [58, -21], [22, -9], [58, -2], [22, 10], [58, 17], [22, 29], [58, 36]], caixaC = document.createElement('div'), numeros = []; caixaC.id = 'chumbos'; caixaC.setAttribute('aria-hidden', 'true'); acerto.after(caixaC); let vezN = 0, eraDoze = false;
  const apaga = i => numeros.splice(i, 1)[0].e.remove(), mostra = (l, doze) => { if (doze || eraDoze || !numeros.length) { while (numeros.length) apaga(0); vezN = 0; } eraDoze = !!doze; l.forEach(([x, parte], i) => { const s = doze ? i : vezN++ % 8, velho = numeros.findIndex(n => n.s === s), e = document.createElement('b'), [X, Y] = (doze ? ONDE : FILA)[s % 8]; if (velho >= 0) apaga(velho); e.textContent = x; if (parte === 'cabeca') e.className = 'capa'; e.style.cssText = `left:${X}px;top:${Y}px;animation-delay:${doze ? i * 22 : 0}ms`; caixaC.append(e); numeros.push({ e, s, t: .75 }); }); };
  const conta = (alvo, x, parte, doze) => { if (!alvo || alvo.escudo || !(x >= .5)) return 0; if (eu.br) x = eu.br.protege(alvo, x, parte); x = Math.round(x); if (alvo !== eu.treino) { const n = (dano.get(alvo.peer) || 0) + x, g = golpes.get(alvo.peer) || []; dano.set(alvo.peer, n); g.push([n, parte]); golpes.set(alvo.peer, g.slice(-24)); const h = horas.get(alvo.peer) || []; h.push([n, ping.agora()]); horas.set(alvo.peer, h.slice(-4)); } acerto.textContent = x; acerto.classList.toggle('capa', parte === 'cabeca'); /* não aparece: serve para o som */ if (!doze) mostra([[x, parte]]); eu.ultimo = parte; eu.aoAcertar?.(x, parte); if (alvo === eu.treino && alvo.leva?.(x)) { eu.abates++; abate(parte === 'cabeca'); } return x; };
  // letreiro de quem derrubou: HEADSHOT se o tiro que matou foi na cabeça, ABATE se foi no corpo
  const letra = $('abate'); let tAbate = 0; const abate = (capa, nome = '', caiu = false) => { if (!letra) return; letra.hidden = false; letra.className = capa ? 'capa' : ''; letra.firstElementChild.textContent = capa ? 'HEADSHOT' : caiu ? 'DERRUBOU' : 'ABATE'; letra.lastElementChild.textContent = nome; letra.style.animation = 'none'; void letra.offsetWidth; letra.style.animation = ''; tAbate = 1.7; eu.aoAbater?.(capa); };
  const golpeia = F => { let m = null, n = 1e9; const cam = cena.cam; cam.getWorldDirection(d); d.y = 0; d.normalize(); for (const q of alvos()) { if (q.morto) continue; u.subVectors(q.B.pos, B.pos); const y = abs(u.y); u.y = 0; const l = u.length(); if (l > F.alcance + .3 || y > 1.4 || l > .5 && u.dot(d) / l < .55 || l >= n) continue; a.copy(B.pos); a.y += 1.1; u.divideScalar(l || 1); if (ve(l) < l - .3) continue; n = l; m = q; } if (m) return conta(m, F.dano, 'corpo'); a.copy(B.pos); a.y += 1.1; u.copy(d); if (ve(F.alcance + .3) < F.alcance + .3 && cena.mundo.pego?.gelo) gelo?.leva(cena.mundo.pego.gelo, F.dano); }; // corpo a corpo: pega quem está na frente e perto
  const atira = arma => {
    if (arma === 'gelo') return remedios?.joga();
    if (!eu.treino && (!eu.ativo || eu.morto || eu.caido)) return; const F = B.ficha[arma], cam = cena.cam; cam.updateMatrixWorld(); if (arma === 'faca') return golpeia(F);
    const lista = alvos().filter(q => !q.morto), soma = new Map(), cada = [], n = F.balas || 1, solta = (F.balas ? F.abre : F.semMira && cena.perto < .5 ? F.semMira : 0) || 0; for (const q of lista) q.b.raiz.updateMatrixWorld(true);
    // a doze abre a partir dele, não da câmera (que fica lá atrás): de perto os chumbos vão quase juntos, e certeiro na cabeça mata
    let junta = 1; if (F.balas) { cam.getWorldDirection(d); const eu1 = c.copy(B.pos).sub(cam.position).dot(d); let foco = 90; for (const q of lista) { c.copy(q.B.pos).sub(cam.position); c.y += 1; const k = c.dot(d); if (k > eu1 && k < foco && c.lengthSq() - k * k < 2) foco = k; } junta = min(1, max(.3, (foco - eu1) / foco)); }
    for (let i = 0; i < n; i++) {
      o.copy(cam.position); cam.getWorldDirection(d); if (solta) { const r = solta * junta * Math.sqrt(Math.random()), g = Math.random() * 2 * PI; u.set(1, 0, 0).applyQuaternion(cam.quaternion); w.set(0, 1, 0).applyQuaternion(cam.quaternion); d.addScaledVector(u, r * Math.cos(g)).addScaledVector(w, r * sin(g)).normalize(); }
      let bloco = null; const parede = cena.mundo.visada(o, d, 90, B.pos), pego = cena.mundo.pego, eu0 = c.copy(B.pos).sub(o).dot(d) - .2; let t = parede, alvo = null, parte = '';
      for (const q of lista) { let m = 1e9, p = '', tronco = false; for (const [nome, x, y, r, y0 = 0, y1 = 0] of PARTES) { a.set(0, y0, 0).applyMatrix4(q.b.O[x].matrixWorld); c.set(0, y1, 0).applyMatrix4(q.b.O[y].matrixWorld); const k = pega(nome === 'cabeca' && F.balas ? r + .035 : r); /* na doze o chumbo que raspa na cabeça também conta: certeira ela mata na hora */ if (nome === 'corpo' && k > eu0 && k < 1e3) tronco = true; if (k > eu0 && (k < m - (p === 'cabeca' ? .35 : 0) || nome === 'cabeca' && k < m + .35)) { m = k; p = nome; } } if (p === 'membro' && tronco) p = 'corpo'; /* braço na frente do peito: vale o peito */ if (m < t) { t = m; alvo = q; parte = p; } }
      fim.copy(o).addScaledVector(d, t); // e a arma também precisa enxergar o ponto: não vale tiro por cima do muro só porque a câmera vê
      b.O.cabeca.getWorldPosition(a); u.subVectors(fim, a); const l = u.length(); u.divideScalar(l || 1); const livre = ve(l); if (livre < l - .25) { bloco = cena.mundo.pego; alvo = null; fim.copy(a).addScaledVector(u, livre); } else if (!alvo) bloco = pego; if (i < 5) risca(B, fim);
      const [p0, p1] = F.longe || [1e3, 1e4], k = 1 - .55 * min(1, max(0, (l - p0) / (p1 - p0))); if (!alvo) { if (bloco?.gelo) gelo?.leva(bloco.gelo, (F.muro || F.dano || DUELO.dano[arma]?.corpo || 0) * k); continue; } let x = F.dano ? F.dano * (parte === 'cabeca' ? F.capa || 2.5 : parte === 'membro' ? .7 : 1) * k : DUELO.dano[arma]?.[parte] || 0, z = soma.get(alvo) || [0, '']; if (F.balas) { x = Math.max(1, Math.round(x)); if (!alvo.escudo) cada.push([x, parte, alvo]); } z[0] += x; if (z[1] !== 'cabeca') z[1] = parte; soma.set(alvo, z);
    }
    for (const [q, [x, parte]] of soma) { const k = conta(q, x, parte, !!F.balas) / x; for (const c of cada) if (c[2] === q) c[0] = max(1, Math.round(c[0] * k)); /* com colete ou capacete cada chumbo mostra o que tirou de verdade */ } if (cada.length) mostra(cada, true);
  };
  const antes = B.aoAtirar; B.aoAtirar = q => { atira(q); antes?.(q); };
  amigos.aoAtirar = (q, arma) => { if (eu.ativo && arma !== 'faca' && arma !== 'gelo') { a.copy(q.B.pos); a.y += 1.35; u.subVectors(q.cmd.alvo, a).normalize(); fim.copy(a).addScaledVector(u, cena.mundo.raio(a, u, 60, .01)); risca(q.B, fim); } };

  // caído: não anda, não atira, não pula
  const anda = B.atualizar.bind(B), pula = B.pular; B.pular = () => { if (!eu.morto && !eu.caido && !eu.rounds?.ajuda) pula(); };
  for (const f of ['usar', 'alternar', 'recarregar']) { const g = B[f].bind(B); B[f] = q => eu.caido || eu.morto && f !== 'usar' ? false : g(q); } // no chão ele não pega arma
  eu.segura = c => c; B.atualizar = (dt, cmd) => noChao(eu, B, b, eu.segura(remedios ? remedios.freia(cmd) : cmd), dt, anda);

  const emPe = () => amigos.lista.some(q => q.aliado && !q.morto && !q.caido), soma1 = (M, de, d) => { if (de) M.set(de, [(M.get(de)?.[0] || 0) + 1, d]); };
  const morre = (de, d) => { eu.vida = 0; eu.morto = true; eu.caido = false; eu.socorro = 0; volta = DUELO.volta; eu.levei++; soma1(quem, de, d); algoz = null; eu.br?.morreu(de); };
  eu.fere = x => { if (eu.morto || pend || !(x > 0)) return; eu.vida -= x; sem = 0; tDano = max(tDano, .25); eu.aoQueimar?.(); if (eu.vida <= 0) morre('', 0); }; // a zona do Battle Royale // d: em que ponto do dano ele morreu (0: sangrou até morrer)
  // a hora do tiro dele que me zerou: o primeiro que já passava da vida que eu tinha
  const horaDe = (q, antes, tinha) => { const l = Array.isArray(q.dados?.ct) ? q.dados.ct.find(e => Array.isArray(e) && e[0] === amigos.meu) : null; let t = null; if (l) for (let i = 1; i + 1 < l.length && i < 9; i += 2) if (Number.isFinite(l[i]) && Number.isFinite(l[i + 1])) { t = l[i + 1]; if (l[i] - antes >= tinha) break; } return t; };
  // dois se acertando juntos: em vez de cair na hora, espera a notícia dele (o tempo do ping) e só um cai. Se eu não acertei ele agora há pouco, não tem o que esperar
  const confere = (x, q, tinha, d, antes) => {
    const agora = ping.agora(), bot = !!(q.cabeca || q.bot); if (bot && (q.morto || q.caido)) { eu.vida = tinha; return true; } // o robô já tinha caído
    queda = [q.peer, ++nQueda, bot ? null : horaDe(q, antes, tinha), ping.off(q.peer), 0]; const h = horas.get(q.peer)?.at(-1), ate = q.cabeca || !h ? 0 : h[1] + ping.espera(bot ? q.peer.split(':')[0] : q.peer, bot); if (ate <= agora) { queda[4] = 1; return false; }
    pend = { peer: q.peer, bot, tinha, d, ate, mais: [] }; eu.vida = 0; remedios?.para(); return true; };
  const resolve = () => {
    const p = pend, q = amigos.lista.find(a => a.peer === p.peer), c = q?.dados?.cq, vive = () => { pend = null; ignora.set(p.peer, ping.agora() + 1200); eu.vida = p.tinha; for (const [x, de] of p.mais) if (!pend && !eu.morto && !eu.caido) leva(x, de); }, cai = () => { pend = null; queda[4] = 1; if (q) zerou(q, p.d); else morre(p.peer, p.d); };
    if (!q || eu.rounds && !eu.rounds.vale || eu.br && !eu.br.vale) return vive(); if (p.bot) return q.morto || q.caido ? vive() : ping.agora() >= p.ate ? cai() : 0;
    if (Array.isArray(c) && c[0] === amigos.meu && Number.isInteger(c[1]) && c[1] > (visto.get(p.peer) || 0)) { visto.set(p.peer, c[1]); return c[4] === 1 || !ping.elePrimeiro(queda[2], queda[3], c[2], c[3], p.peer) ? vive() : cai(); }
    if (ping.agora() >= p.ate || Array.isArray(q.dados.ca) && q.dados.ca.some(e => Array.isArray(e) && e[0] === amigos.meu && e[1] === queda[1])) cai(); };
  const leva = (x, q) => {
    if (pend) { if (q.peer !== pend.peer && !eu.escudo) pend.mais.push([x, q]); return; } const tinha = eu.vida;
    if (eu.morto || eu.escudo > 0 || eu.br && !eu.br.vale || eu.rounds && !eu.rounds.vale || eu.caido && trava > 0) return; eu.vida -= x; sem = 0; tDano = .5; eu.aoLevar?.(x); eu.br?.levou(x, q); navigator.vibrate?.(30); if (eu.vida > 0) return; const d = lido.get(q.peer)?.d || 0;
    if (!eu.caido && confere(x, q, tinha, d, d - x)) return; zerou(q, d); };
  const zerou = (q, d) => {
    if (eu.caido) return morre(algoz || q.peer, !algoz || algoz === q.peer ? d : 0); // finalizado: o abate é de quem derrubou
    if (eu.rounds && emPe()) { eu.caido = true; eu.vida = DUELO.caido; eu.vezes++; eu.socorro = 0; trava = DUELO.trava; algoz = q.peer; soma1(derruba, q.peer, d); guardei = B.alvo === 'gelo' ? B.antes : B.alvo || B.antes; remedios?.para(); B.golpe = null; B.comecarCom(''); return; }
    morre(q.peer, d); };
  eu.levantou = () => { if (!eu.caido) return; eu.caido = false; eu.vida = DUELO.volta1; eu.escudo = 1; eu.socorro = 0; algoz = null; sem = 99; B.usar(guardei || 'pistola'); };
  eu.fora = () => { pend = null; eu.morto = true; eu.caido = false; eu.vida = 0; eu.atraso = true; }; // chegou no meio do round: espera o próximo
  eu.renasce = () => { pend = null; eu.vida = DUELO.vida; eu.morto = eu.caido = eu.eraCaido = false; eu.escudo = DUELO.escudo; eu.socorro = 0; algoz = null; sem = 99; B.golpe = null; B.encher(); remedios?.renasce(); }; // volta sem mudar de lugar (quem escolhe o lugar é o br.js)
  eu.novoRound = () => { pend = null; ignora.clear(); eu.vida = DUELO.vida; eu.morto = eu.caido = eu.eraCaido = eu.atraso = false; eu.escudo = eu.socorro = 0; algoz = null; sem = 99; B.golpe = null; B.encher(); remedios?.zera(true); gelo?.zera(); };
  const total = (l, id) => { if (!Array.isArray(l)) return 0; for (const p of l.slice(0, 12)) if (Array.isArray(p) && p[0] === id && Number.isFinite(p[1])) return min(1e6, max(0, p[1])); return 0; };
  const nasce = () => { pend = null; eu.vida = DUELO.vida; eu.morto = false; eu.escudo = DUELO.escudo; sem = 99; B.encher(); remedios?.renasce(); nascer(); };
  const tiros2 = () => { const t = ping.agora(), l = []; for (const [p, h] of horas) { if (t - h.at(-1)[1] > 2500) { horas.delete(p); continue; } if (!p.includes(':')) l.push([p, ...h.flat()]); } return l.slice(-6); };
  amigos.extra = () => ({ ck: ping.manda(), cq: queda || 0, ct: tiros2(), ca: [...vivi].slice(-4), v: [Math.ceil(eu.vida), eu.morto ? 1 : eu.caido ? 2 : 0, eu.escudo > 0 ? 1 : 0, eu.rounds?.n || 0, eu.vezes, eu.rounds?.pronto ? 1 : 0], u: [...derruba].slice(-12).map(([p, [n, d]]) => [p, n, d]), d: [...dano].slice(-12), m: [...quem].slice(-12).map(([p, [n, d]]) => [p, n, d]), i: remedios?.ger, ...gelo?.manda(), f: eu.fiz, n: eu.nome || '' });

  eu.saida = () => ({ d: [...dano], m: [...quem].map(([p, [n, d]]) => [p, n, d]) }); // inteiro, para os bots comandados daqui
  eu.passo = real => {
    const l = amigos.lista, on = !!eu.equipe || !!eu.br || l.length > 0; if (on !== eu.ativo) { eu.ativo = on; caixa.hidden = !on; if (on) { eu.vida = DUELO.vida; if (!eu.rounds && !eu.br) { eu.escudo = DUELO.escudo; fala('Valendo!', 2.2); } } else { if (eu.morto) nasce(); eu.caido = false; eu.fiz = eu.levei = 0; eu.escudo = 0; if (!eu.rounds && !eu.br) fala('Seu inimigo saiu', 2.2); } }
    for (const q of l) { const p = q.dados; if (!p || !amigos.meu) continue; let k = lido.get(q.peer); if (!k) { lido.set(q.peer, k = { d: 0, m: 0, u: 0 }); if (Array.isArray(p.cq)) visto.set(q.peer, p.cq[1]); } if (!q.bot && !q.cabeca) ping.ouve(q); if (remedios && p.i) { remedios.ouve(p.i, !k.i); k.i = true; } const x = total(p.d, amigos.meu), m = total(p.m, amigos.meu), cd = total(p.u, amigos.meu), foi = (l, novo) => { const g = golpes.get(q.peer) || [], fim = l.find(e => Array.isArray(e) && e[0] === amigos.meu)?.[2], z = fim === 0 ? null : Number.isFinite(fim) && g.find(e => e[0] >= fim) || g[g.length - 1], capa = z?.[1] === 'cabeca', nome = q.nome || 'o inimigo'; abate(capa, novo ? capa ? `Derrubou ${nome}` : nome : `Eliminou ${nome}`, novo); }; if (cd > k.u) { k.u = cd; foi(p.u, true); } if (x > k.d) { const g = min(200, x - k.d); k.d = x; if (!(ping.agora() < ignora.get(q.peer))) leva(g, q); } if (Array.isArray(p.cq)) { const [de, n] = p.cq; if (!pend && n > (visto.get(q.peer) || 0)) visto.set(q.peer, n); if (de === amigos.meu && n > (vivi.get(q.peer) || 0) && !(queda?.[0] === q.peer && (pend || queda[4] === 1 && (eu.morto || eu.caido)))) { vivi.delete(q.peer); vivi.set(q.peer, n); } } if (m > k.m) { eu.fiz += min(3, m - k.m); k.m = m; foi(p.m, false); } }
    if (pend) resolve(); remedios?.passo(real, on || !!eu.treino); gelo?.passo(real);
    if (on || eu.treino) {
      if (eu.rounds) { trava -= real; if (eu.caido && eu.rounds.vale) { if (!eu.socorro) eu.vida -= DUELO.sangra * real; if (eu.vida <= 0 || !emPe()) morre(algoz, 0); } const t = eu.rounds.texto(); if (t) { recado.textContent = t; tRecado = .2; } }
      else if (eu.br) eu.br.passo(real);
      else if (eu.morto) { volta -= real; if (volta <= 0) { nasce(); fala('', 0); } else { recado.textContent = `Você foi eliminado. Volta em ${Math.ceil(volta)}`; tRecado = .2; } }
      eu.escudo = max(0, eu.escudo - real); sem += real; if (!eu.morto && !eu.caido && sem > DUELO.espera && eu.vida < DUELO.vida) eu.vida = min(DUELO.vida, eu.vida + DUELO.cura * real);
      const v = max(0, Math.ceil(eu.vida)), s = (eu.caido ? 'c' : '') + v + (!on ? '|' : l.length > 1 ? `|Eliminou ${eu.fiz} · Caiu ${eu.levei}` : `|Você ${eu.fiz} × ${eu.levei} ${l[0]?.nome || 'Inimigo'}`); if (s !== placar) { placar = s; barra.style.setProperty('--v', v / (eu.caido ? DUELO.caido : DUELO.vida)); barra.classList.toggle('pouca', v <= 60 || eu.caido); barra.classList.toggle('caida', eu.caido); barra.lastElementChild.textContent = v; $('placar').textContent = s.split('|')[1]; }
    }
    if (letra && !letra.hidden && (tAbate -= real) <= 0) letra.hidden = true; tRecado -= real; if (tRecado <= 0 && recado.textContent) recado.textContent = ''; if (numeros.length) { const y = cena.meio + 'px'; if (caixaC.style.top !== y) caixaC.style.top = y; for (let i = numeros.length; i--;) if ((numeros[i].t -= real) <= 0) apaga(i); }
    tDano -= real; const f = eu.morto ? (cena.assiste ? 0 : .8) : eu.caido ? max(.45, tDano * 1.6) : max(0, tDano) * 1.6; if (sangue.f !== f) { sangue.f = f; sangue.style.opacity = f.toFixed(2); } for (const r of riscos) if (r.visible && (r.t -= real) <= 0) r.visible = false;
  };
  // começo de partida. No treino ele começa machucado, para dar para experimentar o kit e o inalador
  eu.zera = treino => { pend = null; ignora.clear(); eu.vida = treino ? DUELO.vida / 2 : DUELO.vida; eu.abates = 0; eu.pontos = [0, 0]; eu.morto = eu.caido = eu.eraCaido = false; eu.vezes = 0; for (const M of [dano, quem, derruba, lido, golpes]) for (const k of [...M.keys()]) if (String(k).includes(':')) M.delete(k); /* bots são novos em cada partida */ tAbate = 0; if (letra) letra.hidden = true; remedios?.zera(); gelo?.zera(); placar = ''; }; eu.fala = fala; if (remedios) remedios.duelo = eu; return eu;
}
