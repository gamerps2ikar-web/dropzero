// Contra: quando tem outra pessoa na sala, os tiros valem. Cada um tem 200 de vida.
// Quem atira confere no próprio celular se acertou e manda "quanto já tirei de cada um"; quem leva desconta da própria vida e diz quem o eliminou.
// São sempre totais, e não "acertei agora": se uma mensagem se perder, a próxima acerta a conta. O que chega é conferido.
const T = window.THREE, { min, max, abs, PI, sin } = Math, $ = id => document.getElementById(id);
// ---- o que mexer para eliminar mais rápido ou mais devagar ----
export const DUELO = { vida: 200, dano: { fuzil: { cabeca: 50, corpo: 20, membro: 14 }, pistola: { cabeca: 60, corpo: 24, membro: 16 } }, volta: 3, escudo: 2, espera: 8, cura: 0 }; // volta, escudo e espera em segundos; cura sozinha por segundo, depois de "espera" sem levar tiro (0: só cura com kit médico e inalador)
const PARTES = [['cabeca', 'cabeca', 'cabeca', .15, .02, .16], ['corpo', 'quadril', 'pescoco', .20]]; for (const s of 'ED') PARTES.push(['membro', 'coxa' + s, 'canela' + s, .11], ['membro', 'canela' + s, 'pe' + s, .09], ['membro', 'braco' + s, 'ante' + s, .08], ['membro', 'ante' + s, 'mao' + s, .07]);

// cai para trás com os joelhos dobrando; k de 0 (em pé) a 1 (no chão)
export const tomba = (b, k) => { const r = b.raiz, q = k * k * (3 - 2 * k); if (r.rotation.order !== 'YXZ') r.rotation.order = 'YXZ'; r.rotation.x = -1.48 * q; r.position.y += .17 * q; };
export const CAIDO = c => ({ ...c, x: 0, z: 0, v: 0, agachado: true, mira: false, tiro: false });

export function criarDuelo({ cena, b, jogador: B, amigos, nascer, remedios, gelo }) {
  const eu = { equipe: null, time: 0, pontos: [0, 0], cheia: DUELO.vida, // equipe: { meta } nos modos de time
    abates: 0, vida: DUELO.vida, morto: false, escudo: 0, fiz: 0, levei: 0, ativo: false }, dano = new Map(), quem = new Map(), lido = new Map(), golpes = new Map(), tabela = new Map(), o = new T.Vector3(), d = new T.Vector3(), a = new T.Vector3(), c = new T.Vector3(), u = new T.Vector3(), w = new T.Vector3(), fim = new T.Vector3();
  let volta = 0, sem = 99, cai = 0, tRecado = 0, tAcerto = 0, tDano = 0, placar = '';
  const barra = $('vida'), caixa = $('duelo'), recado = $('recado'), acerto = $('acerto'), sangue = $('dano'), fala = (t, s) => { recado.textContent = t; tRecado = s; };

  // risco do tiro, só para ver de onde vem
  const riscos = []; { const g = new T.BoxGeometry(.014, .014, 1).translate(0, 0, .5), m = new T.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: .8, depthWrite: false }); for (let i = 0; i < 8; i++) { const r = new T.Mesh(g, m); r.visible = false; r.t = 0; r.frustumCulled = false; cena.s.add(r); riscos.push(r); } } let ri = 0;
  const risca = (B2, ate) => { const r = riscos[ri = (ri + 1) % 8], f = B2.atual === 'fuzil', g = f ? B2.arma : B2.pistola, [by, bz] = g.userData.boca || [.026, f ? .56 : .16]; g.updateWorldMatrix(true, false); r.position.set(0, by, bz).applyMatrix4(g.matrixWorld); r.scale.z = max(.1, r.position.distanceTo(ate)); r.lookAt(ate); r.visible = true; r.t = .05; };

  // raio (o, d) contra um pedaço do corpo (de a até c, grosso r): devolve a distância até ele ou -1
  const pega = r => { u.subVectors(c, a); w.subVectors(o, a); const A = u.dot(u), B1 = u.dot(d), C = u.dot(w), D = d.dot(w), n = A - B1 * B1; let s = n > 1e-6 ? (C - B1 * D) / n : 0; s = min(1, max(0, s)); const t = B1 * s - D; if (t < 0) return -1; const x = w.x + d.x * t - u.x * s, y = w.y + d.y * t - u.y * s, z = w.z + d.z * t - u.z * s; return x * x + y * y + z * z < r * r ? t : -1; };
  // eu.treino: boneco de treino (não perde vida, só mostra quanto tiraria); eu.aoAcertar(dano, parte)
  const alvos = () => eu.treino ? [eu.treino] : eu.ativo && !eu.morto ? amigos.lista.filter(q => !q.aliado) : [], ve = l => cena.mundo.raio(a, u, l, .01);
  const conta = (alvo, x, parte) => { if (!alvo || alvo.escudo || !(x >= .5)) return; x = Math.round(x); if (alvo !== eu.treino) { const n = (dano.get(alvo.peer) || 0) + x, g = golpes.get(alvo.peer) || []; dano.set(alvo.peer, n); g.push([n, parte]); golpes.set(alvo.peer, g.slice(-24)); } acerto.textContent = x; acerto.classList.toggle('capa', parte === 'cabeca'); tAcerto = .45; eu.ultimo = parte; eu.aoAcertar?.(x, parte); if (alvo === eu.treino && alvo.leva?.(x)) { eu.abates++; abate(parte === 'cabeca'); } };
  // letreiro de quem derrubou: HEADSHOT se o tiro que matou foi na cabeça, ABATE se foi no corpo
  const letra = $('abate'); let tAbate = 0; const abate = (capa, nome = '') => { if (!letra) return; letra.hidden = false; letra.className = capa ? 'capa' : ''; letra.firstElementChild.textContent = capa ? 'HEADSHOT' : 'ABATE'; letra.lastElementChild.textContent = nome; letra.style.animation = 'none'; void letra.offsetWidth; letra.style.animation = ''; tAbate = 1.7; eu.aoAbater?.(capa); };
  const golpeia = F => { let m = null, n = 1e9; const cam = cena.cam; cam.getWorldDirection(d); d.y = 0; d.normalize(); for (const q of alvos()) { if (q.morto) continue; u.subVectors(q.B.pos, B.pos); const y = abs(u.y); u.y = 0; const l = u.length(); if (l > F.alcance + .3 || y > 1.4 || l > .5 && u.dot(d) / l < .55 || l >= n) continue; a.copy(B.pos); a.y += 1.1; u.divideScalar(l || 1); if (ve(l) < l - .3) continue; n = l; m = q; } if (m) return conta(m, F.dano, 'corpo'); a.copy(B.pos); a.y += 1.1; u.copy(d); if (ve(F.alcance + .3) < F.alcance + .3 && cena.mundo.pego?.gelo) gelo?.leva(cena.mundo.pego.gelo, F.dano); }; // corpo a corpo: pega quem está na frente e perto
  const atira = arma => {
    if (arma === 'gelo') return remedios?.joga();
    if (!eu.treino && (!eu.ativo || eu.morto)) return; const F = B.ficha[arma], cam = cena.cam; cam.updateMatrixWorld(); if (arma === 'faca') return golpeia(F);
    const lista = alvos().filter(q => !q.morto), soma = new Map(), n = F.balas || 1, solta = (F.balas ? F.abre : F.semMira && cena.perto < .5 ? F.semMira : 0) || 0; for (const q of lista) q.b.raiz.updateMatrixWorld(true);
    for (let i = 0; i < n; i++) {
      o.copy(cam.position); cam.getWorldDirection(d); if (solta) { const r = solta * Math.sqrt(Math.random()), g = Math.random() * 2 * PI; u.set(1, 0, 0).applyQuaternion(cam.quaternion); w.set(0, 1, 0).applyQuaternion(cam.quaternion); d.addScaledVector(u, r * Math.cos(g)).addScaledVector(w, r * sin(g)).normalize(); }
      let bloco = null; const parede = cena.mundo.raio(o, d, 90, .01), pego = cena.mundo.pego, eu0 = c.copy(B.pos).sub(o).dot(d) - .2; let t = parede, alvo = null, parte = '';
      for (const q of lista) { let m = 1e9, p = ''; for (const [nome, x, y, r, y0 = 0, y1 = 0] of PARTES) { a.set(0, y0, 0).applyMatrix4(q.b.O[x].matrixWorld); c.set(0, y1, 0).applyMatrix4(q.b.O[y].matrixWorld); const k = pega(r); if (k > eu0 && (k < m - (p === 'cabeca' ? .35 : 0) || nome === 'cabeca' && k < m + .35)) { m = k; p = nome; } } if (m < t) { t = m; alvo = q; parte = p; } }
      fim.copy(o).addScaledVector(d, t); // e a arma também precisa enxergar o ponto: não vale tiro por cima do muro só porque a câmera vê
      b.O.cabeca.getWorldPosition(a); u.subVectors(fim, a); const l = u.length(); u.divideScalar(l || 1); const livre = ve(l); if (livre < l - .25) { bloco = cena.mundo.pego; alvo = null; fim.copy(a).addScaledVector(u, livre); } else if (!alvo) bloco = pego; if (i < 5) risca(B, fim);
      const [p0, p1] = F.longe || [1e3, 1e4], k = 1 - .55 * min(1, max(0, (l - p0) / (p1 - p0))); if (!alvo) { if (bloco?.gelo) gelo?.leva(bloco.gelo, (F.dano || DUELO.dano[arma]?.corpo || 0) * k); continue; } const x = F.dano ? F.dano * (parte === 'cabeca' ? F.capa || 2.5 : parte === 'membro' ? .7 : 1) * k : DUELO.dano[arma]?.[parte] || 0, z = soma.get(alvo) || [0, '']; z[0] += x; if (z[1] !== 'cabeca') z[1] = parte; soma.set(alvo, z);
    }
    for (const [q, [x, parte]] of soma) conta(q, x, parte);
  };
  const antes = B.aoAtirar; B.aoAtirar = q => { atira(q); antes?.(q); };
  amigos.aoAtirar = (q, arma) => { if (eu.ativo && arma !== 'faca' && arma !== 'gelo') { a.copy(q.B.pos); a.y += 1.35; u.subVectors(q.cmd.alvo, a).normalize(); fim.copy(a).addScaledVector(u, cena.mundo.raio(a, u, 60, .01)); risca(q.B, fim); } };

  // caído: não anda, não atira, não pula
  const anda = B.atualizar.bind(B), pula = B.pular; B.pular = () => { if (!eu.morto) pula(); };
  B.atualizar = (dt, cmd) => { anda(dt, eu.morto ? CAIDO(cmd) : remedios ? remedios.freia(cmd) : cmd); cai = eu.morto ? min(1, cai + dt / .55) : 0; if (cai || b.raiz.rotation.x) tomba(b, cai); };

  const leva = (x, q) => { if (eu.morto || eu.escudo > 0) return; eu.vida -= x; sem = 0; tDano = .5; navigator.vibrate?.(30); if (eu.vida > 0) return; eu.vida = 0; eu.morto = true; volta = DUELO.volta; eu.levei++; quem.set(q.peer, [(quem.get(q.peer)?.[0] || 0) + 1, lido.get(q.peer)?.d || 0]); };
  const total = (l, id) => { if (!Array.isArray(l)) return 0; for (const p of l.slice(0, 12)) if (Array.isArray(p) && p[0] === id && Number.isFinite(p[1])) return min(1e6, max(0, p[1])); return 0; };
  const nasce = () => { eu.vida = DUELO.vida; eu.morto = false; eu.escudo = DUELO.escudo; sem = 99; B.encher(); remedios?.renasce(); nascer(); };
  amigos.extra = () => ({ v: [Math.ceil(eu.vida), eu.morto ? 1 : 0, eu.escudo > 0 ? 1 : 0], d: [...dano].slice(-12), m: [...quem].slice(-12).map(([p, [n, d]]) => [p, n, d]), i: remedios?.ger, ...gelo?.manda(), f: eu.fiz, ...(eu.equipe ? { s: eu.pontos } : {}), n: eu.nome || '' });

  eu.saida = () => ({ d: [...dano], m: [...quem].map(([p, [n, d]]) => [p, n, d]) }); // inteiro, para os bots comandados daqui
  eu.passo = real => {
    const l = amigos.lista, on = !!eu.equipe || l.length > 0; if (on !== eu.ativo) { eu.ativo = on; caixa.hidden = !on; if (on) { eu.vida = DUELO.vida; eu.escudo = DUELO.escudo; fala('Valendo!', 2.2); } else { if (eu.morto) nasce(); eu.fiz = eu.levei = 0; eu.escudo = 0; fala('Seu inimigo saiu', 2.2); } }
    if (eu.equipe) { // placar dos times: soma o que cada um fez (quem saiu continua contando) e fica com o maior que alguém já viu
      const conta = v => Number.isInteger(v) && v > 0 ? min(v, 200) : 0, soma = [0, 0]; for (const q of l) { const k = Number.isFinite(q.dados?.t) ? q.dados.t : q.peer; tabela.set(k, [q.time, max(tabela.get(k)?.[1] || 0, conta(q.dados?.f))]); } /* t: a hora em que ele abriu o jogo, que não muda se a ligação cair e voltar */ for (const [t, f] of tabela.values()) soma[t] += f; soma[eu.time] += eu.fiz;
      eu.pontos = eu.pontos.map((p, t) => max(p, soma[t], ...l.map(q => conta(q.dados?.s?.[t])))); }
    for (const q of l) { const p = q.dados; if (!p || !amigos.meu) continue; let k = lido.get(q.peer); if (!k) lido.set(q.peer, k = { d: 0, m: 0 }); if (remedios && p.i) { remedios.ouve(p.i, !k.i); k.i = true; } const x = total(p.d, amigos.meu), m = total(p.m, amigos.meu); if (x > k.d) { const g = min(200, x - k.d); k.d = x; leva(g, q); } if (m > k.m) { eu.fiz += min(3, m - k.m); k.m = m; const g = golpes.get(q.peer) || [], fim = p.m.find(e => Array.isArray(e) && e[0] === amigos.meu)?.[2], z = Number.isFinite(fim) && g.find(e => e[0] >= fim) || g[g.length - 1]; abate(z?.[1] === 'cabeca', `Eliminou ${q.nome || 'o inimigo'}`); } }
    remedios?.passo(real, on || !!eu.treino); gelo?.passo(real);
    if (on || eu.treino) {
      if (eu.morto) { volta -= real; if (volta <= 0) { nasce(); fala('', 0); } else { recado.textContent = `Você foi eliminado. Volta em ${Math.ceil(volta)}`; tRecado = .2; } }
      eu.escudo = max(0, eu.escudo - real); sem += real; if (!eu.morto && sem > DUELO.espera && eu.vida < DUELO.vida) eu.vida = min(DUELO.vida, eu.vida + DUELO.cura * real);
      const v = Math.ceil(eu.vida), s = v + (!on ? '|' : l.length > 1 ? `|Eliminou ${eu.fiz} · Caiu ${eu.levei}` : `|Você ${eu.fiz} × ${eu.levei} ${l[0]?.nome || 'Inimigo'}`); if (s !== placar) { placar = s; barra.style.setProperty('--v', v / DUELO.vida); barra.classList.toggle('pouca', v <= 60); barra.lastElementChild.textContent = v; $('placar').textContent = s.split('|')[1]; }
    }
    if (letra && !letra.hidden && (tAbate -= real) <= 0) letra.hidden = true; tRecado -= real; if (tRecado <= 0 && recado.textContent) recado.textContent = ''; tAcerto -= real; acerto.hidden = tAcerto <= 0; acerto.style.top = cena.meio + 'px';
    tDano -= real; const f = eu.morto ? .8 : max(0, tDano) * 1.6; if (sangue.f !== f) { sangue.f = f; sangue.style.opacity = f.toFixed(2); } for (const r of riscos) if (r.visible && (r.t -= real) <= 0) r.visible = false;
  };
  // começo de partida. No treino ele começa machucado, para dar para experimentar o kit e o inalador
  eu.zera = treino => { eu.vida = treino ? DUELO.vida / 2 : DUELO.vida; eu.abates = 0; eu.pontos = [0, 0]; tabela.clear(); for (const M of [dano, quem, lido, golpes]) for (const k of [...M.keys()]) if (String(k).includes(':')) M.delete(k); /* bots são novos em cada partida */ tAbate = 0; if (letra) letra.hidden = true; remedios?.zera(); gelo?.zera(); placar = ''; }; if (remedios) remedios.duelo = eu; return eu;
}
