// Jogar com amigos: quem está com a página aberta na mesma hora aparece no mapa. Cada celular manda o que o seu boneco está fazendo
// (andar, olhar, pular, mirar, atirar) e o outro celular repete os mesmos comandos em um boneco igual, corrigindo a posição aos poucos.
// O que chega de fora é só número: tudo é conferido antes de usar.
import { comRosto } from './roupa.js';
import { tinta } from './aparelho.js';
import { montar } from './boneco.js';
import { Boneco, COLDRE, CEU } from './movimento.js';
import { criarFuzil, criarPistola, criarColdre, criarClarao } from './arma.js';
import { LADO } from './mapa.js';
import { noChao } from './duelo.js';
import { criarGranada, REMEDIOS } from './remedios.js';
import { poeCura } from './cura.js';
import { GESTOS } from './gestos.js';
const T = window.THREE, { PI, hypot, min, max, abs, exp, round } = Math, ARMAS = ['', 'fuzil', 'pistola', 'faca', 'gelo'], CURAS = ['inala', 'kit']; // depois das armas vão as curas: quem ainda está na versão antiga vê a mão vazia
const n2 = v => round(v * 100) / 100, n3 = v => round(v * 1000) / 1000, lim = (v, a, b) => min(b, max(a, v)), preso = (v, a, b) => typeof v === 'number' && isFinite(v) ? lim(v, a, b) : null;

function criarCorpo(dados, cena) {
  const pele = comRosto(tinta({ vertexColors: true, color: '#8f959d', roughness: .62 })), claro = tinta({ color: '#c9ccd0', roughness: .5 }), escuro = tinta({ color: '#33363b', roughness: .5 });
  const b = montar(dados, pele), arma = criarFuzil(claro, escuro), pistola = criarPistola(claro, escuro), coldre = criarColdre(escuro); b.raiz.add(arma, pistola); coldre.casca.position.copy(COLDRE.p); coldre.casca.quaternion.copy(COLDRE.q); b.O.coxaD.add(coldre.casca, coldre.tiras); const casca = new T.Group(); /* casca: o que se esconde quando ele está longe do olho. Escondida, nem a conta dos ossos é feita */ casca.matrixAutoUpdate = false; casca.add(b.raiz); cena.s.add(casca); arma.userData.mira.ponto.visible = false;
  const B = new Boneco(b, arma, pistola, cena.mundo); b.raiz.add(B.gelo = criarGranada()); poeCura(B, b); const luzes = { fuzil: criarClarao(arma, .026, .522), pistola: criarClarao(pistola, .024, .137, pistola.children[0]) }; B.aoAtirar = q => luzes[q]?.brilha(); return { b, B, luzes, casca };
}

export function criarAmigos({ dados, cena, jogador, cmd, lugares, aoEntrar, aoSair }) {
  // area: o quadrado onde se joga (o mapa pequeno ou a ilha)
  // aoAtirar(quem), extra() e meu: usados pelo contra (duelo.js)
  const eu = { lista: [], estado: 'entrando', meu: null, gente: 1, motivo: '', aberto: true, area: { x: 0, z: 0, l: LADO - .85, y: 12 }, max: 3, noLobby: 99, t: 0, passa: null, meuTime: null, timeDe: null, ritmo: 0 }, livres = [], porPeer = new Map(), velhos = new Map(), chegada = Date.now(); let jaTiros = 0, sala = null; eu.t = chegada; let pulos = 0, conta = 0, tempo = 0, parado = 0, antes = '', escolheu = false, antesX = {}, cheio = 0; // passa(presença): quem entra no meu mapa; meuTime: 0 ou 1 nos modos de time (no Battle Royale em equipe, o número da equipe, e timeDe diz a de cada um)
  const prende = (p, dt = 0, ceu = false) => { const A = eu.area; if (A.segura) return A.segura(p, dt, ceu); p.x = lim(p.x, A.x - A.l, A.x + A.l); p.z = lim(p.z, A.z - A.l, A.z + A.l); };
  const pula = jogador.pular.bind(jogador); jogador.pular = () => { pulos++; pula(); };

  const le = j => { // confere o que chegou
    if (!Array.isArray(j) || j.length < 17) return null; const v = j.map((x, i) => preso(x, i === 0 || i === 12 ? 0 : -1e3, i === 0 || i === 12 ? 1e9 : 1e3)); if (v.slice(0, 17).includes(null)) return null;
    const A = eu.area, m = A.y > 50 ? 26 : 9; return { n: v[0], x: lim(v[1], A.x - A.l, A.x + A.l), y: lim(v[2], -1, A.y), z: lim(v[3], A.z - A.l, A.z + A.l), vx: lim(v[4], -m, m), vz: lim(v[5], -m, m), cx: lim(v[6], -1, 1), cz: lim(v[7], -1, 1), cv: lim(v[8], 0, 7), olha: v[9], f: v[10] | 0, arma: ARMAS[v[11] | 0] ?? '', cura: CURAS[(v[11] | 0) - ARMAS.length] || '', danca: (v[11] | 0) - ARMAS.length - CURAS.length, pulos: v[12], ax: v[13], ay: v[14], az: v[15], vira: v[16], tiros: v[17] ?? null };
  };
  const entra = p => {
    const c = livres.pop() || criarCorpo(dados, cena), a = { ...c, peer: p.peer, dist: 0, rede: null, quando: 0, pulos: null, alto: 0, dados: null, morto: false, caido: false, eraCaido: false, vezes: 0, round: 0, pronto: false, escudo: false, vida: 1, cai: 0, cmd: { x: 0, z: 0, v: 0, agachado: false, olha: 0, olhaMira: 0, mira: false, tiro: false, alvo: new T.Vector3() } }; a.b.raiz.visible = true; a.guardado = a.B.fantasma = false; a.B.remoto = true; a.B.ceu = null; a.B.encher(); a.recarregou = false; a.tirosR = null; a.B.aoAtirar = q => { a.luzes[q]?.brilha(); eu.aoAtirar?.(a, q); if (a.cabeca) a.disparou(); }; a.bot = !!p.bot; a.slot = p.slot; a.cabeca = null; porPeer.set(p.peer, a); eu.lista.push(a); return a;
  };
  const sai = a => { a.b.raiz.visible = false; porPeer.delete(a.peer); eu.lista.splice(eu.lista.indexOf(a), 1); a.casca.visible = a.casca.matrixWorldAutoUpdate = true; livres.push({ b: a.b, B: a.B, luzes: a.luzes, casca: a.casca }); aoSair?.(a); };
  const poe = (a, r) => { const B = a.B; B.pos.set(r.x, r.y, r.z); B.solo = r.y; B.resto = 0; B.pulo = B.ceu = null; a.b.raiz.visible = !(r.f & 256); B.vel.set(r.vx, 0, r.vz); B.vira = r.vira; B._plantar(); };
  const recebe = p => {
    const r = le(p.presence?.j); if (!r) return; let a = porPeer.get(p.peer), novo = !a; if (novo) { if (velhos.get(p.peer) === r.n) return; /* travou ou perdeu a internet: só volta quando chegar notícia nova dele */ if (eu.lista.length >= eu.max) return; velhos.delete(p.peer); a = entra(p); } const v = p.presence.v; a.dados = p.presence; a.time = eu.timeDe ? eu.timeDe(p) : p.presence.e === 1 ? 1 : 0; a.aliado = eu.meuTime !== null && a.time === eu.meuTime; if (Array.isArray(v)) { const m = v[1] === 1; if (a.morto && !m) poe(a, r); a.morto = m; { const c = v[1] === 2; if (c && !a.caido) { a.B.golpe = null; a.B.comecarCom(''); } a.caido = c; if (c || m) { a.finge = 0; a.devo = null; } } a.escudo = v[2] === 1; a.round = Number.isInteger(v[3]) ? v[3] : 0; a.vezes = Number.isInteger(v[4]) ? v[4] : 0; a.pronto = v[5] === 1; a.vida = preso(v[0], 0, 200) ?? 200; } a.nome = typeof p.presence.n === 'string' ? p.presence.n.slice(0, 12) : ''; if (a.rede && a.rede.n === r.n) return;
    if (novo) { poe(a, r); if (r.arma) a.B.comecarCom(r.arma); else a.B.usar(''); a.cmd.olha = r.olha; a.pulos = r.pulos; }
    a.rede = r; a.quando = performance.now(); if (novo) aoEntrar?.(a);
  };
  const olhaSala = ps => {
    const fora = new Set(porPeer.keys()); let cheguei = 0, vi = false; eu.gente = max(1, ps.filter(p => p.kind !== 'agent').length); eu.aoSala?.(ps); if (!eu.aberto) return; if (eu.expande) ps = eu.expande(ps); /* expande: junta os bots de quem comanda (bots.js) */
    let nascem = 4; for (const p of ps) { if (p.sameTab) eu.meu = p.peer; if (p.sameTab || p.kind === 'agent') continue; const t = p.presence?.t; if (!p.presence?.j || eu.passa && !eu.passa(p.presence)) continue; vi = true; if (!p.bot && typeof t === 'number' && t < chegada) cheguei++; fora.delete(p.peer); if (!porPeer.has(p.peer) && !nascem--) { nascem = 0; continue; } /* poucos bonecos novos de cada vez, para não engasgar: os outros nascem no próximo recado */ recebe(p); }
    for (const k of fora) if (!eu.fica?.(porPeer.get(k))) sai(porPeer.get(k)); if (vi && !escolheu) { escolheu = true; if (cheguei) lugares(cheguei); } // quem chega depois começa do outro lado
  };

  (async () => {
    let r = null; try { r = await window.claude?.use?.('room'); } catch { /* sem sala: joga sozinho */ } if (!r) { eu.estado = 'fora'; eu.motivo = 'A'; return; }
    sala = r; let era = false; const cai = e => { sala = null; eu.motivo = String(e?.code || 'B').slice(0, 30); eu.estado = 'fora'; for (const a of [...eu.lista]) sai(a); }; r.onPeers(c => olhaSala(c.peers), cai); r.onConnection(s => { eu.estado = s ? 'dentro' : 'entrando'; if (s && !era) { antes = ''; antesX = {}; } /* ligou de novo: manda tudo */ era = s; }, cai);
  })();

  eu.manda = x => { sala?.presence(x)?.catch?.(() => {}); }; // recado da tela inicial (nome, skin e conversa); aoSala(pessoas) avisa quem está com o jogo aberto
  const jaTudo = () => { antesX = {}; };
  eu.empresta = cenaP => { const c = livres.pop() || criarCorpo(dados, cena); cenaP.add(c.casca); c.casca.visible = c.casca.matrixWorldAutoUpdate = true; c.b.raiz.visible = true; c.B.remoto = true; c.B.fantasma = false; c.B.ceu = null; c.B.aoAtirar = null; return c; }; eu.devolve = (c, cenaM) => { c.b.raiz.visible = false; c.b.raiz.rotation.x = 0; cenaM.add(c.casca); livres.push(c); }; // o boneco do amigo na tela inicial
  eu.cria = p => { recebe(p); return porPeer.get(p.peer); }; eu.tira = sai;
  // na tela inicial a sala fica fechada: ninguém me vê e não vejo ninguém
  eu.abrir = sim => { if (sim === eu.aberto) return; eu.aberto = sim; antes = ''; antesX = {}; cheio = 0; jaTudo(); escolheu = true; if (!sim) { for (const a of [...eu.lista]) sai(a); sala?.presence({ j: null })?.catch?.(() => {}); } else if (sala?.peers) olhaSala(sala.peers()); };

  eu.passo = dt => {
    if (!eu.aberto) return;
    // ---- manda o meu: 20 vezes por segundo, ou uma vez por segundo se nada mudou ----
    tempo -= dt; parado += dt; if (sala && tempo <= 0) { tempo = eu.ritmo || (eu.lista.length > 3 ? .066 : .045); /* ritmo: no Battle Royale são 10 por segundo, que é o passo do servidor */ const p = jogador.pos, m = cena.mirado, j = [n2(p.x), n2(p.y), n2(p.z), n2(jogador.vel.x), n2(jogador.vel.z), n3(cmd.x), n3(cmd.z), n2(cmd.v), n3(cmd.olha % (2 * PI)), (cmd.agachado ? 1 : 0) | (cmd.mira ? 2 : 0) | (cmd.tiro || jogador.tiros !== jaTiros ? 4 : 0) | (jogador.recarga ? 16 : 0) | (jogador.naJanela ? 32 : 0) | (jogador.voando ? 8 : 0) | (jogador.ceu ? jogador.ceu.fase === 'paraquedas' ? 128 : 64 : 0) | (jogador.noAviao ? 256 : 0) | (cmd.deitado && !jogador.ceu ? 512 : 0), jogador.danca ? ARMAS.length + CURAS.length + jogador.danca.n : jogador.cura ? ARMAS.length + CURAS.indexOf(jogador.cura.tipo) : max(0, ARMAS.indexOf(jogador.alvo)), pulos, n2(m.x), n2(m.y), n2(m.z), n2(jogador.vira % (2 * PI))], x = eu.extra?.() || {}; j.push(jogador.tiros % 1000); jaTiros = jogador.tiros; let y = {}; for (const k in x) { const s = JSON.stringify(x[k]); if (s !== undefined && antesX[k] !== s) { antesX[k] = s; y[k] = x[k]; } } const s = j.join(); if (s !== antes || parado > 1 || Object.keys(y).length) { if ((cheio -= 1) <= 0 && !eu.ritmo) { cheio = 40; y = x; } antes = s; parado = 0; sala.presence({ j: [++conta, ...j], t: chegada, ...y })?.catch?.(() => {}); } } // o que não mudou não vai de novo; tudo vai de tempos em tempos
    // ---- move os outros ----
    const agora = performance.now(), S = cena.assiste || jogador /* de quem a câmera está perto: quem eu assisto, ou eu */, dt0 = dt, lente = min(1, cena.cam.fov / 45); /* com a mira de longe, o que está longe aparece grande */  let par = 0; for (const a of [...eu.lista]) {
      dt = dt0; { const g = !!a.bot && a.slot >= eu.noLobby && a.dados?.o === 'br' && a.dados.br?.[0] === 0; if (g !== !!a.guardado) { a.guardado = g; a.b.raiz.visible = !g && !a.B.noAviao; } } /* na espera do Battle Royale só alguns bots passeiam pelo lobby; o resto já conta, mas só aparece no avião */ let falta = 0; const ceu = !!a.B.ceu, cada = a.B.noAviao ? 8 : a.dist < 7 ? 1 : a.dist * lente > 45 ? ceu ? a.fora ? 8 : 4 : a.fora ? 8 : a.dist * lente > 90 ? 5 : 3 : a.fora ? a.dist > 20 ? 6 : 3 : 1; /* quem está na tela e perto é calculado em todo quadro, em qualquer gráfico: um sim, um não fazia o inimigo tremer */ if (cada > 1 || a.junta) { a.junta = (a.junta || 0) + dt0; if ((a.vez = (a.vez ?? par++) + 1) % cada) { if (!a.fora && !ceu && !a.morto && !a.B.voando) { const p = a.b.raiz.position, v = a.B.vel; p.x += v.x * dt0; p.z += v.z * dt0; } /* no quadro em que não é calculado ele desliza: parado e pulando, tremia */ continue; } dt = min(a.junta, a.cabeca || ceu ? .25 : .1); a.junta = 0; falta = max(0, dt - .05); } // quanto mais longe (ou fora da tela), menos vezes ele é calculado: com 50 na ilha é isso que deixa o celular leve
      if (a.cabeca) { // bot comandado daqui
        a.cabeca(dt); let sobra = falta; if (a.guardado) { a.quando = agora; continue; } const B = a.B, c = a.cmd; noChao(a, B, a.b, c, dt, (t, k) => { B.atualizar(t, k); for (let r = t - .05; r > .001 && (B.ceu || B.voando || B.naJanela); r -= .05) { B.atualizar(min(r, .05), k); sobra = 0; } }); if (sobra) { B.pos.x += B.vel.x * sobra; B.pos.z += B.vel.z * sobra; } /* no céu, no pulo e na janela, de pedaço em pedaço: a conta de uma vez só jogava o bot longe */ a.luzes.fuzil.passo(dt); a.luzes.pistola.passo(dt); if (!B.noAviao) prende(B.pos, dt, !!B.ceu); a.dist = hypot(B.pos.x - S.pos.x, B.pos.z - S.pos.z); a.quando = agora; continue;
      }
      const r = a.rede, B = a.B, c = a.cmd, idade = (agora - a.quando) / 1000; if (idade > 8) { velhos.set(a.peer, r.n); sai(a); continue; } if (a.guardado) continue; const vivo = idade < 1.2;
      c.x = r.cx; c.z = r.cz; c.v = vivo ? r.cv : 0; c.agachado = !!(r.f & 1); c.deitado = !!(r.f & 512) && !a.morto && !a.caido; c.mira = !!(r.f & 2); c.tiro = vivo && !!(r.f & 4) && !(a.finge > 0); const g = r.olha - c.olha; c.olha += Math.atan2(Math.sin(g), Math.cos(g)) * (1 - exp(-dt / .05)); c.olhaMira = c.olha; c.alvo.set(r.ax, r.ay, r.az);
      if (r.f & 448) { // no avião ninguém vê; caindo ou de paraquedas ele só segue o que chega
        const q = min(idade, .25), y = r.y - (r.f & 256 ? 0 : r.f & 128 ? CEU.desce : CEU.cai) * q, x = r.x + r.vx * q, z = r.z + r.vz * q; a.b.raiz.visible = !(r.f & 256); if (!B.ceu) { B.salta(x, y, z, r.vira); B.ceu.rede = true; } B.ceu.fase = r.f & 128 ? 'paraquedas' : 'cai'; B.vel.x = r.vx; B.vel.z = r.vz; const k = hypot(x - B.pos.x, y - B.pos.y, z - B.pos.z) > 30 ? 1 : 1 - exp(-dt / .10); B.pos.x += (x - B.pos.x) * k; B.pos.y += (y - B.pos.y) * k; B.pos.z += (z - B.pos.z) * k; a.pulos = r.pulos; B.atualizar(dt, c); a.dist = hypot(B.pos.x - S.pos.x, B.pos.y - S.pos.y, B.pos.z - S.pos.z); continue;
      } if (B.ceu) poe(a, r);
      if (r.tiros !== null && r.tiros !== a.tirosR) { if (a.tirosR !== null) B.dedo = false; a.tirosR = r.tiros; } { const q = !!(r.f & 16); if (q && !a.recarregou && !B.recarregar()) { /* ainda está pegando a arma: tenta no próximo quadro */ } else a.recarregou = q; } // cada tiro dele é um tiro aqui, e recarrega quando ele recarrega
      if (r.cura && !a.morto && !a.caido && B.cura?.tipo !== r.cura) B.curar(r.cura, REMEDIOS[r.cura].tempo); else if (!r.cura && B.cura) B.pararCura(); if (r.danca >= 0 && r.danca < GESTOS.length && !a.morto && !a.caido) { if (B.danca?.n !== r.danca) B.dancar(r.danca); } else if (B.danca) B.pararDanca();
      if (r.arma !== 'gelo') B.jogou = 0; { const q = B.jogou > 0 || a.caido ? '' : r.arma; if (B.alvo !== q && !(a.finge > 0)) B.usar(q); } /* já jogou o gelo: espera ele puxar a arma */ if (r.pulos !== a.pulos) { a.pulos = r.pulos; if (!a.morto && !a.caido && !(a.finge > 0)) B.pular(); } if (r.f & 32) { if (!a.janela && !a.morto && !B.naJanela) B._janela(true, .6); a.janela = true; } else if (!(r.f & 8)) a.janela = false; // passou uma janela: aqui ele passa também
      noChao(a, B, a.b, c, dt, (t, k) => B.atualizar(t, k)); a.luzes.fuzil.passo(dt); a.luzes.pistola.passo(dt);
      if (!c.v && !B.mira && !B.voando) { const g = Math.atan2(Math.sin(r.vira - B.vira), Math.cos(r.vira - B.vira)); if (abs(g) > .1) B.vira += g * (1 - exp(-dt / .12)); } // parado, o corpo dele fica virado para o mesmo lado que no celular dele
      const q = min(idade, .2), dx = r.x + (vivo ? r.vx * q : 0) - B.pos.x, dz = r.z + (vivo ? r.vz * q : 0) - B.pos.z, e = hypot(dx, dz), dy = r.y - B.pos.y; a.alto = abs(dy) > .7 && !(r.f & 8) && !B.voando ? a.alto + dt : 0;
      if (B.naJanela || (a.finge > 0 || a.morto) && e < 6) { /* já caiu aqui: fica onde caiu. Ou no meio da janela não puxa: acerta depois */ } else if (e > 3.5 || a.alto > .35) { poe(a, r); a.alto = 0; } else if (e > .02) { const k = 1 - exp(-dt / (e > 1 ? .08 : .16)); B.pos.x += dx * k; B.pos.z += dz * k; }
      prende(B.pos); a.dist = hypot(B.pos.x - S.pos.x, B.pos.z - S.pos.z);
    }
  };
  return eu;
}
