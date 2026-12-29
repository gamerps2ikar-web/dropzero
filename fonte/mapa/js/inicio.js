// Junta o mapa, o outro boneco e a mira que gruda com o jogo de movimentos.
import { comecar } from './principal.js';
import { Mundo } from './pista.js';
import { criarCenario, SOLIDOS } from './mapa.js';
import { criarBot } from './bot.js';
import { criarIma } from './ima.js';
import { criarRemedios, criarGranada } from './remedios.js';
import { poeCura } from './cura.js';
import { criarGelo } from './gelo.js';
import { criarBots } from './bots.js';
import { criarAmigos } from './amigos.js';
import { criarDuelo } from './duelo.js';
import { criarRounds } from './rounds.js';
import { aparelho, lento } from './aparelho.js';
import { partes } from './roupa.js';
const T = window.THREE, $ = i => document.getElementById(i); let cenario;
const ORDENS = [['livre', 'livre'], ['vem', 'vem'], ['foge', 'foge'], ['parado', 'parado']];
// sombra feita com poucos triângulos, e corpo mais simples quando ele está longe
const prontas = {}, aliviar = (j, b, geo, cena) => {
  const g = i => prontas[i] ||= (() => { const t = atob(j[i]), a = new Uint8Array(t.length); for (let k = 0; k < t.length; k++) a[k] = t.charCodeAt(k); const n = new T.BufferGeometry(); for (const k in geo.attributes) n.setAttribute(k, geo.attributes[k]); n.setIndex(new T.BufferAttribute(new Uint16Array(a.buffer), 1)); return n; })();
  const nova = (geom, mat) => { const m = new T.SkinnedMesh(geom, mat); m.bind(b.malha.skeleton, b.malha.bindMatrix); m.frustumCulled = false; b.raiz.add(m); return m; };
  const sombra = nova(g('sombra'), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); sombra.castShadow = true; b.malha.castShadow = false; b.malha.userData.leve = true; const longe = nova(g('longe'), b.malha.material); longe.receiveShadow = true; longe.visible = false; const minimo = nova(sombra.geometry, b.malha.material); minimo.visible = false; partes(b, longe, sombra, minimo);
  return (n, leve) => { sombra.visible = !leve && n < 4; b.malha.visible = n === 0; longe.visible = n === 1; minimo.visible = n === 2; }; // 0 inteiro, 1 simples, 2 bem simples, 3 fora da tela (só a sombra), 4 nem a sombra
};
comecar({
  mundo: new Mundo(SOLIDOS), cenario: (...a) => cenario = criarCenario(...a), inicio: [0, -24, 0], longe: 420, voo: 58, pr: 1.6, prMin: .8,
  limite: p => { const A = window.mapa?.amigos.area; if (!A) return; if (A.segura) { const B = window.jogo?.B, t = performance.now(), dt = Math.min(.05, (t - (A.quando || t)) / 1000); A.quando = t; if (!B?.noAviao) A.segura(p, dt, !!B?.ceu); return; } p.x = Math.min(A.x + A.l, Math.max(A.x - A.l, p.x)); p.z = Math.min(A.z + A.l, Math.max(A.z - A.l, p.z)); },
  depois({ B, cena, dados, cmd }) {
    const bot = criarBot({ dados, cena, jogador: B }), foco = { b: bot.b, B: bot.B }, ima = criarIma({ cena, jogador: B, bot: foco, cmd });
    // quem está no mapa além de mim: os amigos ou, se não tem ninguém, o boneco que anda sozinho
    let outros = [bot], tSombra = 0; const sombras = () => { const l = outros.length > 7 ? [...outros].sort((a, b) => a.dist - b.dist).slice(0, 7) : outros; cenario.bonecos.splice(0, 99, ...l.map(o => o.B.pos)); cenario.corpos.splice(0, 99, B, ...l.map(o => o.B)); }, arruma = () => { outros = amigos.lista.length ? amigos.lista : [bot]; bot.b.raiz.visible = outros[0] === bot && !duelo.equipe && !duelo.br; bot.aliado = !!duelo.equipe || !!duelo.br; $('bBot').hidden = outros[0] !== bot; sombras(); if (!outros.some(o => o.B === foco.B)) { foco.b = outros[0].b; foco.B = outros[0].B; } };
    // onde nascer: o lugar mais longe dos inimigos, virado para o meio do mapa
    // nos times cada um nasce do seu lado (vaga: o lugar na fila do time, no começo da partida)
    const BASE = [[[0, -44], [-9, -42], [9, -42], [-17, -40], [-32, -33], [32, -33]], [[0, 44], [9, 42], [-9, 42], [17, 40], [32, 33], [-32, 33]]];
    const VOLTA = [[0, -24], [0, 22], [-27, 0], [27, 0], [0, -42], [0, 42], [-41, 0], [41, 0]], nascer = vaga => { if (duelo.br && !duelo.br.espera) return; let m = null, n = -1e9; const E = duelo.equipe, L = E ? vaga >= 0 ? [BASE[duelo.time][vaga % 4]] : BASE[duelo.time] : VOLTA; for (const [x, z] of L) { const de = l => Math.min(99, ...l.map(a => Math.hypot(a.B.pos.x - x, a.B.pos.z - z))), q = Math.min(E ? 60 : 99, de(amigos.lista.filter(a => !a.aliado))) + Math.random() * 6 - (E && de(amigos.lista) < 2 ? 50 : 0); if (q > n) { n = q; m = [x, z]; } } const [a, b] = bot.trilha.ponto(bot.trilha.perto(...m)), vira = Math.atan2(-a, -b); B.colocar(a, b, vira); cena.giroY = vira - Math.PI; cena.giroX = .09; };
    const amigos = criarAmigos({ dados, cena, jogador: B, cmd, aoEntrar: a => { arruma(a); bots?.alguemVoltou(a); if (!duelo.equipe && amigos.meu > a.peer && Math.hypot(a.B.pos.x - B.pos.x, a.B.pos.z - B.pos.z) < 3) nascer(); }, aoSair: a => { bots?.alguemSaiu(a); arruma(); }, lugares: () => nascer() }), gelo = criarGelo({ cena, jogador: B, amigos }), remedios = criarRemedios({ cena, b: B.b, jogador: B, cmd, trilha: bot.trilha, gelo }), duelo = criarDuelo({ cena, b: B.b, jogador: B, amigos, nascer, remedios, gelo }), bots = criarBots({ cena, jogador: B, amigos, duelo, gelo, trilha: bot.trilha, BASE }), rounds = $('bLevanta') ? criarRounds({ cena, jogador: B, cmd, amigos, duelo, bots, remedios, nascer }) : null; duelo.ima = ima; { const x = amigos.extra; amigos.extra = () => ({ ...x(), ...bots.manda(), ...rounds?.manda() }); } arruma(); window.mapa = { bot, bots, ima, cenario, amigos, duelo, remedios, gelo, rounds }; window.CMD = cmd;
    B.usar('fuzil'); B.b.raiz.add(B.gelo = criarGranada()); poeCura(B, B.b); cena.aoAliviar = n => cenario.aliviar(n);
    // gráfico: leve ou normal, lembrado no aparelho; e o contador de quadros por segundo
    let leve = true, nivel = aparelho.fraco ? 'turbo' : 'leve', antesN = '', autoDe = ''; const grava = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem memória */ } }; try { const g = localStorage.getItem('grafico'); if (g === 'normal' || g === 'pesado') nivel = g; } catch {}
    const bs = [...document.querySelectorAll('#grafico button')], poe = g => { const tb = g === 'turbo', sim = tb || g === 'leve'; nivel = g; leve = sim; cenario.leve(sim); cenario.turbo(tb); cenario.qualidade(g); amigos.poupa = tb; cena.prMin = tb ? aparelho.fraco ? .5 : .75 : sim ? 1 : g === 'pesado' ? 1.4 : 1.1; cena.prFim = tb ? .5 : .75; cena.qualidade(tb ? 1 : sim ? 1.25 : g === 'pesado' ? 2.2 : 1.6); for (const x of bs) x.setAttribute('aria-pressed', x.dataset.g === g); leves?.[0](sim ? 1 : 0, sim); };
    for (const x of bs) x.onclick = () => { poe(x.dataset.g); grava('grafico', x.dataset.g); grava('dz_manual', x.dataset.g === 'turbo' ? 0 : 1); autoDe = ''; if (x.dataset.g !== 'turbo') grava('dz_lento', '0,0'); };
    // travou e baixar a definição não resolveu: tenta o bem leve. Se ajudar, já começa nele da próxima vez
    cena.aoTravar = () => { let manual = false; try { manual = localStorage.getItem('dz_manual') === '1'; } catch { /* sem memória */ } if (nivel === 'turbo' || manual) return false; antesN = nivel; const m = cena.remedir; cena.remedir = () => {}; poe('turbo'); cena.remedir = m; quente = 2; return true; };
    cena.aoTentar = ajudou => { if (ajudou) { grava('dz_lento', `${lento() + 1},${Date.now()}`); autoDe = antesN; } else if (antesN) { const m = cena.remedir; cena.remedir = () => {}; poe(antesN); cena.remedir = m; } antesN = ''; };
    // foi para o bem leve sozinho e está sobrando folga: volta uma vez para o gráfico de antes, fora de tiroteio. Se travar de novo, aí fica
    cena.aoVoltar = () => { if (!autoDe || lento() > 1 || cmd.tiro || cena.perto > .1) return false; const g = autoDe; autoDe = ''; poe(g); quente = 2; return true; };
    let dito = ''; const fps = $('fps'); setInterval(() => { if (cena.fps) fps.textContent = `${Math.round(cena.fps)} fps · ${cena.conta.toFixed(0)} ms` + (amigos.lista.length > 1 ? ` · ${amigos.lista.length + 1} jogando` : ''); const s = amigos.lista.length ? '' : amigos.estado === 'dentro' ? `Conectado (${amigos.gente} na sala), esperando seu inimigo entrar` : amigos.estado === 'fora' ? window.dzSala ? window.dzSala.cheia ? 'Essa sala está cheia. Volte ao início e crie outra em Amigos.' : 'Sem conexão. Tentando de novo…' : 'Sem conexão com outros jogadores. Entre na sua conta do Claude e abra pelo convite do e-mail: link público não conecta. (motivo: ' + amigos.motivo + ')' : window.dzSala?.cheia ? 'Essa sala está cheia. Volte ao início e crie outra em Amigos.' : 'Conectando…'; if (s !== dito) { dito = s; $('sala').textContent = s; } }, 700);
    let leves = null; fetch('dados/leve.json').then(r => r.json()).then(j => { const m = new Map(); leves = [aliviar(j, B.b, dados.geo, cena), b => m.get(b) || (m.set(b, aliviar(j, b, dados.geo, cena)), m.get(b))]; leves[0](leve ? 1 : 0, leve); }).catch(() => {}); // sem esse arquivo ele só fica mais pesado
    poe(bs.some(x => x.dataset.g === nivel) ? nivel : 'normal'); let qual = 0; const e = $('bBot'); let foi = false; const troca = () => { qual = (qual + 1) % ORDENS.length; bot.mandar(ORDENS[qual][0]); e.textContent = 'Boneco: ' + ORDENS[qual][1]; }; e.addEventListener('pointerdown', a => { if (a.button > 0) return; foi = true; troca(); }); e.addEventListener('click', () => { if (foi) { foi = false; return; } troca(); });
    // monta já, na contagem, o desenho do que só aparece na luta (fogo do tiro, risco da bala, gelo, cacos): senão o celular congela na primeira vez
    let guardei = false, quente = 0; const esquentar = () => { if (!guardei) { guardei = true; gelo.guarda(); } try { cena.r.compile(cena.s, cena.cam); } catch { /* só fica como era */ } };
    const v = new T.Vector3(), d = new T.Vector3(), o = new T.Vector3(), tags = [$('tag')], grudou = $('grudou'), mira = $('mira'); let ultimo = ''; while (tags.length < 7) tags.push(tags[0].parentNode.insertBefore(tags[0].cloneNode(true), tags[0]));
    const lobby = window.criarLobby?.({ B, cena, cmd, bot, ima, amigos, duelo, remedios, gelo, bots, rounds, nascer, arruma, corpo: n => leves?.[0](n ?? (leve ? 1 : 0), leve) }); // tela inicial, só no link da interface
    let fora = true;
    return (dt, real) => {
      const naTela = lobby?.passo(dt, real), onde = lobby ? lobby.onde : 'partida'; if (onde === 'lobby') quente = 0; else if (++quente === 4) esquentar(); // na contagem, antes de a partida valer
      if (naTela) { fora = true; return; } if (fora) { fora = false; cena.remedir(); } // a partida pesa diferente da tela inicial: mede de novo
      if (outros.length > 7 && (tSombra -= real) < 0) { tSombra = .4; sombras(); } // com muita gente, só os sete mais perto têm sombra
      if (dt > 0 && outros[0] === bot && !bot.aliado) bot.passo(dt); bots.passo(real); amigos.passo(real); duelo.passo(real); rounds?.passo(real);
      let perto = 1e9, novo = foco; cena.cam.getWorldDirection(o); const canto = Math.atan(Math.tan(cena.cam.fov * Math.PI / 360) * Math.hypot(1, cena.cam.aspect)) + .16; let vivos = 0; for (const q of outros) { d.copy(q.B.pos).sub(cena.cam.position); d.y += 1.1; const l = d.length(), z = l * (cena.perto > .5 ? .45 : 1); const a0 = d.angleTo(o), a = a0 + (q.caido || q.B.bruco > .1 ? .20 : 0); q.fora = l > 3 && a0 > canto + 1.3 / l; if (q.casca) { const some = q.fora ? l > (leve ? 14 : 36) : l * cena.cam.fov > (nivel === 'turbo' ? 6500 : 9000) && !q.B.ceu; if (q.B.fantasma && !some) q.vez = -1; q.B.fantasma = some; q.casca.visible = q.casca.matrixWorldAutoUpdate = !some; } if (leves) leves[1](q.b)(q.fora ? l > 14 ? 4 : 3 : (q.det = leve ? z > (nivel === 'turbo' ? 5 : 16) + (q.det === 2 ? -1 : 1) ? 2 : 1 : z > 12 + (q.det ? -1 : 1) ? 1 : 0), leve); if (q.morto || q.aliado || q.b.raiz.visible === false) continue; vivos++; const n = a + (q.vendo === false ? 4 : 0) + (l > 58 ? 9 : 0); /* quem dá para ver e está ao alcance ganha de quem está atrás da parede ou lá longe, mesmo mais perto do meio da tela */ if (n < perto) { perto = n; novo = q; } }
      if ((!ima.grudada || !vivos || outros.some(q => q.B === foco.B && q.morto)) && novo.B !== foco.B) { foco.b = novo.b; foco.B = novo.B; } ima.vale = dt > 0 && vivos > 0 && !duelo.morto && !duelo.caido; ima.passo(ima.vale ? real : 0); mira.classList.toggle('alvo', ima.sobre);
      const g = ima.ponto && cmd.tiro ? ima.ponto.nome : ''; if (g !== ultimo) { ultimo = g; grudou.textContent = g; } grudou.style.top = cena.meio + 'px';
      // plaquinha em cima dele, só quando dá para ver
      // ninguém leva nome em cima da cabeça. O companheiro de equipe tem só uma setinha, para não ser confundido com inimigo; no treino aparece a distância do boneco
      const marca = duelo.treino ? outros : outros.filter(q => q.aliado && q !== bot);
      tags.forEach((tag, i) => { const q = marca[i]; if (!q || q.morto || q.B === cena.assiste || q.b.raiz.visible === false) { tag.hidden = true; return; } if (q.casca && !q.casca.visible) v.copy(q.B.pos).setY(q.B.pos.y + 1.7); else q.b.O.cabeca.getWorldPosition(v); v.y += .42; const l = d.copy(v).sub(cena.cam.position).length(); if ((q.espera = (q.espera || 0) - real) < 0) { q.espera = .12; q.vendo = q.aliado || cena.mundo.visada(cena.cam.position, d.divideScalar(l), l, B.pos) > l - .2; } v.project(cena.cam);
        const sim = q.vendo && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.02 && l > (q.aliado ? 1.5 : 3); tag.hidden = !sim; if (sim) { tag.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v.y) / 2 * innerHeight).toFixed(1)}px)`; const m = q.aliado ? '' : Math.round(q.dist) + ' m'; tag.classList.toggle('mau', !q.aliado); tag.classList.toggle('ali', !!q.aliado); tag.classList.toggle('caido', !!q.caido); if (!q.aliado) tag.style.setProperty('--v', q.vida / 200); if (tag.firstChild.textContent !== m) tag.firstChild.textContent = m; } });
    };
  },
});
