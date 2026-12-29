// Partida por rounds: loja, contagem, luta e resultado. O time que ainda tem gente de pé quando o outro inteiro morre ganha o round.
// Um celular só é o juiz (o mesmo que comanda os bots). Os outros copiam o que ele diz, e a conta só anda para a frente: se ele sair, outro continua de onde parou.
// Aqui também fica o levantar o parceiro caído: quem levanta manda "quem" e "quanto falta"; quem está caído confere e levanta sozinho.
import { DUELO } from './duelo.js';
import { LADO } from './mapa.js';
import { sorteio } from './ilha.js';
import { sorteiaZona, andaZona, foraDaZona, criarMuro } from './zona.js';
const { hypot, abs, min, max } = Math, $ = id => document.getElementById(id), inteiro = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
// ---- o que mexer: segundos de cada parte ----
export const ROUNDS = { metas: [7, 12, 15], loja: 15, conta: 3, fim: 4, tempo: 180 }; // tempo: limite de um round; acabou, ganha quem tem mais gente viva
// a zona de cada round: o meio dela é sorteado, igual em todos os celulares. [segundos parada, segundos fechando, raio novo, dano por segundo]
export const ZONA = { espera: 0, comeco: LADO * 1.42, partes: [[25, 22, 36, 3], [16, 18, 21, 5], [14, 16, 10, 9], [12, 14, 0, 15]] };
export const LOJA = 0, CONTA = 1, LUTA = 2, FIM = 3;

export function criarRounds({ cena, jogador: B, cmd, amigos, duelo, bots, remedios, nascer }) {
  const eu = { ativo: false, n: 0, fase: LOJA, pts: [0, 0], meta: 7, t: 0, venceu: -1, vale: false, pronto: false, ajuda: null, de: '' }; let pa = 0, vaga = 0, juiz = 0, entrou = 0, tDec = 0, tMorto = 0, olha = null, dedo = false, zonas = null, tZona = 0; const muro = criarMuro(cena); eu.zona = null;
  duelo.rounds = eu; bots.rounds = eu; const idx = () => eu.n * 4 + eu.fase, gente = () => amigos.lista.filter(a => !a.bot);

  const comecaRound = () => { const morreu = duelo.morto; eu.ajuda = null; olha = cena.assiste = null; duelo.novoRound(); remedios?.sorteia(pa * 64 + eu.n); /* kits, inaladores e gelos em outros lugares a cada round */ nascer(vaga); zonas = sorteiaZona(sorteio(pa % 1e6 * 64 + 7), ZONA, { x: 0, z: 0 }, LADO, eu.n); tZona = 0; eu.aoRound?.(morreu); };
  const poe = (i, p0, p1, v, j) => { // vale para o juiz e para quem copia
    const n0 = eu.n, f0 = eu.fase, n = i >> 2, f = i & 3, t = duelo.time, dm = [p0, p1][t] - eu.pts[t], dd = [p0, p1][1 - t] - eu.pts[1 - t], tarde = f >= LUTA && (n !== n0 || f0 === LOJA && entrou < 3); juiz = j; eu.t = tDec = 0; eu.n = n; eu.fase = f; eu.venceu = v; eu.vale = f === LUTA; eu.pts = duelo.pontos = [p0, p1];
    if (dm > 0 || dd > 0 || f === FIM && v < 0) eu.aoPontos?.(max(0, dm), max(0, dd), f === FIM && v < 0 ? 1 : 0); if (n !== n0) { eu.pronto = false; if (f < LUTA) comecaRound(); } if (tarde) duelo.fora(); eu.aoFase?.(f); };

  eu.comeca = (numero, meta, minhaVaga) => { eu.ativo = true; pa = numero; vaga = minhaVaga; juiz = entrou = 0; eu.meta = meta; eu.n = 1; eu.fase = LOJA; eu.t = tDec = 0; eu.pts = duelo.pontos = [0, 0]; eu.venceu = -1; eu.vale = eu.pronto = false; duelo.morto = duelo.caido = false; comecaRound(); eu.aoFase?.(LOJA); };
  eu.para = () => { eu.ativo = eu.vale = false; eu.zona = null; eu.naZona = true; muro.visible = false; eu.ajuda = null; olha = cena.assiste = null; const e = $('bLevanta'); if (e) { e.hidden = true; e.dito = ''; } };
  eu.acabou = () => eu.ativo && eu.fase === FIM && max(...eu.pts) >= eu.meta;
  eu.resta = () => max(0, { [LOJA]: ROUNDS.loja, [CONTA]: ROUNDS.conta, [LUTA]: ROUNDS.tempo, [FIM]: ROUNDS.fim }[eu.fase] - eu.t);
  const levando = () => eu.ajuda ? [eu.ajuda.peer, Math.round(eu.ajuda.t * 20) / 20, eu.ajuda.vezes] : 0;
  eu.manda = () => eu.ativo ? { r: [pa, idx(), ...eu.pts, eu.venceu, juiz], l: levando() } : { r: null, l: levando() };

  // ---------- juiz ----------
  const lados = () => { const l = [[], []]; l[duelo.time].push({ morto: duelo.morto, caido: duelo.caido, vida: duelo.vida }); for (const a of amigos.lista) l[a.time].push(!a.bot && a.round < eu.n ? { vida: 200 } : a); return l; }; // quem ainda não avisou que está neste round conta como vivo
  const dePe = l => l.filter(q => !q.morto && !q.caido).length;
  const julga = real => {
    const vai = (f, p = eu.pts, v = -1) => poe((f === LOJA ? eu.n + 1 : eu.n) * 4 + f, p[0], p[1], v, amigos.t);
    if (eu.fase === LOJA) { if (eu.t >= ROUNDS.loja || eu.t > .4 && eu.pronto && gente().every(a => a.pronto && a.round === eu.n)) vai(CONTA); }
    else if (eu.fase === CONTA) { if (eu.t >= ROUNDS.conta) vai(LUTA); }
    else if (eu.fase === FIM) { if (eu.t >= ROUNDS.fim && !eu.acabou()) vai(LOJA); }
    else { const l = lados(), v = l.map(dePe), acabou = eu.t >= ROUNDS.tempo; if (!l[0].length || !l[1].length || v[0] && v[1] && !acabou) { tDec = 0; return; } if ((tDec += real) < .4) return; // espera um tiquinho: se os dois se acertaram juntos, dá empate
      const soma = l.map(q => q.reduce((s, a) => s + (a.morto || a.caido ? 0 : a.vida || 0), 0)), d = v[0] - v[1] || (acabou ? soma[0] - soma[1] : 0), g = d > 0 ? 0 : d < 0 ? 1 : -1, p = [...eu.pts]; if (g >= 0) p[g]++; vai(FIM, p, g); }
  };
  const copia = () => { for (const a of gente()) { const r = a.dados?.r; if (!Array.isArray(r) || r[0] !== pa || !inteiro(r[1], 4, 800) || !inteiro(r[2], 0, 30) || !inteiro(r[3], 0, 30) || !inteiro(r[4], -1, 1) || !Number.isFinite(r[5]) || r[2] + r[3] > r[1] >> 2) continue; const i = idx(); if (r[1] > i || r[1] === i && juiz && r[5] && r[5] < juiz && (r[2] !== eu.pts[0] || r[3] !== eu.pts[1])) poe(r[1], r[2], r[3], r[4], r[5]); } };

  // ---------- levantar o parceiro ----------
  const bot = $('bLevanta'), valeu = () => duelo.br ? duelo.br.vale && duelo.br.emEquipe() : eu.vale /* no Battle Royale em equipe também se levanta */, perto = () => { if (!valeu() || duelo.morto || duelo.caido) return null; let m = null, n = 1.9; for (const q of amigos.lista) if (q.aliado && q.caido && !q.morto && abs(q.B.pos.y - B.pos.y) < 1.2) { const l = hypot(q.B.pos.x - B.pos.x, q.B.pos.z - B.pos.z); if (l < n) { n = l; m = q; } } return m; };
  eu.levanta = () => { if (eu.ajuda) { eu.ajuda = null; return true; } const q = perto(); if (!q) return false; eu.ajuda = { peer: q.peer, nome: q.nome || 'parceiro', vezes: q.vezes || 0, t: 0, solto: false, fim: 0 }; remedios?.para(); return true; };
  if (bot) { let foi = false; bot.addEventListener('pointerdown', e => { if (e.button > 0) return; foi = true; eu.levanta(); }); bot.addEventListener('click', () => { if (foi) { foi = false; return; } eu.levanta(); }); }
  duelo.segura = c => eu.ajuda ? { ...c, v: 0, x: 0, z: 0, agachado: true, mira: false, tiro: false } : c; // levantando ele fica agachado ali; atirar ou andar de novo larga
  const socorre = real => {
    const a = eu.ajuda; if (a) { const q = amigos.lista.find(q => q.peer === a.peer), foi = !q || !q.caido || q.morto || q.vezes !== a.vezes; if (cmd.v < .1) a.solto = true; if (foi) { if (a.t >= 1 && q && !q.morto) remedios?.fala(`Você levantou ${a.nome}`); eu.ajuda = null; } else if (!valeu() || duelo.morto || duelo.caido || cmd.tiro || a.solto && cmd.v > .1 || hypot(q.B.pos.x - B.pos.x, q.B.pos.z - B.pos.z) > 2.6) eu.ajuda = null; else { a.t = min(1, a.t + real / DUELO.levanta); if (a.t >= 1 && (a.fim += real) > 3) eu.ajuda = null; } }
    let p = 0; eu.de = ''; if (duelo.caido) for (const q of amigos.lista) { if (!q.aliado || q.morto || q.caido) continue; const l = q.cabeca ? q.ajuda : q.dados?.l; if (Array.isArray(l) && l[0] === amigos.meu && l[2] === duelo.vezes && Number.isFinite(l[1]) && hypot(q.B.pos.x - B.pos.x, q.B.pos.z - B.pos.z) < 4 && l[1] >= p) { p = max(.01, l[1]); eu.de = q.nome || 'Seu parceiro'; } } duelo.socorro = p; if (p >= 1) duelo.levantou();
    if (bot) { const q = eu.ajuda ? null : perto(), t = eu.ajuda ? 'Parar' : q ? `Levantar ${q.nome || ''}`.trim() : ''; if (bot.dito !== t) { bot.dito = t; bot.hidden = !t; bot.lastElementChild.textContent = t; } }
  };

  // ---------- morto: fica telando um parceiro até o round acabar, com a câmera virada para onde ele olha; o botão de atirar passa para o próximo ----------
  const assiste = real => {
    if (!duelo.morto) { tMorto = 0; olha = cena.assiste = null; return; } tMorto += real; const l = amigos.lista.filter(a => a.aliado && !a.morto), toque = cmd.tiro && !dedo; dedo = cmd.tiro; if (tMorto < 1.5 || !l.length) { cena.assiste = null; return; }
    let i = l.indexOf(olha); if (i < 0) i = 0; else if (toque) i = (i + 1) % l.length; const novo = olha !== l[i] || !cena.assiste; olha = l[i]; cena.assiste = olha.B;
    const c = olha.cmd, p = olha.B.pos, k = novo ? 1 : 1 - Math.exp(-real / .10), g = c.olha - Math.PI - cena.giroY, y = max(-.35, min(.6, -Math.atan2(c.alvo.y - p.y - 1.5, max(3, hypot(c.alvo.x - p.x, c.alvo.z - p.z))))); if (Number.isFinite(g)) cena.giroY += Math.atan2(Math.sin(g), Math.cos(g)) * k; cena.giroX += ((olha.caido ? .09 : y) - cena.giroX) * k;
  };
  eu.texto = () => { // recado no meio da tela
    if (eu.fase === FIM) return ''; if (eu.fase === LOJA) return eu.pronto ? `Esperando os outros: ${Math.ceil(eu.resta())}` : ''; if (eu.fase === CONTA) return ''; if (duelo.morto) return cena.assiste ? `Telando ${olha?.nome || 'seu parceiro'}` : duelo.atraso ? 'Você entra no próximo round' : 'Você morreu. Volta no próximo round'; if (duelo.caido) return eu.de ? `${eu.de} está te levantando` : 'Você caiu! Espere um parceiro te levantar'; return ''; };

  const zona = real => { const Z = eu.zona = eu.fase === LUTA && zonas ? andaZona(ZONA, zonas, eu.t, eu.zona || {}) : null; muro.visible = !!Z; eu.naZona = true; if (!Z) return; muro.scale.set(max(.01, Z.r), 1, max(.01, Z.r)); muro.position.x = Z.x; muro.position.z = Z.z; muro.material.uniforms.t.value += real; const N = Z.prox;
    eu.naZona = duelo.morto || !foraDaZona(Z, B.pos); if (eu.naZona) tZona = 0; else if ((tZona += real) > .5) { duelo.fere(Z.dano * tZona); tZona = 0; } };
  eu.textoZona = () => { const Z = eu.zona, r = s => `${s / 60 | 0}:${String(Math.ceil(s) % 60).padStart(2, '0')}`; return !Z ? '' : Z.fecha ? Z.falta > 0 ? `Zona fechando ${r(Z.falta)}` : 'Zona final' : `Zona ${r(Z.falta)}`; };
  const avisaCaiu = () => { for (const q of amigos.lista) { const c = q.aliado && q.caido && !q.morto; if (c && !q.avisei) remedios?.fala(`${q.nome || 'Seu parceiro'} caiu! Chegue perto para levantar`); q.avisei = c; } };
  eu.passo = real => { if (duelo.br) { if (duelo.br.emEquipe()) { socorre(real); avisaCaiu(); } return; } if (!eu.ativo) return; eu.t += real; entrou += real; copia(); if (bots.dono) julga(real); zona(real); socorre(real); assiste(real); };
  return eu;
}
