// Tela inicial, loja, skins, roleta, amigos, configurações, contagem, pausa e resultado.
// A partida é a mesma do link do mapa: inicio.js chama passo() em cada quadro, e na tela inicial ele desenha só o boneco num palco azul.
import { ITENS, DESTAQUES, ROLETA, REGRAS, pintarPele } from './itens.js';
import { ARMAS, IDS, CLASSES, JEITO, equipar } from './arsenal.js';
import { criarSons } from './sons.js';
const T = window.THREE, $ = id => document.getElementById(id), todos = (q, e = document) => [...e.querySelectorAll(q)], { PI, sin, cos, min, max, hypot } = Math, corpo = document.body;
const cria = (tag, classe = '', texto) => { const e = document.createElement(tag); if (classe) e.className = classe; if (texto !== undefined) e.textContent = texto; return e; };
const din = (tipo, n) => { const s = cria('span', 'preco'); s.innerHTML = `<svg><use href="#${tipo === 'd' ? 'dia' : 'moeda'}"/></svg>`; s.append(n.toLocaleString('pt-BR')); return s; };
const item = id => ITENS.find(i => i.id === id), CHAVE = 'interface-v2', LUGAR = [0, -20.4, PI];
const MODOS = [['treino', 'Treino', 'Sozinho, com um boneco'], ['x1', 'X1', `Quem fizer ${REGRAS.meta} primeiro`], ['2x2', '2x2', 'Duplas, até 10 abates'], ['3x3', '3x3', 'Trios, até 15 abates'], ['4x4', '4x4', 'Esquadrões, até 20 abates']];
const EQUIPES = { '2x2': { n: 2, meta: 10 }, '3x3': { n: 3, meta: 15 }, '4x4': { n: 4, meta: 20 } }; // pessoas em cada time e abates do time para ganhar

// ---------- o que fica guardado neste aparelho ----------
const conf = { nome: 'Jogador', arma: 'fuzil', a_fuzil: 'ak', a_pistola: 'deagle', a_faca: 'katana', modo: 'treino', moedas: REGRAS.comeco, dia: 0, tem: [], pele: 'p_cinza', fuzil: 'f_cinza', pistola: 's_cinza', giro: '', vGeral: 80, vTiros: 70, vPassos: 80, vMenu: 60, sens: 100, sensMira: 100, cor: '#ffffff', miraG: 0, fps: 0, limite: 0, mouse: 100, texto: 0, dalt: 0, calmo: 0, camera: 0, lado: 0, gelo: 0, bots: 1, geloFica: 0 };
try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g && typeof g === 'object') for (const k in conf) if (typeof g[k] === typeof conf[k]) conf[k] = g[k]; } catch { /* sem memória: usa o padrão */ }
for (const [l, p] of [['fuzil', 'ak'], ['pistola', 'deagle'], ['faca', 'katana']]) if (!Object.hasOwn(ARMAS, conf['a_' + l]) || ARMAS[conf['a_' + l]].lugar !== l) conf['a_' + l] = p; if (!['fuzil', 'pistola', 'faca'].includes(conf.arma)) conf.arma = 'fuzil';
conf.tem = Array.isArray(conf.tem) ? conf.tem.filter(i => item(i)) : []; for (const i of ['p_cinza', 'f_cinza', 's_cinza']) if (!conf.tem.includes(i)) conf.tem.push(i);
for (const t of ['pele', 'fuzil', 'pistola']) if (item(conf[t])?.tipo !== t || !conf.tem.includes(conf[t])) conf[t] = { pele: 'p_cinza', fuzil: 'f_cinza', pistola: 's_cinza' }[t];
if (!['fuzil', 'pistola'].includes(conf.arma)) conf.arma = 'fuzil'; if (!MODOS.some(m => m[0] === conf.modo)) conf.modo = 'treino'; if (!/^#[0-9a-f]{6}$/.test(conf.cor)) conf.cor = '#ffffff';
for (const k of ['moedas', 'dia']) conf[k] = min(9999999, max(0, Math.floor(conf[k]) || 0)); for (const k of ['sens', 'sensMira']) conf[k] = min(200, max(40, conf[k] || 100)); for (const k of ['vGeral', 'vTiros', 'vPassos', 'vMenu']) conf[k] = min(100, max(0, conf[k] || 0));
const guarda = () => { try { localStorage.setItem(CHAVE, JSON.stringify(conf)); } catch { /* segue sem guardar */ } };
const limpa = (s, n) => String(s).replace(/[\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n), hoje = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

// roleta em desenho: a primeira fatia fica embaixo da seta
const roda = () => { const R = 100, x = t => [cos(t / 57.2958) * R, sin(t / 57.2958) * R].map(v => v.toFixed(1)), nome = { fuzil: 'Fuzil', pistola: 'Pistola', pele: 'Skin' };
  return `<svg viewBox="-112 -118 224 230" role="img" aria-label="Roleta de prêmios"><circle r="108" fill="#fff"/><g class="gira">${ROLETA.map(([p, , c], j) => { const a = j * 45 - 112.5; return `<path d="M0 0L${x(a)}A${R} ${R} 0 0 1 ${x(a + 45)}z" fill="${c}"/><g transform="rotate(${j * 45}) translate(0 -70)"><text text-anchor="middle">${nome[p] || p}</text>${nome[p] ? '' : '<circle cy="15" r="7" fill="#ffd65c" stroke="#b87400" stroke-width="2"/>'}</g>`; }).join('')}</g><circle r="19" fill="#fff"/><path d="M-14-117h28L0-88z" fill="#ffe52e" stroke="#1a1f4d" stroke-width="3" stroke-linejoin="round"/></svg>`; };

window.criarLobby = ({ B, cena, bot, ima, amigos, duelo, remedios, gelo, bots, nascer, arruma, corpo: detalhe }) => {
  const eu = { conf }, sons = criarSons(t => conf.vGeral / 100 * conf[{ tiros: 'vTiros', passos: 'vPassos', menu: 'vMenu' }[t]] / 100), lobby = $('lobby'), v = new T.Vector3(), d = new T.Vector3();
  let onde = 'lobby', pagina = 'inicio', az = -.28, vaz = 0, dedo = null, px = 0, falta = 0, tempo = 0, tiros0 = 0, acertos = 0, capas = 0, fim = null, tFim = 0, fiz = 0, levei = 0, aberta = null, depois = null, sobre = false, tAviso = 0, foca = 0, girando = false;
  const parado = () => aberta || sobre || corpo.classList.contains('editando');

  // ---------- avisos e folhas que abrem por cima ----------
  const avisa = (t, s = 3) => { $('aviso').textContent = t; $('aviso').hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => { $('aviso').hidden = true; }, s * 1000); };
  const abre = (id, volta = null) => { if (aberta) $(aberta).hidden = true; aberta = id; depois = volta; $(id).hidden = false; $('veu').hidden = false; $(id).scrollTop = 0; $(id).querySelector(id === 'fNome' || id === 'fCodigo' ? 'input' : '.cheio')?.focus({ preventScroll: true }); };
  const fecha = () => { if (!aberta) return; $(aberta).hidden = true; aberta = null; $('veu').hidden = true; document.activeElement?.blur?.(); const f = depois; depois = null; f?.(); };
  for (const b of todos('[data-fecha]')) b.onclick = fecha; $('veu').onclick = fecha;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (aberta) fecha(); else if (sobre) voltaJogo(); else if (onde === 'partida') pausa(); } if (onde === 'lobby' || aberta || sobre) e.stopPropagation(); }); // nos menus o teclado não mexe no boneco
  for (const e of [lobby, ...todos('.folha')]) e.addEventListener('wheel', a => a.stopPropagation()); document.addEventListener('click', e => { if (e.target.closest?.('#lobby button,.folha button,#bPausa')) sons.clique(); }, true);
  for (const b of todos('[data-breve]')) b.onclick = () => avisa(b.dataset.breve, 5);

  // ---------- páginas ----------
  const vai = p => { pagina = p; lobby.dataset.p = p; for (const s of todos('.pg')) s.hidden = s.id !== 'p' + p[0].toUpperCase() + p.slice(1); for (const b of todos('[data-pg]', lobby.querySelector('header'))) b.setAttribute('aria-current', b.dataset.pg === (p === 'modo' ? 'inicio' : p) ? 'page' : 'false'); if (p !== 'skins') { veste(); if (onde === 'lobby') B.usar(conf.arma); } else mostraSkins(); if (p === 'amigos') { novas = 0; mostraSala(); $('papo').scrollTop = 1e6; } if (p === 'loja') mostraLoja(); if (p === 'armas') mostraArmas(); };
  for (const b of todos('[data-pg]')) b.onclick = () => vai(b.dataset.pg); lobby.querySelector('[data-vai=arma]').onclick = () => { classe = ARMAS[conf['a_' + conf.arma]].classe; vai('armas'); };
  $('dM').onclick = $('dD').onclick = () => { abaLoja = 'dinheiro'; vai('loja'); };

  // ---------- roupa e arma ----------
  const veste = (t, id) => { const q = k => item(k === t ? id : conf[k]); pintarPele(B.b, q('pele')); for (const l of ['fuzil', 'pistola', 'faca']) equipar(B, l, conf['a_' + l], l === 'faca' ? null : q(l)); };
  const nomeia = () => { for (const [b, l] of [['bArma', 'fuzil'], ['bPistola', 'pistola'], ['bFaca', 'faca']]) { const a = ARMAS[conf['a_' + l]], m = $(b).querySelector('img'); $(b).querySelector('span').textContent = a.curto; if (m.getAttribute('src') !== a.foto) m.src = a.foto; } };
  const tem = id => conf.tem.includes(id), cartao = (i, f) => { const b = cria('button', `item r${i.raro} t_${i.tipo}`), m = cria('img'), p = cria('span', 'pe'); m.src = i.foto; m.alt = ''; m.loading = 'lazy'; p.append(cria('b', '', i.nome), tem(i.id) ? cria('small', '', conf[i.tipo] === i.id ? 'Em uso' : 'Sua') : din(i.din, i.preco)); b.append(m, p); b.onclick = f; return b; };

  // ---------- armas: tocar já deixa ela com você ----------
  let classe = 'fuzil'; const TITULO = { fuzil: 'Principal', pistola: 'Secundária', faca: 'Corpo a corpo' }, barra = (n, v) => { const e = cria('span', 'medida', n), i = cria('i'); i.style.setProperty('--v', max(.06, min(1, v)).toFixed(2)); e.append(i); return e; };
  const mostraArmas = () => {
    abas('abasArmas', CLASSES, classe, k => { classe = k; mostraArmas(); $('gradeA').scrollTop = 0; }); const l = IDS.filter(i => ARMAS[i].classe === classe), minha = i => conf['a_' + ARMAS[i].lugar] === i;
    $('gradeA').replaceChildren(...l.map(i => { const a = ARMAS[i], b = cria('button', 'item arma'), m = cria('img'), p = cria('span', 'pe'); m.src = a.foto; m.alt = ''; p.append(cria('b', '', a.nome)); if (minha(i)) p.append(cria('small', '', 'Com você')); b.append(m, p); b.setAttribute('aria-pressed', minha(i)); b.onclick = () => { conf['a_' + a.lugar] = i; conf.arma = a.lugar; guarda(); mostra(); veste(); mostraArmas(); }; return b; }));
    const id = l.find(minha) || conf['a_' + ARMAS[l[0]].lugar], a = ARMAS[id]; if (onde === 'lobby') B.usar(a.lugar); $('arNome').textContent = a.nome; $('arTipo').textContent = TITULO[a.lugar] + (a.pente ? ` · ${a.pente} balas, ${JEITO[a.modo]}` : '');
    $('medidas').replaceChildren(barra('Dano', (a.dano * (a.balas || 1) / 160) ** .6), barra('Rapidez', (.075 / a.cad) ** .55), barra('Alcance', a.alcance ? a.alcance / 14 : (a.longe[1] / 90) ** .8));
  };

  // ---------- loja ----------
  let abaLoja = 'destaque', olha = null; const abas = (onde2, l, qual, f) => $(onde2).replaceChildren(...l.map(([k, n]) => { const b = cria('button', '', n); b.setAttribute('aria-pressed', k === qual); b.onclick = () => f(k); return b; }));
  const mostraLoja = () => {
    abas('abasLoja', [['destaque', 'Destaques'], ['pele', 'Personagens'], ['arma', 'Armas'], ['dinheiro', 'Moedas e diamantes']], abaLoja, k => { abaLoja = k; mostraLoja(); $('vitrine').scrollTop = 0; }); const c = $('vitrine'); c.className = 'rola ' + abaLoja;
    if (abaLoja === 'dinheiro') { const a = cria('div', 'caixa'), b = cria('div', 'caixa'), x = cria('button', 'cheio', 'Pegar 300 diamantes de teste'); a.append(cria('h2', '', 'Moedas são de graça'), cria('p', '', `X1: ${REGRAS.eliminacao} por eliminação e mais ${REGRAS.vitoria} se ganhar.`), cria('p', '', `Treino: 1 por acerto e 3 na cabeça, até ${REGRAS.treinoMax} por treino.`), cria('p', '', 'Roleta: 1 giro grátis por dia.')); b.append(cria('h2', '', 'Diamantes'), cria('p', '', 'A compra com dinheiro ainda não está ligada. Enquanto isso, pegue de teste para ver a loja funcionando.'), x); x.onclick = () => { conf.dia += 300; guarda(); mostra(); sons.premio(); avisa('Você pegou 300 diamantes de teste'); }; c.replaceChildren(a, b); return; }
    const l = abaLoja === 'destaque' ? DESTAQUES.map(item) : ITENS.filter(i => i.preco && (abaLoja === 'pele' ? i.tipo === 'pele' : i.tipo !== 'pele')); c.replaceChildren(...l.map(i => cartao(i, () => abreItem(i))));
  };
  const abreItem = i => { olha = i; $('itFoto').className = `r${i.raro} t_${i.tipo}`; $('itFoto').firstElementChild.src = i.foto; $('itNome').textContent = i.nome; const ok = $('itOk'), falta2 = i.preco - (i.din === 'd' ? conf.dia : conf.moedas); ok.replaceChildren();
    if (tem(i.id)) { const uso = conf[i.tipo] === i.id; $('itTxt').textContent = uso ? 'Você já está usando.' : 'Você já tem.'; ok.textContent = uso ? 'Ver nas suas skins' : 'Usar agora'; } else if (falta2 > 0) { $('itTxt').textContent = `Faltam ${falta2.toLocaleString('pt-BR')} ${i.din === 'd' ? 'diamantes' : 'moedas'}.`; ok.textContent = i.din === 'd' ? 'Ver diamantes' : 'Como ganhar moedas'; } else { $('itTxt').textContent = i.tipo === 'pele' ? 'Cor nova para o seu boneco.' : `Pinta qualquer arma ${i.tipo === 'fuzil' ? 'principal' : 'secundária'}. O dano é igual.`; ok.append('Comprar por ', din(i.din, i.preco)); } abre('fItem'); };
  $('itOk').onclick = () => { const i = olha; if (tem(i.id)) { fecha(); usa(i); abaSk = i.tipo; olhando = i.id; vai('skins'); return; } if ((i.din === 'd' ? conf.dia : conf.moedas) < i.preco) { fecha(); abaLoja = 'dinheiro'; vai('loja'); return; } compra(i); abreItem(i); $('itTxt').textContent = 'Comprado! Já está nas suas skins.'; };
  const compra = i => { if (tem(i.id)) return; conf[i.din === 'd' ? 'dia' : 'moedas'] -= i.preco; conf.tem.push(i.id); guarda(); mostra(); sons.premio(); if (pagina === 'loja') mostraLoja(); };
  const usa = i => { conf[i.tipo] = i.id; if (i.tipo !== 'pele') conf.arma = i.tipo; guarda(); mostra(); veste(); if (onde === 'lobby' && i.tipo !== 'pele') B.usar(i.tipo); };

  // ---------- skins: tocar mostra no boneco, e o botão usa ou compra ----------
  let abaSk = 'pele', olhando = conf.pele; const mostraSkins = () => {
    if (item(olhando).tipo !== abaSk) olhando = conf[abaSk]; const i = item(olhando); abas('abasSkins', [['pele', 'Personagem'], ['fuzil', 'Principal'], ['pistola', 'Secundária']], abaSk, k => { abaSk = k; olhando = conf[k]; mostraSkins(); }); veste(abaSk, olhando); if (onde === 'lobby') B.usar(abaSk === 'pele' ? conf.arma : abaSk);
    const g = $('grade'), y = g.scrollTop, l = ITENS.filter(x => x.tipo === abaSk).sort((a, b) => tem(b.id) - tem(a.id)); g.replaceChildren(...l.map(x => { const b = cartao(x, () => { olhando = x.id; mostraSkins(); }); b.setAttribute('aria-pressed', x.id === olhando); if (!tem(x.id)) b.classList.add('falta'); return b; })); g.scrollTop = y;
    $('skNome').textContent = i.nome; const u = $('skUsar'), uso = conf[abaSk] === i.id && (abaSk === 'pele' || conf.arma === abaSk); u.replaceChildren(); u.disabled = uso; if (uso) u.textContent = 'Em uso'; else if (tem(i.id)) u.textContent = conf[abaSk] === i.id ? 'Começar com essa arma' : 'Usar'; else u.append('Comprar por ', din(i.din, i.preco)); u.onclick = () => { if (tem(i.id)) { usa(i); avisa(i.tipo === 'pele' ? `Usando ${i.nome}` : `Usando ${i.nome}`); mostraSkins(); } else abreItem(i); };
  };

  // ---------- roleta ----------
  for (const r of todos('.roda')) r.innerHTML = roda(); let angulo = 0;
  $('chances').replaceChildren(...[...ROLETA].sort((a, b) => b[1] - a[1]).flatMap(([p, c]) => [cria('dt', '', { fuzil: 'Skin de arma principal', pistola: 'Skin de arma secundária', pele: 'Skin de personagem' }[p] || p + ' moedas'), cria('dd', '', c + '%')])); $('bChance').onclick = () => abre('fChance');
  $('bGira').onclick = () => {
    if (girando) return; const gratis = conf.giro !== hoje(); if (!gratis && conf.moedas < REGRAS.giro) { sons.nao(); avisa(`Faltam ${REGRAS.giro - conf.moedas} moedas. Você ganha jogando.`); return; }
    let s = Math.random() * 100, j = 0; while (j < ROLETA.length - 1 && (s -= ROLETA[j][1]) >= 0) j++; const p = ROLETA[j][0], n = +p, antes = conf.moedas - (gratis ? 0 : REGRAS.giro); let frase, ganhou = null; if (gratis) conf.giro = hoje(); conf.moedas = antes;
    if (n) { conf.moedas += n; frase = `Você ganhou ${n} moedas!`; } else { const l = ITENS.filter(i => i.tipo === p && !tem(i.id)); if (l.length) { ganhou = l[Math.random() * l.length | 0]; conf.tem.push(ganhou.id); frase = `Você ganhou ${ganhou.nome}!`; } else { conf.moedas += REGRAS.repetida; frase = `Você já tem todas. Ganhou ${REGRAS.repetida} moedas!`; } } guarda(); // o prêmio já está guardado antes de a roda parar
    girando = true; mostra(antes); const dur = conf.calmo ? .4 : 4.2, g = $('rodona').querySelector('.gira'); angulo = Math.ceil(angulo / 360 + (conf.calmo ? 0 : 5)) * 360 - j * 45 + (Math.random() - .5) * 30; g.style.transition = `transform ${dur}s cubic-bezier(.12,.68,.12,1)`; g.style.transform = `rotate(${angulo}deg)`; if (!conf.calmo) for (let k = 0; k < 22; k++) setTimeout(() => sons.tique(), 4000 * (1 - Math.pow(1 - k / 22, .42)));
    setTimeout(() => { girando = false; mostra(); sons.premio(); avisa(frase, 4); if (ganhou) abreItem(ganhou); }, dur * 1000 + 150);
  };

  // ---------- amigos e conversa: quem está com o jogo aberto na mesma hora ----------
  let pessoas = [], mens = [], minhas = [], nFala = 0, novas = 0, ultimaFala = 0, mandei = ''; const lidas = new Map();
  amigos.aoSala = ps => { salaPs = ps; if (espera) olhaEspera(); const l = []; let mudou = false; for (const p of ps) { if (p.sameTab || p.kind === 'agent') continue; const q = p.presence || {}, nome = limpa(typeof q.n === 'string' ? q.n : '', 12) || 'Jogador'; l.push({ peer: p.peer, nome, joga: Array.isArray(q.j), espera: Number.isFinite(q.q) && Object.hasOwn(EQUIPES, q.o) ? q.o : '' }); if (Array.isArray(q.c)) for (const m of q.c.slice(-5)) { if (!Array.isArray(m) || !Number.isFinite(m[0]) || typeof m[1] !== 'string' || m[0] <= (lidas.get(p.peer) || 0)) continue; lidas.set(p.peer, m[0]); const txt = limpa(m[1], 100); if (!txt) continue; mens.push({ nome, txt }); mens = mens.slice(-60); mudou = true; if (pagina !== 'amigos' || onde !== 'lobby') { novas++; if (onde === 'lobby') { avisa(`${nome}: ${txt}`, 4); } } sons.recado(); } }
    const s = JSON.stringify(l); if (s !== amigos.sSala || mudou) { amigos.sSala = s; pessoas = l; mostraSala(); } };
  const fala = t => { t = limpa(t, 100); if (!t) return false; if (amigos.estado !== 'dentro') { avisa('Sem conexão: a mensagem não foi enviada'); return false; } if (performance.now() - ultimaFala < 500) return false; ultimaFala = performance.now(); minhas = [...minhas, [++nFala, t]].slice(-5); amigos.manda({ c: minhas }); mens.push({ eu: true, txt: t }); mostraSala(); return true; };
  const mostraSala = () => {
    for (const e of todos('.novas')) { e.hidden = !novas; e.textContent = min(9, novas); } const letra = n => ([...n][0] || 'J').toUpperCase(); $('gente').replaceChildren(...(pessoas.length ? pessoas.slice(0, 3).map(p => { const i = cria('i', p.joga ? 'joga' : '', letra(p.nome)); i.title = p.nome; return i; }) : [cria('small', '', 'Nenhum amigo com o jogo aberto')]));
    $('lista').replaceChildren(...pessoas.map(p => { const li = cria('li'), t = cria('span'), b = cria('button', 'cheio', 'Chamar'); t.append(cria('b', '', p.nome), cria('small', '', p.joga ? 'Em partida' : p.espera ? `Esperando no ${p.espera}` : 'Na tela inicial')); b.onclick = () => { const m = conf.modo === 'treino' ? 'X1' : MODOS.find(m => m[0] === conf.modo)[1]; if (fala(`${p.nome}, bora um ${m}?`)) avisa(`Você chamou ${p.nome}. Agora escolha ${m} e toque em Jogar.`, 4); }; li.append(cria('i', p.joga ? 'joga' : '', letra(p.nome)), t, b); return li; }));
    const c = $('papo'), fundo = c.scrollHeight - c.scrollTop - c.clientHeight < 40; c.replaceChildren(...(mens.length ? mens.map(m => { const p = cria('p', m.eu ? 'eu' : ''); if (!m.eu) p.append(cria('b', '', m.nome)); p.append(m.txt); return p; }) : [cria('small', '', 'As mensagens aparecem para todo mundo que está com o jogo aberto e somem quando a página fecha.')])); if (fundo) c.scrollTop = 1e6;
  };
  $('fala').onsubmit = e => { e.preventDefault(); if (fala($('campoFala').value)) { $('campoFala').value = ''; $('papo').scrollTop = 1e6; } };

  // ---------- no endereço próprio: sala por código e tela cheia (js/sala.js) ----------
  const SALA = window.dzSala; if (SALA) {
    const mostraCodigo = () => { $('codigo').textContent = SALA.codigo; }; $('convite').hidden = false; mostraCodigo();
    $('bChama').onclick = async () => { const t = await SALA.chama(conf.modo === 'treino' ? 'X1' : MODOS.find(m => m[0] === conf.modo)[1]); if (t) avisa(t, 5); }; $('bCodigo').onclick = () => { $('campoCodigo').value = ''; $('codErro').hidden = true; abre('fCodigo'); };
    const entraSala = () => { if (!SALA.limpa($('campoCodigo').value)) { $('codErro').hidden = false; return; } SALA.entra($('campoCodigo').value); mostraCodigo(); fecha(); avisa('Você entrou na sala ' + SALA.codigo); }; $('bCodOk').onclick = entraSala; $('campoCodigo').onkeydown = e => { if (e.key === 'Enter') entraSala(); };
    $('bSalaNova').onclick = () => { SALA.nova(); mostraCodigo(); fecha(); avisa('Sala nova: ' + SALA.codigo); };
    const tela = SALA.tela, bt = $('bTela'); bt.hidden = tela.app; bt.onclick = () => tela.da ? tela.troca() : abre('fTela'); if (tela.da && !tela.app && matchMedia('(pointer:coarse)').matches) for (const b of todos('.jogar')) b.addEventListener('click', () => tela.entra());
    if (!tela.da && !tela.app) { let ja = 1; try { ja = localStorage.getItem('dz_dica'); localStorage.setItem('dz_dica', 1); } catch { /* sem memória */ } if (!ja) setTimeout(() => { if (!aberta && onde === 'lobby') abre('fTela'); }, 900); } // iPhone: mostra uma vez como jogar em tela cheia
  }

  if (!SALA && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) { // no Claude: o botão só aparece onde o aparelho deixa
    const raiz = document.documentElement, esta = () => document.fullscreenElement || document.webkitFullscreenElement, bt = $('bTela'); bt.hidden = false;
    bt.onclick = async () => { try { if (esta()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { await (raiz.requestFullscreen || raiz.webkitRequestFullscreen).call(raiz, { navigationUI: 'hide' }); screen.orientation?.lock?.('landscape')?.catch?.(() => {}); } } catch { avisa('Este aparelho não deixou abrir em tela cheia'); } };
  }

  // ---------- modos ----------
  $('modos').replaceChildren(...MODOS.map(([k, n, t]) => { const b = cria('button'); b.append(cria('b', '', n), cria('small', '', t)); b.dataset.modo = k; b.onclick = () => muda('modo', k); return b; }));

  // ---------- times: sala de espera do 2x2, 3x3 e 4x4 ----------
  // Cada um avisa o modo (o), o time (e) e desde quando espera (q). Quem chegou primeiro começa; a partida tem um número (pa) e só quem tem o mesmo número se vê.
  // gelo infinito é regra da sala: gi = [vale, quando mudou]. Na partida vale a mudança mais nova, igual para todos; na sala de espera, a escolha de quem chegou primeiro
  let regra = [0, 0, 1]; const leGelo = g => Array.isArray(g) && Number.isFinite(g[1]) && g[1] < Date.now() + 864e5 ? [g[0] ? 1 : 0, g[1], g[2] === 0 ? 0 : 1] : null, nova = (a, b) => b && (!a || b[1] > a[1] || b[1] === a[1] && b[0] > a[0]) ? b : a;
  const poeGelo = (r, diz) => { regra = r; bots.ligado = !!r[2]; remedios.semFim(r[0] || conf.modo === 'treino'); mostraGelo(); amigos.manda({ gi: r }); if (diz) remedios.fala(r[0] ? 'Gelo infinito ligado' : 'Gelo infinito desligado'); };
  const mostraGelo = () => { const chefe = !espera || espera.chefe !== false, v = onde === 'lobby' ? espera && !chefe ? espera.gelo : conf.gelo : regra[0]; for (const i of ['bModoGelo', 'bEspGelo', 'bPausaGelo']) $(i).setAttribute('aria-pressed', !!v); $('bEspBots').setAttribute('aria-pressed', !!(espera && !chefe ? espera.bots : conf.bots)); for (const i of ['bEspGelo', 'bEspBots']) $(i).classList.toggle('trava', !chefe); $('bModoGelo').style.visibility = conf.modo === 'treino' ? 'hidden' : ''; $('bPausaGelo').hidden = conf.modo === 'treino'; };
  $('bPausaGelo').onclick = () => poeGelo([regra[0] ? 0 : 1, Math.max(Date.now(), regra[1] + 1), regra[2]], true);
  for (const [i, k] of [['bModoGelo', 'gelo'], ['bEspGelo', 'gelo'], ['bEspBots', 'bots']]) $(i).onclick = () => { if (espera?.chefe === false) return avisa(`Só ${espera.dono} muda isso, porque chegou primeiro.`, 3); muda(k, conf[k] ? 0 : 1); if (espera) { anuncia(); olhaEspera(); } };
  let espera = null, partida = 0, salaPs = []; const acabadas = new Set(), outroPs = () => salaPs.filter(p => !p.sameTab && p.kind !== 'agent').map(p => { const q = p.presence || {}; return { peer: p.peer, nome: limpa(typeof q.n === 'string' ? q.n : '', 12) || 'Jogador', o: q.o, e: q.e === 1 ? 1 : 0, q: Number.isFinite(q.q) ? q.q : 0, pa: Number.isFinite(q.pa) && !acabadas.has(q.pa) ? q.pa : 0, gi: leGelo(q.gi) }; }).filter(p => p.o === conf.modo && (p.q || p.pa));
  const anuncia = () => amigos.manda({ o: conf.modo, e: espera.time, q: espera.q, pa: 0, gi: [conf.gelo, 0, conf.bots] }), saiEspera = () => { if (!espera) return; espera = null; amigos.manda({ o: '', q: null, pa: 0 }); };
  const abreEspera = () => {
    if (amigos.estado !== 'dentro') { sons.nao(); return avisa(amigos.estado === 'fora' ? 'Sem conexão com os outros jogadores.' : 'Conectando na sala. Tente de novo em instantes.', 4); }
    const { n } = EQUIPES[conf.modo], c = [0, 1].map(t => outroPs().filter(p => p.e === t).length); if (c[0] >= n && c[1] >= n) { sons.nao(); return avisa(`Essa sala já tem ${n * 2} pessoas no ${conf.modo}.`, 4); }
    espera = { time: c[0] <= c[1] ? 0 : 1, q: Date.now(), mao: false }; anuncia(); $('espTit').textContent = conf.modo; abre('fEspera'); olhaEspera();
  };
  const troca = () => { espera.time = 1 - espera.time; anuncia(); };
  const olhaEspera = () => {
    const { n } = EQUIPES[conf.modo], eu0 = salaPs.find(p => p.sameTab)?.peer || '', fila = (a, b) => a.q - b.q || (a.peer < b.peer ? -1 : 1), outro = outroPs(), l = () => [...outro.filter(p => !p.pa), { peer: eu0, eu: true, nome: conf.nome, e: espera.time, q: espera.q }].sort(fila), time = t => l().filter(p => p.e === t);
    const ja = outro.find(p => p.pa); if (ja) { const c = [0, 1].map(t => outro.filter(p => p.pa === ja.pa && p.e === t).length); if (c[espera.time] >= n) espera.time = 1 - espera.time; if (c[espera.time] >= n) { avisa(`Essa sala já tem ${n * 2} pessoas no ${conf.modo}.`, 4); return fecha(); } return entraPartida(ja.pa); }
    { const meu = time(espera.time), dele = time(1 - espera.time); if (meu.at(-1).eu && (meu.length > n || !espera.mao && meu.length - dele.length > 1)) { if (dele.length < n) troca(); else { avisa(`Essa sala já tem ${n * 2} pessoas no ${conf.modo}.`, 4); return fecha(); } } } // entraram juntos no mesmo time: o último passa para o outro
    const meu = time(espera.time), dele = time(1 - espera.time), chefe = l()[0], comBots = !!(chefe.eu ? conf.bots : chefe.gi?.[2] ?? 1), pode = comBots || meu.length && dele.length; espera.pode = pode && chefe.eu; espera.chefe = !!chefe.eu; espera.dono = chefe.nome; espera.gelo = chefe.gi?.[0] || 0; espera.bots = comBots; mostraGelo();
    for (const [i, t] of [meu, dele].entries()) $('times').children[i].lastElementChild.replaceChildren(...Array.from({ length: n }, (_, k) => cria('li', t[k] ? t[k].eu ? 'eu' : '' : 'vaga', t[k] ? t[k].nome + (t[k].eu ? ' (você)' : '') : comBots ? 'Bot' : 'Vaga')));
    $('espTxt').textContent = !pode ? 'Falta gente no outro time.' : chefe.eu ? meu.length + dele.length < n * 2 ? 'Já dá para começar, mesmo sem encher.' : 'Todo mundo aqui!' : `Esperando ${chefe.nome} começar.`; $('bEspGo').disabled = !espera.pode; $('bEspGo').textContent = espera.pode ? 'Começar' : $('espTxt').textContent; $('bEspTroca').disabled = dele.length >= n;
  };
  const entraPartida = pa => { const eu0 = salaPs.find(p => p.sameTab)?.peer || '', t = espera.time, q = espera.q, vaga = outroPs().filter(p => p.e === t && (p.pa ? p.pa === pa : true) && (p.q ? p.q < q || p.q === q && p.peer < eu0 : true)).length; espera = null; partida = pa; duelo.equipe = EQUIPES[conf.modo]; duelo.time = t; amigos.meuTime = t; amigos.max = 7; amigos.passa = p => p.pa === pa; amigos.manda({ o: conf.modo, e: t, q: null, pa }); poeGelo(outroPs().filter(p => p.pa === pa).reduce((a, p) => nova(a, p.gi), null) || [conf.gelo, Date.now(), conf.bots]); comeca(vaga); };
  $('bEspGo').onclick = () => { if (espera?.pode) entraPartida(Math.floor(Date.now() % 1e9 * 1000 + Math.random() * 1000)); }; $('bEspTroca').onclick = () => { if (!espera) return; espera.mao = true; troca(); olhaEspera(); };
  $('bEspChama').onclick = async () => { if (!SALA) return avisa('Chame quem está com o jogo aberto na página Amigos.', 4); const t = await SALA.chama(MODOS.find(m => m[0] === conf.modo)[1]); if (t) avisa(t, 5); };
  const joga = () => { if (EQUIPES[conf.modo]) return abreEspera(); duelo.equipe = null; amigos.meuTime = null; amigos.max = 3; amigos.passa = p => p.o === 'x1'; if (conf.modo === 'x1') { amigos.manda({ o: 'x1', q: null, pa: 0 }); poeGelo(salaPs.filter(p => !p.sameTab && p.presence?.o === 'x1' && Array.isArray(p.presence.j)).reduce((a, p) => nova(a, leGelo(p.presence.gi)), null) || [conf.gelo, Date.now(), 1]); } else { regra = [0, 0, 1]; remedios.semFim(true); } comeca(); };

  // ---------- configurações ----------
  const AJ = [['som', 'Som'], ['grafico', 'Gráfico'], ['botoes', 'Botões da tela'], ['mira', 'Câmera e mira'], ['acesso', 'Acessibilidade']], ajuste = k => { for (const e of todos('[data-aj]')) e.hidden = e.dataset.aj !== k; $('menuAj').replaceChildren(...AJ.map(([q, n]) => { const b = cria('button', '', n); b.setAttribute('aria-pressed', q === k); b.onclick = () => ajuste(q); return b; })); }; ajuste('som');
  for (const r of todos('[data-v]')) r.oninput = () => { muda(r.dataset.v, +r.value); if (r.dataset.v === 'vMenu' || r.dataset.v === 'vGeral') sons.clique(); else if (r.dataset.v === 'vTiros') sons.tiro(ARMAS[conf.a_fuzil]); else if (r.dataset.v === 'vPassos') sons.passo(); };
  for (const b of todos('[data-op]')) b.onclick = () => muda(b.dataset.op, +b.dataset.x); for (const b of todos('[data-cor]')) { b.style.setProperty('--c', b.dataset.cor); b.onclick = () => muda('cor', b.dataset.cor); }
  for (const b of todos('[data-graf]')) b.onclick = () => { $('grafico').querySelector(`[data-g=${b.dataset.graf}]`).click(); mostra(); };
  const gira = cena.girar; cena.girar = (x, y) => { const k = (cena.perto > .5 ? conf.sensMira : conf.sens) / 100 * (window.deitado?.e || 1); x *= k; y *= k;
    if (corpo.classList.contains('pc') || cena.livre) return gira(x, y); const j = cena.perto > .5 ? .45 : .65; restoX += x * (1 - j); restoY += y * (1 - j); gira(x * j, y * j); }; // 100% é a sensibilidade de sempre
  let restoX = 0, restoY = 0; const escorre = dt => { // no dedo, o resto do movimento sai nos quadros seguintes: a mira desliza em vez de andar aos trancos. A distância total é a mesma
    if (!restoX && !restoY) return; const j = 1 - Math.exp(-dt / (cena.perto > .5 ? .040 : .022)), x = Math.abs(restoX) < .05 ? restoX : restoX * j, y = Math.abs(restoY) < .05 ? restoY : restoY * j; restoX -= x; restoY -= y; gira(x, y); };
  $('bArruma').onclick = () => { jogo.controles.editar(true); eu.arrumando = true; };
  const voltaJogo = () => { sobre = false; corpo.classList.remove('sobre'); abre('fPausa'); }; $('bVoltaJogo').onclick = voltaJogo;

  // ---------- apelido ----------
  const salvaNome = () => { muda('nome', limpa($('campoNome').value.replace(/[^\p{L}\p{N} _.-]/gu, ''), 12) || 'Jogador'); fecha(); };
  $('perfil').onclick = () => { $('campoNome').value = conf.nome === 'Jogador' ? '' : conf.nome; abre('fNome'); }; $('bNomeOk').onclick = salvaNome; $('campoNome').onkeydown = e => { if (e.key === 'Enter') salvaNome(); };

  const mostra = (moedas = conf.moedas) => {
    $('apelido').textContent = conf.nome; $('inicial').textContent = [...conf.nome][0].toUpperCase(); $('dM').querySelector('b').textContent = moedas.toLocaleString('pt-BR'); $('dD').querySelector('b').textContent = conf.dia.toLocaleString('pt-BR'); $('modoNome').textContent = MODOS.find(m => m[0] === conf.modo)[1]; duelo.nome = conf.nome === 'Jogador' ? '' : conf.nome;
    nomeia(); const a = ARMAS[conf['a_' + conf.arma]], livre = conf.giro !== hoje(), g = $('bGira'); $('armaNome').textContent = a.nome; $('armaFoto').src = a.foto; $('giroTxt').textContent = livre ? '1 giro grátis' : 'Grátis de novo amanhã'; g.replaceChildren(); if (girando) g.textContent = 'Girando'; else if (livre) g.textContent = 'Girar grátis'; else g.append('Girar por ', din('m', REGRAS.giro)); g.disabled = girando;
    const marca = (q, x) => { for (const b of todos(`[data-${q}]`)) b.setAttribute('aria-pressed', b.dataset[q] === String(x)); }; marca('modo', conf.modo); marca('cor', conf.cor); marca('graf', $('grafico').querySelector('[aria-pressed=true]')?.dataset.g); for (const b of todos('[data-op]')) b.setAttribute('aria-pressed', conf[b.dataset.op] === +b.dataset.x);
    for (const r of todos('[data-v]')) { r.value = conf[r.dataset.v]; r.previousElementSibling.textContent = conf[r.dataset.v] + '%'; } corpo.style.setProperty('--mira', conf.cor); for (const [c, k] of [['comfps', 'fps'], ['miraG', 'miraG'], ['dalt', 'dalt'], ['calmo', 'calmo']]) corpo.classList.toggle(c, !!conf[k]); cena.limite = conf.limite; cena.calmo = conf.calmo; window.deitado?.lado(conf.lado); $('bCamera').setAttribute('aria-pressed', !!conf.camera); cena.mouse = conf.mouse / 100; document.documentElement.style.fontSize = conf.texto ? '18.5px' : '16px';
  }, muda = (k, x) => { conf[k] = x; guarda(); mostra(); mostraGelo(); };

  // ---------- palco azul com o boneco; arrastar gira ----------
  const palcoS = new T.Scene(), mapaS = cena.s, cam = cena.cam, sol = new T.DirectionalLight('#fff', 2.6), contra = new T.DirectionalLight('#bfe0ff', 1.5), chao = new T.Group(); palcoS.add(new T.HemisphereLight('#ffffff', '#6f95d8', 1.7), sol, sol.target, contra, contra.target, chao);
  { const m = (g, o, y) => { const e = new T.Mesh(g.rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: o, depthWrite: false, toneMapped: false })); e.position.y = y; chao.add(e); return e; }; m(new T.CircleGeometry(.80, 56), .22, 0); m(new T.RingGeometry(.74, .80, 56), .45, .001); const g = document.createElement('canvas').getContext('2d'); g.canvas.width = g.canvas.height = 64; const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#0a1c5cb0'); q.addColorStop(1, '#0a1c5c00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const s = m(new T.PlaneGeometry(1.1, 1.1), 1, .002); s.material.map = new T.CanvasTexture(g.canvas); s.material.map.colorSpace = T.SRGBColorSpace; }
  let fw = 0, fh = 0, fTex = null; const fundo = () => { const w = innerWidth, h = innerHeight; if (w === fw && h === fh) return; fw = w; fh = h; const c = document.createElement('canvas'), k = 1.5, g = c.getContext('2d'), R = hypot(w, h); c.width = w * k; c.height = h * k; g.scale(k, k); const ox = w / 2, oy = h * .5, q = g.createRadialGradient(ox, oy * .9, 0, ox, oy * .9, R * .62); q.addColorStop(0, '#3fa9ff'); q.addColorStop(.55, '#1c68e4'); q.addColorStop(1, '#1b3bb0'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff16'; for (let i = 0; i < 20; i++) { const a = i * PI / 10; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + cos(a) * R, oy + sin(a) * R); g.lineTo(ox + cos(a + .15) * R, oy + sin(a + .15) * R); g.fill(); } fTex?.dispose(); fTex = new T.CanvasTexture(c); fTex.colorSpace = T.SRGBColorSpace; palcoS.background = fTex; };
  const noPalco = sim => { const s = sim ? palcoS : mapaS; if (cena.s === s) return; cena.s = s; s.add(B.b.raiz); B.b.raiz.visible = true; };
  for (const p of todos('.palco')) { p.onpointerdown = e => { dedo = e.pointerId; px = e.clientX; vaz = 0; try { p.setPointerCapture(dedo); } catch { /* segue */ } }; p.onpointermove = e => { if (e.pointerId !== dedo) return; const x = (e.clientX - px) * -.0085; az += x; vaz = x * 60; px = e.clientX; }; p.onpointerup = p.onpointercancel = () => { dedo = null; }; }
  const filma = real => {
    fundo(); const e = ['inicio', 'skins', 'armas'].includes(pagina) ? $('p' + pagina[0].toUpperCase() + pagina.slice(1)).querySelector('.palco') : null; B.b.raiz.visible = chao.visible = !!e; if (!e) return; if (dedo === null) { az += vaz * real; vaz *= Math.exp(-real / .35); } foca += ((pagina === 'skins' && abaSk !== 'pele' || pagina === 'armas' ? 1 : 0) - foca) * (1 - Math.exp(-real / .12)); detalhe(0);
    const q = e.getBoundingClientRect(), w = innerWidth, h = innerHeight, t = 2 * Math.tan(16 * PI / 180), alt = 2.05 - .95 * foca, larg = 1.25 - .1 * foca, D = max(alt * h / max(90, q.height), larg * h / max(90, q.width)) / t, p = B.pos, a = PI + az; chao.position.copy(p); v.set(p.x, p.y + .93 + .33 * foca, p.z); d.set(sin(a), .10, cos(a)).normalize(); cam.position.copy(v).addScaledVector(d, D); cam.lookAt(v); cam.fov = 32; cam.setViewOffset(w, h, w / 2 - (q.left + q.right) / 2, h / 2 - (q.top + q.bottom) / 2, w, h);
    sol.position.set(p.x + sin(a - .7) * 4, p.y + 5, p.z + cos(a - .7) * 4); contra.position.set(p.x + sin(a + 2.6) * 4, p.y + 3, p.z + cos(a + 2.6) * 4); sol.target.position.copy(v); contra.target.position.copy(v);
  };

  // ---------- placar e vida na partida ----------
  $('acoes').prepend($('vida')); for (const e of todos('#placa em')) e.append(...Array.from({ length: REGRAS.meta }, () => cria('i')));
  let placaS = null; const placa = () => {
    const E = onde !== 'lobby' && duelo.equipe, l = conf.modo === 'x1' && onde !== 'lobby' ? amigos.lista : [], n = E ? 2 : l.length, s = E ? `Seu time|${duelo.pontos[duelo.time]}|${duelo.pontos[1 - duelo.time]}|Inimigos` : n ? n > 1 ? `Eliminou|${duelo.fiz}|${duelo.levei}|Caiu` : `Você|${duelo.fiz}|${duelo.levei}|${l[0].nome || 'Inimigo'}` : conf.modo === 'treino' && onde !== 'lobby' ? 'treino' : ''; if (s === placaS) return; placaS = s; $('placa').hidden = !n; $('vida').hidden = !s; if (!n) return;
    const [a, b] = $('placa').children, p = (e, nome, x) => { e.querySelector('small').textContent = nome; e.querySelector('b').textContent = x; [...e.querySelector('em').children].forEach((i, j) => i.classList.toggle('cheia', j < (E ? Math.floor(x * REGRAS.meta / E.meta) : x))); }; if (E) { p(a, 'Seu time', duelo.pontos[duelo.time]); p(b, 'Inimigos', duelo.pontos[1 - duelo.time]); return; } p(a, n > 1 ? 'Eliminou' : 'Você', duelo.fiz); p(b, n > 1 ? 'Caiu' : l[0].nome || 'Inimigo', duelo.levei);
  };

  // ---------- munição: quanto tem em cada arma e a barrinha de recarregar ----------
  const contas = [['bArma', 'fuzil'], ['bPistola', 'pistola']].map(([b, l]) => { const e = cria('em'); $(b).append(e); return [e, l, $(b)]; }); B.aoRecarregar = n => sons.recarrega(n); duelo.aoAbater = capa => sons.abate(capa); remedios.aoPegar = () => sons.pega(); remedios.aoUsar = t => sons.cura(t === 'inala'); remedios.aoCurar = () => sons.curou(); { const perto = (x, z) => 1 / (1 + (hypot(x - B.pos.x, z - B.pos.z) / 9) ** 2); gelo.aoSubir = (x, z) => sons.gelo(perto(x, z)); gelo.aoBater = (x, z) => sons.lasca(perto(x, z)); gelo.aoQuebrar = (x, z) => sons.quebra(perto(x, z)); }
  document.addEventListener('keydown', e => { if (onde !== 'partida' || parado() || e.repeat) return; if (e.code === 'Digit4') remedios.usar('kit'); else if (e.code === 'Digit5') remedios.usar('inala'); else if (e.code === 'KeyG') remedios.usar('gelo'); });
  const municao = () => {
    for (const [e, l, b] of contas) { const n = B.balas(l), s = n === null ? '' : String(n); if (e.textContent !== s) { e.textContent = s; b.classList.toggle('seca', n !== null && n <= Math.ceil(B.ficha[l].pente * .25)); } }
    const u = remedios.usando, r = B.recarga || u, q = $('enche'), n = B.balas(B.atual); if (q.hidden !== !r) { q.hidden = !r; q.classList.toggle('cura', !!u); $('bRecarrega').setAttribute('aria-pressed', !!B.recarga); } if (r) { q.style.top = cena.meio + 'px'; q.firstChild.style.transform = `scaleX(${min(1, r.t).toFixed(3)})`; } const cheia = String(n === null || n >= B.ficha[B.atual].pente); if ($('bRecarrega').getAttribute('aria-disabled') !== cheia) $('bRecarrega').setAttribute('aria-disabled', cheia);
  };

  // ---------- partida ----------
  const solta = () => { for (const i of ['bAuto', 'bMira', 'bAgacha']) if ($(i).getAttribute('aria-pressed') === 'true') $(i).click(); };
  const comeca = vaga => {
    depois = null; fecha(); cena.prender?.(); $('aviso').hidden = true; if (duelo.equipe) bots.comeca(partida, duelo.equipe.n); onde = 'conta'; falta = 3; mostraGelo(); tempo = acertos = capas = 0; fim = null; solta(); corpo.classList.remove('lobby'); corpo.classList.toggle('treinando', conf.modo === 'treino'); $('treino').hidden = conf.modo !== 'treino'; noPalco(false); detalhe(); veste(); duelo.fiz = duelo.levei = fiz = levei = 0;
    if (conf.modo !== 'treino') amigos.abrir(true); arruma(); semRival = 0; duelo.treino = conf.modo === 'treino' ? bot : null; bot.revive(); duelo.zera(conf.modo === 'treino'); { const l = IDS.filter(i => ARMAS[i].lugar === 'fuzil' && !ARMAS[i].luneta); equipar(bot.B, 'fuzil', l[Math.random() * l.length | 0]); equipar(bot.B, 'pistola', 'usp'); } bot.B.colocar(0, 22, PI); if (duelo.equipe) nascer(vaga); else if (conf.modo === 'x1' && amigos.lista.length) nascer(); else { B.colocar(0, -24, 0); cena.giroY = -PI; cena.giroX = .09; } B.usar(conf.arma); B.encher(); bot.B.encher(); tiros0 = B.tiros; ouvidos.clear();
  };
  const volta = () => { cena.soltarMouse?.(); onde = 'lobby'; $('conta').textContent = ''; $('treino').hidden = true; solta(); duelo.treino = null; bots.para(); amigos.abrir(false); if (partida) acabadas.add(partida); partida = 0; duelo.equipe = null; amigos.manda({ o: '', q: null, pa: 0, gi: null }); duelo.passo(0); $('recado').textContent = ''; sobre = false; corpo.classList.remove('treinando', 'sobre'); corpo.classList.add('lobby'); bot.b.raiz.visible = false; B.colocar(...LUGAR); az = -.28; vaz = 0; noPalco(true); vai('inicio'); };
  let semRival = 0; const relogio = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
  const acaba = r => {
    const n = B.tiros - tiros0, treino = conf.modo === 'treino', ganho = treino ? min(REGRAS.treinoMax, acertos + capas * 2) : fiz * REGRAS.eliminacao + (r === 'ganhou' ? REGRAS.vitoria : 0), L = treino ? [['Tempo', relogio(tempo)], ['Tiros', n], ['Acertos', n ? `${acertos} (${Math.round(acertos / n * 100)}%)` : 0], ['Na cabeça', capas], ['Abates', duelo.abates]] : [...(duelo.equipe ? [['Placar', `${duelo.pontos[duelo.time]} a ${duelo.pontos[1 - duelo.time]}`]] : []), ['Eliminações', fiz], ['Vezes que caiu', levei], ['Tempo', relogio(tempo)], ['Tiros', n]];
    conf.moedas += ganho; guarda(); mostra(); $('fimTit').textContent = r === 'ganhou' ? 'Vitória!' : r === 'perdeu' ? 'Derrota' : treino ? 'Fim do treino' : r === 'vazio' ? 'O outro time saiu' : 'Você saiu'; $('fimLista').replaceChildren(...L.flatMap(([a, x]) => [cria('dt', '', a), cria('dd', '', x)])); $('fimGanho').lastElementChild.textContent = ganho ? `Você ganhou ${ganho} moedas` : 'Nenhuma moeda desta vez'; volta(); abre('fFim'); if (ganho) sons.premio();
  };
  const pausa = () => { if (aberta || onde === 'lobby') return; mostraGelo(); cena.soltarMouse?.(); $('pausaTxt').textContent = conf.modo === 'treino' ? 'O treino espera você voltar.' : 'A partida continua: os outros ainda podem acertar você.'; abre('fPausa'); };
  $('bCamera').onclick = () => muda('camera', conf.camera ? 0 : 1);
  $('bPausa').onclick = pausa; cena.aoSoltarMouse = () => { if (onde !== 'lobby' && !parado()) pausa(); }; // no computador, Esc solta o mouse e já abre a pausa
  $('fPausa').querySelector('[data-fecha]').addEventListener('click', () => cena.prender?.()); $('bPausaAj').onclick = () => { depois = null; fecha(); sobre = true; corpo.classList.add('sobre'); vai('ajustes'); }; $('bSair').onclick = () => { depois = null; fecha(); acaba('saiu'); }; $('bDeNovo').onclick = joga; for (const b of todos('.jogar')) b.onclick = joga;

  // na tela inicial, na contagem e na pausa ele não obedece aos controles
  const anda = B.atualizar.bind(B), pula = B.pular; B.pular = () => { if (onde === 'partida' && !parado()) pula(); };
  B.atualizar = (dt, c) => { if (onde === 'partida' && !parado()) return anda(dt, c); const l = onde === 'lobby', o = l ? PI : c.olha; if (l) v.set(B.pos.x + sin(o) * 20, 1.45, B.pos.z + cos(o) * 20); anda(dt, { ...c, x: 0, z: 0, v: 0, agachado: false, mira: false, tiro: false, olha: o, olhaMira: o, alvo: l ? v : c.alvo }); };

  // ---------- sons da partida: olha os contadores de cada boneco e toca mais baixo quando está longe ----------
  const ouvidos = new Map(), ouve = (Q, meu) => { let k = ouvidos.get(Q); if (!k) ouvidos.set(Q, k = { tiros: Q.tiros, pe: 0, ar: false }); let f = 1, lado = 0; if (!meu) { const x = Q.pos.x - B.pos.x, z = Q.pos.z - B.pos.z, l = hypot(x, z); f = 1 / (1 + (l / 9) ** 2); lado = l > 1 ? (x * cos(cena.giroY) - z * sin(cena.giroY)) / l * .8 : 0; } if (Q.tiros > k.tiros) sons.tiro(Q.ficha[Q.atual] || {}, meu ? 1 : max(.06, f ** .6), lado); k.tiros = Q.tiros; const pe = Math.floor(Q.fase * 2); if (pe !== k.pe && Q.andando && !Q.voando && Q.rapidez > .5) sons.passo(min(1, .25 + Q.rapidez / 7) * (Q.agacha > .5 ? .35 : 1) * f, lado); k.pe = pe; if (k.ar && !Q.voando) sons.passo(1.3 * f, lado); k.ar = Q.voando; };
  const acertoEl = $('acerto'); new MutationObserver(() => { if (acertoEl.textContent) sons.acerto(acertoEl.classList.contains('capa')); }).observe(acertoEl, { childList: true });
  const L3 = ['fuzil', 'pistola', 'faca'], roupas = () => { for (const a of amigos.lista) { const k = Array.isArray(a.dados?.k) ? a.dados.k.slice(0, 3).map(n => ITENS[n | 0]) : [], w = L3.map((l, i) => { const id = IDS[(Array.isArray(a.dados?.w) ? a.dados.w[i] : -1) | 0]; return id && ARMAS[id].lugar === l ? id : ['ak', 'deagle', 'katana'][i]; }), s = k.map(i => i?.id) + '|' + w; if (a.roupa === s) continue; a.roupa = s; const de = t => k.find(i => i?.tipo === t); pintarPele(a.b, de('pele')); w.forEach((id, i) => equipar(a.B, L3[i], id, i < 2 ? de(L3[i]) : null)); } };

  duelo.aoAcertar = (x, parte) => { if (conf.modo !== 'treino' || onde !== 'partida') return; acertos++; if (parte === 'cabeca') capas++; };
  B.geloFica = () => !!conf.geloFica && (remedios.infinito || remedios.tem.gelo > 0); bots.armas = IDS.map((_, i) => i).filter(i => ['fuzil', 'sub'].includes(ARMAS[IDS[i]].classe) && ARMAS[IDS[i]].modo === 'auto'); let rede = 9; amigos.abrir(false); mostra(); mostraGelo(); mostraSala(); B.comecarCom(conf.arma); volta(); window.lobby = eu; Object.defineProperty(eu, 'onde', { get: () => onde }); Object.assign(eu, { vai, sons, ITENS, ROLETA, ARMAS, IDS, ouvidos });
  eu.passo = (dt, real) => { escorre(real); if (onde !== 'lobby' && conf.modo !== 'treino') { let r = regra; for (const a of amigos.lista) r = nova(r, leGelo(a.dados?.gi)); if (r !== regra) poeGelo(r, onde === 'partida' && r[0] !== regra[0]); }
    cena.primeira = !!conf.camera && onde !== 'lobby' && !duelo.morto; if (onde === 'lobby') cena.p1 = 0; // eliminado, a câmera sai dos olhos para ele ver a queda
    if (eu.arrumando && !corpo.classList.contains('editando')) eu.arrumando = false;
    if ((rede += real) > .5) { rede = 0; const n = pessoas.length, k = ['pele', 'fuzil', 'pistola'].map(t => ITENS.indexOf(item(conf[t]))), w = L3.map(l => IDS.indexOf(conf['a_' + l])), s = duelo.nome + k + w + amigos.estado; $('rede').textContent = amigos.estado === 'dentro' ? n ? '' : (SALA ? 'Ninguém além de você nesta sala.' : 'Ninguém além de você agora. Para chamar alguém, convide pelo e-mail no botão Compartilhar do Claude.') : amigos.estado === 'fora' ? 'Sem conexão. Para ver os amigos, entre na sua conta do Claude e abra pelo convite.' : SALA?.cheia ? 'Essa sala está cheia. Crie outra ou entre com outro código.' : 'Conectando…'; if (amigos.estado === 'dentro' && s !== mandei) { mandei = s; amigos.manda({ n: duelo.nome || '', k, w, ...(minhas.length ? { c: minhas } : {}) }); } }
    if (espera && aberta !== 'fEspera') saiEspera(); if (onde === 'lobby') { filma(real); return true; }
    if (onde === 'conta') { const a = Math.ceil(falta); falta -= real; const n = Math.ceil(falta); if (n !== a || falta > 2.95) sons.tique(); $('conta').textContent = n > 0 ? n : ''; if (n <= 0) { onde = 'partida'; tiros0 = B.tiros; } }
    const treino = conf.modo === 'treino'; if (treino && parado()) return true; // no treino a pausa para tudo
    if (onde === 'partida') tempo += real; ouve(B, true); if (amigos.lista.length) { roupas(); for (const a of amigos.lista) ouve(a.B); } else ouve(bot.B);
    municao(); placa(); if (treino) { const n = B.tiros - tiros0, [h, t] = $('treino').children, r = relogio(tempo), s = n ? `${acertos} de ${n} acertos` : 'Acerte o boneco'; if (h.textContent !== r) h.textContent = r; if (t.textContent !== s) t.textContent = s; }
    else { fiz = max(fiz, duelo.fiz); levei = max(levei, duelo.levei); } // guarda o placar: ele zera quando o inimigo sai
    if (treino) return false; if (duelo.equipe && !fim) { const [m, e] = [duelo.pontos[duelo.time], duelo.pontos[1 - duelo.time]]; semRival = amigos.lista.some(a => !a.aliado) ? 0 : semRival + real; if (m >= duelo.equipe.meta) fim = 'ganhou'; else if (e >= duelo.equipe.meta) fim = 'perdeu'; else if (semRival > 20) fim = 'vazio'; tFim = 1.6; return false; }
    if (!fim) { const l = amigos.lista; if (duelo.fiz >= REGRAS.meta) fim = 'ganhou'; else if (l.length && (duelo.levei >= REGRAS.meta && l.length === 1 || l.some(a => Number(a.dados?.f) >= REGRAS.meta))) fim = 'perdeu'; tFim = 1.6; } else if ((tFim -= real) <= 0) acaba(fim);
    return false;
  };
  return eu;
};
