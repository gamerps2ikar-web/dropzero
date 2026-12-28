// Liga tudo: carrega o boneco, lê o toque e o teclado, escolhe o movimento e desenha.
import { comRosto } from './roupa.js';
import { tinta } from './aparelho.js';
import { baixar, lerBoneco, montar } from './boneco.js';
import { Boneco, COLDRE, SOLTO } from './movimento.js';
import { criarFuzil, criarPistola, criarColdre, criarClarao } from './arma.js';
import { criarPontos } from './pontos.js';
import { criarCena } from './cena.js';
import { MARCHAS } from './marcha.js';
import { criarControles } from './controles.js';
import { criarManete } from './manete.js';
import { criarTeclas } from './teclas.js';
// botão que responde no instante em que o dedo encosta, mesmo com outro dedo já na tela (o "clique" do celular só existe com um dedo de cada vez)
const toca = (el, f) => { let foi = false; el.addEventListener('pointerdown', e => { if (e.button > 0) return; foi = true; f(e); }); el.addEventListener('keydown', () => { foi = false; }); el.addEventListener('click', e => { if (foi) { foi = false; return; } f(e); }); };
const T = window.THREE, $ = i => document.getElementById(i), { hypot, sin, cos, min, max } = Math, MOUSE = [.18, .20]; // MOUSE: quanto vale cada ponto do mouse perto de um ponto do dedo; por cima entra a sensibilidade X e Y das configurações

// op: { mundo, cenario, inicio: [x, z, vira], limite(pos), depois(jogo) -> a cada quadro } para o link do mapa; sem nada é a pista cinza
let op = {};
function erro(e) { console.error(e); $('carga').classList.remove('some'); $('cargaTxt').textContent = /webgl/i.test(e?.message) ? 'O 3D está desligado neste navegador. Atualize o navegador ou ligue a aceleração de hardware nas configurações dele.' : 'Não consegui carregar o boneco. Recarregue a página para tentar de novo.'; }

// cinza do boneco; "corte" some com o que estiver colado na câmera (cabeça e ombro, na mira de perto) sem tirar a sombra dele
const corte = { value: 0 }, olhos = { value: 0 }, pele = () => { const m = tinta({ vertexColors: true, roughness: .62, metalness: 0 }); m.onBeforeCompile = s => { s.uniforms.corte = corte; s.uniforms.olhos = olhos; s.vertexShader = 'attribute vec4 soBraco;\nvarying float vBraco;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBraco = soBraco.x;'); s.fragmentShader = 'uniform float corte, olhos;\nvarying float vBraco;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (length(vViewPosition) < corte || olhos > .5 && vBraco < .5) discard;'); }; return comRosto(m); };

async function iniciar(salvo) {
  if (!T) throw new Error('three.js não carregou');
  const TOTAL = 1062000, buf = await baixar('dados/boneco.json', n => { const p = min(99, n / TOTAL * 100); $('barra').style.width = p + '%'; $('cargaTxt').textContent = `Baixando… ${p | 0}%`; });
  const cena = criarCena($('tela'), op); cena.giroY = (op.inicio?.[2] || 0) - Math.PI; cena.ombro = 1; const malha = lerBoneco(buf), b = montar(malha, pele());
  const claro = tinta({ color: '#8f9296', roughness: .5 }), escuro = tinta({ color: '#5a5e63', roughness: .5 });
  const arma = criarFuzil(claro, escuro), pistola = criarPistola(claro, escuro), coldre = criarColdre(escuro); b.raiz.add(arma, pistola); coldre.casca.position.copy(COLDRE.p); coldre.casca.quaternion.copy(COLDRE.q); b.O.coxaD.add(coldre.casca, coldre.tiras); cena.s.add(b.raiz);
  const manete = cena.manete = criarManete(); const B = new Boneco(b, arma, pistola, cena.mundo); const luzes = { fuzil: criarClarao(arma, .026, .522), pistola: criarClarao(pistola, .024, .137, pistola.children[0]) }; B.aoAtirar = q => { luzes[q]?.brilha(); if (!cena.livre) cena.giroX -= B.ficha[q].sobe; manete.vibra(q === 'fuzil' ? .25 : .45, .55, q === 'fuzil' ? 55 : 90); navigator.vibrate?.(q === 'fuzil' ? 12 : 22); };
  if (op.inicio) B.colocar(...op.inicio); let agacha = false, deita = false, escala = 1; const OP = k => !!cena.op?.[k];
  if (salvo?.arma === 'fuzil' || salvo?.arma === 'pistola') B.comecarCom(salvo.arma);

  // ---------- botões ----------
  let auto = false; const correSo = sim => { if (sim === auto) return; auto = sim; if (sim) agacha = deita = false; $('bAuto').setAttribute('aria-pressed', sim); }; toca($('bAuto'), () => correSo(!auto)); // corre sozinho para onde a câmera olha; mexer no analógico desliga
  let tAgacha = 0, tCorre = 0; toca($('bAgacha'), () => { agacha = deita || agSeg() || !agacha; deita = false; if (agacha) correSo(false); tAgacha = performance.now(); }); // agachou: para de correr sozinho
  if ($('bDeita')) toca($('bDeita'), () => { if (B.voando) return; deita = !deita; agacha = !deita; if (deita) correSo(false); else tAgacha = performance.now(); }); // de bruços; tocar de novo volta para agachado
  // agachadinha: atirando com o botão de agachar segurado, ele fica abaixando e levantando sozinho; soltou, fica em pé
  let segura = 0, dedoAg = null, danca = 0, camAg = 0; const agSeg = () => OP(dedoAg === 'c' ? 'pcAg' : 'agSeg'), pegaAg = d => { segura = performance.now(); dedoAg = d; danca = 0; }, largaAg = d => { if (!segura || d !== dedoAg) return; if (danca || agSeg()) agacha = false; segura = 0; dedoAg = null; };
  $('bAgacha').addEventListener('pointerdown', e => { if (!(e.button > 0)) pegaAg(e.pointerId); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => largaAg(e.pointerId));
  addEventListener('blur', () => largaAg(dedoAg));
  cena.levanta = () => { agacha = deita = false; }; const pula = () => { if (deita) { deita = agacha = false; return; } agacha = false; B.pular(); }; toca($('bPula'), pula); // agachado, ele levanta e pula
  toca($('bArma'), () => cena.pegaLonga ? cena.pegaLonga('fuzil') : B.alternar('fuzil')); if ($('bArma2')) toca($('bArma2'), () => cena.pegaLonga?.('fuzil2')); /* primária e secundária */ toca($('bPistola'), () => B.alternar('pistola')); if ($('bFaca')) toca($('bFaca'), () => B.alternar('faca'));
  const grupo = (id, f) => { const l = [...$(id).children], poe = e => { l.forEach(o => o.setAttribute('aria-pressed', o === e)); f(e); }; for (const e of l) toca(e, () => poe(e)); return () => poe(l[0]); };
  const tempoNormal = grupo('tempo', e => { escala = +e.dataset.t; });

  // ---------- câmera ADM ----------
  let sobe = 0, voa = true; const analogico = grupo('quem', e => { voa = e.dataset.q === 'camera'; $('rotulo').textContent = cena.livre && voa ? 'Voar' : 'Andar e correr'; });
  const adm = sim => { cena.soltar(sim, B.pos); $('adm').hidden = !sim; $('bAdm').setAttribute('aria-pressed', sim); analogico(); sobe = 0; if (!sim) { tempoNormal(); if (vePontos) verPontos(false); } };
  toca($('bAdm'), () => adm(!cena.livre));
  for (const [id, v] of [['bSobe', 1], ['bDesce', -1]]) { const e = $(id); e.onpointerdown = a => { sobe = v; e.setPointerCapture(a.pointerId); }; e.onpointerup = e.onpointercancel = e.onlostpointercapture = () => { if (sobe === v) sobe = 0; }; }

  // ---------- personalizar os controles ----------
  const controles = criarControles(); toca($('bControles'), () => { if (cena.livre) adm(false); mirar = false; controles.editar(true); });

  // ---------- mira e tiro: segurar atira sem parar, e arrastar o mesmo dedo gira a câmera ----------
  let mirar = false, tiro = null, toquinho = false, tx = 0, ty = 0, bx = 0, by = 0; const bT = $('bTiro'), bola = bT.querySelector('svg'); const podeMirar = () => (B.alvo || !B.sem.fuzil) && B.alvo !== 'faca' && B.alvo !== 'gelo' && (B.alvo !== 'pistola' || !!pistola.userData.mira.instalada); // a pistola só mira de perto quando tiver uma mira instalada
  if ($('bRecarrega')) toca($('bRecarrega'), () => B.recarregar());
  // com a opção "segurar", a mira só fica aberta enquanto o dedo está no botão, e arrastar esse dedo gira a câmera
  let dedoMira = null, mx0 = 0, my0 = 0; const bM = $('bMira'), paraMira = () => { if (dedoMira === null) return; dedoMira = null; mirar = false; }; bM.addEventListener('pointermove', e => { if (e.pointerId !== dedoMira) return; cena.girar(e.clientX - mx0, e.clientY - my0); mx0 = e.clientX; my0 = e.clientY; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) bM.addEventListener(n, e => { if (e.pointerId === dedoMira) paraMira(); });
  // olhadinha: segurar e arrastar olha em volta sem mudar para onde ele corre
  let dedoOlho = null; const bO = $('bOlho'), paraOlho = () => { if (dedoOlho === null) return; dedoOlho = null; cena.espiar(false); bO.setAttribute('aria-pressed', false); }; if (bO) { let ox = 0, oy = 0; bO.addEventListener('pointerdown', e => { if (dedoOlho !== null || e.button > 0) return; dedoOlho = e.pointerId; ox = e.clientX; oy = e.clientY; try { bO.setPointerCapture(dedoOlho); } catch { /* segue */ } mirar = false; cena.espiar(true); bO.setAttribute('aria-pressed', true); }); bO.addEventListener('pointermove', e => { if (e.pointerId !== dedoOlho) return; cena.girar(e.clientX - ox, e.clientY - oy); ox = e.clientX; oy = e.clientY; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) bO.addEventListener(n, e => { if (e.pointerId === dedoOlho) paraOlho(); }); }
  toca(bM, e => { if (!podeMirar()) return; if (OP('miraSeg') && e.type === 'pointerdown') { if (dedoMira !== null) return; dedoMira = e.pointerId; mx0 = e.clientX; my0 = e.clientY; try { bM.setPointerCapture(dedoMira); } catch { /* segue */ } mirar = true; if (!B.alvo) B.usar('fuzil'); return; } mirar = !mirar; if (mirar && !B.alvo) B.usar('fuzil'); });
  bT.onpointerdown = e => { if (tiro !== null || e.button > 0) return; tiro = e.pointerId; toquinho = true; tx = bx = e.clientX; ty = by = e.clientY; bT.setPointerCapture(tiro); bT.classList.add('puxando'); };
  bT.onpointermove = e => { if (e.pointerId !== tiro) return; cena.girar(e.clientX - tx, e.clientY - ty); tx = e.clientX; ty = e.clientY; const ax = tx - bx, ay = ty - by, k = min(1, 95 / (hypot(ax, ay) || 1)); bola.style.translate = `${(ax * k).toFixed(1)}px ${(ay * k).toFixed(1)}px`; }; // o botão acompanha o dedo
  const paraTiro = () => { tiro = null; bola.style.translate = ''; bT.classList.remove('puxando'); }; bT.onpointerup = bT.onpointercancel = bT.onlostpointercapture = e => { if (e.pointerId === tiro) paraTiro(); };
  // segundo botão de atirar: fica parado e não gira a câmera, para mirar com o outro dedo
  let tiro2 = null; const bT2 = $('bTiro2'), paraTiro2 = () => { tiro2 = null; bT2.classList.remove('puxando'); }; if (bT2) { bT2.onpointerdown = e => { if (tiro2 !== null || e.button > 0) return; tiro2 = e.pointerId; toquinho = true; bT2.setPointerCapture(tiro2); bT2.classList.add('puxando'); }; bT2.onpointerup = bT2.onpointercancel = bT2.onlostpointercapture = e => { if (e.pointerId === tiro2) paraTiro2(); }; }

  // ---------- pontos de movimento ----------
  const pontos = criarPontos(B, cena, $('pontos'), $('nomePonto')); pontos.abrir(salvo?.aj); let vePontos = false, dedo = null, px = 0, py = 0;
  const verPontos = sim => { vePontos = sim; pontos.mostrar(sim); $('bPontos').setAttribute('aria-pressed', sim); }; pontos.mostrar(false); toca($('bPontos'), () => verPontos(!vePontos));
  toca($('bZerar'), () => pontos.zerar());
  $('bCopiar').onclick = async () => { const b = $('bCopiar'); try { await navigator.clipboard.writeText(pontos.texto()); b.textContent = 'Copiado'; } catch { b.textContent = 'Não deu'; } setTimeout(() => b.textContent = 'Copiar pose', 1600); };
  const pega = (e, el) => { if (dedo !== null || !pontos.pegarEm(e.clientX, e.clientY)) return false; dedo = e.pointerId; px = e.clientX; py = e.clientY; el.setPointerCapture(dedo); return true; };
  const arrasta = e => { if (e.pointerId !== dedo) return false; pontos.mexer(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; return true; }, larga = e => { if (e.pointerId !== dedo) return false; dedo = null; pontos.soltar(); return true; };

  // ---------- analógico ----------
  const zona = $('zona'), base = $('base'), pino = base.querySelector('b'), toque = matchMedia('(pointer:coarse)').matches; let jId = null, jx = 0, jz = 0, cx = 0, cy = 0, usou = false;
  const R = () => base.offsetWidth / 2 - 10, CORRE = .36, MORTO = .08; // com um terço do curso do analógico ele já corre no máximo
  const poe = () => { const r = zona.getBoundingClientRect(), t = base.offsetWidth / 2; cx = min(max(r.left + t + 4, cx), max(r.right, r.left + t + 4)); cy = max(min(r.bottom - t - 4, cy), r.top); base.style.left = cx - r.left - t + 'px'; base.style.bottom = r.bottom - cy - t + 'px'; };
  const mexe = e => { let dx = e.clientX - cx, dy = e.clientY - cy; const sai = hypot(dx, dy) - R(); if (sai > 0) { const q = sai / (sai + R()); cx += dx * q; cy += dy * q; poe(); dx = e.clientX - cx; dy = e.clientY - cy; } // passou da borda: o analógico vai atrás do dedo, então inverter o lado é um movimento curto
    const l = hypot(dx, dy) || 1, m = min(1, l / R()); dx = dx / l * m; dy = dy / l * m; jx = m < MORTO ? 0 : dx; jz = m < MORTO ? 0 : dy; if (m >= MORTO && !(cena.livre && voa)) correSo(false); pino.style.transform = `translate(${dx * R()}px,${dy * R()}px)`; base.classList.toggle('corre', m > CORRE); };
  zona.onpointerdown = e => { if (jId !== null || pega(e, zona)) return; jId = e.pointerId; zona.setPointerCapture(jId); cx = e.clientX; cy = e.clientY; poe(); usou = true; $('dica').classList.add('some'); mexe(e); };
  zona.onpointermove = e => { if (arrasta(e)) return; if (jId === null && e.pointerType === 'touch' && e.buttons) zona.onpointerdown(e); if (e.pointerId === jId) mexe(e); }; // o dedo continua na tela e o analógico estava solto: volta a valer
  const paraJ = () => { jId = null; jx = jz = 0; pino.style.transform = ''; base.style.left = base.style.bottom = ''; base.classList.remove('corre'); }; zona.onpointerup = zona.onpointercancel = e => { if (!larga(e) && e.pointerId === jId) paraJ(); }; zona.onlostpointercapture = zona.onpointerup; // se o celular perder o toque, o analógico não fica preso
  if (!toque && !$('lobby')) $('dica').textContent = 'WASD move, Shift anda devagar, espaço pula, C agacha, 1 fuzil, 2 pistola, Q mira, F atira, R corre sozinho, V câmera ADM. Arraste para girar, roda do mouse aproxima.';

  // ---------- câmera ----------
  const dedos = new Map(), tela = $('tela'); let pinca = 0;
  tela.onpointerdown = e => { if (e.pointerType === 'mouse' && document.body.classList.contains('pc') && !cena.livre || pega(e, tela)) return; tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); pinca = 0; };
  tela.onpointermove = e => { if (arrasta(e)) return; const a = dedos.get(e.pointerId); if (!a) return; if (dedos.size === 1 || !cena.livre) cena.girar(e.clientX - a[0], e.clientY - a[1]); a[0] = e.clientX; a[1] = e.clientY; if (dedos.size === 2 && cena.livre) { const [p, q] = [...dedos.values()], d = hypot(p[0] - q[0], p[1] - q[1]); if (pinca) cena.zoom(pinca / d); pinca = d; } };
  tela.onpointerup = tela.onpointercancel = e => { if (larga(e)) return; dedos.delete(e.pointerId); pinca = 0; }; tela.onlostpointercapture = e => { dedos.delete(e.pointerId); pinca = 0; };
  addEventListener('wheel', e => { e.preventDefault(); cena.zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
  addEventListener('contextmenu', e => e.preventDefault()); addEventListener('gesturestart', e => e.preventDefault());
  // Às vezes o iPhone não avisa que o dedo saiu (vários dedos juntos, aviso do sistema, foto da tela) e o botão ficava apertado: ele andava ou atirava sozinho, e tocar de novo não soltava.
  // Todo toque traz a lista dos dedos que ainda estão na tela: quem não está mais nela solta o botão na hora. Sair do jogo solta tudo.
  const donos = [[zona, () => jId, paraJ], [bT, () => tiro, paraTiro], [bT2, () => tiro2, paraTiro2], [$('bAgacha'), () => segura ? dedoAg : null, () => largaAg(dedoAg)], [bM, () => dedoMira, paraMira], [bO, () => dedoOlho, paraOlho]].filter(d => d[0]).map(([el, quem, para]) => ({ el, quem, para, t: null, de: null, ouve: 0, quer: null }));
  const larguei = d => { d.para(); d.t = d.de = null; }, tudo = () => { for (const d of donos) if (d.quem() !== null) larguei(d); }, ficou = (e, i) => [...e.touches].some(q => q.identifier === i);
  cena.soltaDedos = tudo; addEventListener('blur', tudo); addEventListener('pagehide', tudo); document.addEventListener('visibilitychange', () => { if (document.hidden) tudo(); });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') for (const d of donos) if (d.el.contains(e.target)) d.quer = d.quem() === null || d.quem() === e.pointerId ? null : e; }, true); // segundo dedo no mesmo lugar: espera para ver se o primeiro ainda existe
  addEventListener('touchstart', e => { const agora = performance.now(); for (const d of donos) {
    const novo = [...e.changedTouches].find(q => d.el.contains(q.target)); if (d.quem() !== d.de) { d.t = null; d.de = d.quem(); } // outro dedo assumiu desde a última vez
    if (d.quer && novo && d.de !== null && d.de !== d.quer.pointerId && (d.t !== null && !ficou(e, d.t) || agora - d.ouve > 1000)) { const q = d.quer; larguei(d); d.el.onpointerdown?.(q); d.de = d.quem(); }
    if (d.de !== null && d.t === null && novo) d.t = novo.identifier; if (novo) d.ouve = agora; d.quer = null; if (d.de !== null && d.t !== null && !ficou(e, d.t)) larguei(d); } }, { passive: true, capture: true });
  const sumiu = e => { for (const d of donos) { if (d.quem() !== d.de) { d.t = null; d.de = d.quem(); } if (d.de === null) continue; if (d.t === null) { const q = [...e.touches].find(q => d.el.contains(q.target)); if (!q) continue; d.t = q.identifier; } if (!ficou(e, d.t)) { larguei(d); continue; } for (const q of e.changedTouches) if (q.identifier === d.t) d.ouve = performance.now(); } }; for (const n of ['touchmove', 'touchend', 'touchcancel']) addEventListener(n, sumiu, { passive: true, capture: true });
  // iPhone: tocar duas vezes e segurar abre a lupa de escolher texto em cima do jogo, mesmo com a seleção desligada. Na partida o toque é todo do jogo; na tela inicial e nas janelas (que rolam) só o segundo toque seguido no mesmo lugar
  const noBotao = new Map(); let tq = -1e9, tqx = 0, tqy = 0;
  addEventListener('touchstart', e => {
    const a = e.target, t = e.changedTouches[0], dois = e.timeStamp - tq < 400 && hypot(t.clientX - tqx, t.clientY - tqy) < 40; tq = e.timeStamp; tqx = t.clientX; tqy = t.clientY;
    if (!a.closest || !e.cancelable || a.closest('input,textarea,select,a') || a.closest('#lobby,.folha,#painel') && !dois) return; e.preventDefault(); const b = a.closest('button'); if (b) for (const d of e.changedTouches) noBotao.set(d.identifier, b); // sem o toque do navegador não vem o clique: ele é dado aqui embaixo
  }, { passive: false, capture: true });
  addEventListener('touchend', e => { for (const d of e.changedTouches) { const b = noBotao.get(d.identifier); if (!b) continue; noBotao.delete(d.identifier); if (!b.disabled && document.elementFromPoint(d.clientX, d.clientY)?.closest('button') === b) b.click(); } }, true); addEventListener('touchcancel', e => { for (const d of e.changedTouches) noBotao.delete(d.identifier); }, true);

  // ---------- teclado e mouse no computador: cada ação tem a sua tecla, e a pessoa escolhe quais (teclas.js) ----------
  const naPartida = () => !document.body.classList.contains('lobby') && !document.body.classList.contains('sobre') && !controles.editando && (!$('veu') || $('veu').hidden), clica = i => $(i)?.click();
  const teclas = cena.teclas = criarTeclas({ pode: naPartida }), tecla = {}, andou = k => [() => { tecla[k] = true; $('dica').classList.add('some'); }, () => { tecla[k] = false; }]; let mouseTiro = false, ligado = false;
  const correTecla = () => { const m = cena.op?.pcCorre ?? 2; return m === 2 ? !tecla.corre : m === 1 ? ligado : !!tecla.corre; }; // segurar a tecla, tocar para ligar e desligar, ou sempre correndo (aí a tecla anda devagar)
  const miraFica = () => cena.op ? cena.op.pcMira === 1 : true, abreMira = () => { if (!podeMirar()) return; mirar = true; if (!B.alvo) B.usar('fuzil'); };
  Object.assign(teclas.faz, {
    frente: andou('c'), tras: andou('b'), esquerda: andou('e'), direita: andou('d'), corre: [() => { tecla.corre = true; ligado = !ligado; }, () => { tecla.corre = false; }], corresozinho: [() => correSo(!auto)],
    pula: [() => { if (cena.livre) sobe = 1; else pula(); }, () => { sobe = 0; }], agacha: [() => { pegaAg('c'); clica('bAgacha'); }, () => largaAg('c')], atira: [() => { mouseTiro = toquinho = true; }, () => { mouseTiro = false; }],
    mira: [() => { if (miraFica()) clica('bMira'); else abreMira(); }, () => { if (!miraFica()) mirar = false; }], recarrega: [() => $('bRecarrega') ? B.recarregar() : correSo(!auto)], pega: [() => cena.pega?.() || $('bLevanta') && !$('bLevanta').hidden && clica('bLevanta')],
    camera: [() => clica($('bCamera') ? 'bCamera' : 'bAdm')], ...Object.fromEntries([0, 1, 2, 3].map(i => ['arma' + (i + 1), [() => { const b = (cena.ordem || ['bArma', 'bPistola', 'bFaca'])[i]; if (b) clica(b); }]]))
  });
  if ($('bDeita')) teclas.faz.deita = [() => clica('bDeita')]; if ($('bGestos')) teclas.faz.gestos = [() => clica('bGestos')]; if ($('lobby')) teclas.faz.olha = [() => cena.espiar(true), () => cena.espiar(false)];
  addEventListener('keydown', e => { if (cena.livre && e.code === 'KeyX') sobe = -1; }); addEventListener('keyup', e => { if (e.code === 'KeyX') sobe = 0; });

  // mouse (só no jogo com tela inicial): mexer olha, e os botões fazem o que estiver escolhido. A tecla de soltar o mouse mostra a setinha sem pausar; clicar no jogo prende de novo
  const rato = !toque, preso = () => document.pointerLockElement === tela, livreRato = () => document.body.classList.contains('lobby') || document.body.classList.contains('sobre') || controles.editando || cena.livre || !$('veu').hidden;
  const ligaRato = () => { if (!$('lobby') || cena.prender) return; document.body.classList.add('pc'); addEventListener('pointerdown', e => document.body.classList.toggle('pc', e.pointerType === 'mouse'), true); let solto = false, falhas = 0, solta = false, quis = false; // notebook com tela de toque: tocou, os botões aparecem
    // solto: o navegador não deixou prender o mouse; aí a câmera segue o mouse e continua girando quando ele chega na beirada. solta: a pessoa pediu para soltar
    const marca = sim => { solta = sim; document.body.classList.toggle('ratosolto', sim); }, falhou = () => { solto = true; falhas++; };
    let mx = innerWidth / 2, my = innerHeight / 2, visto = false; const vira = (x, y) => cena.girar(x * MOUSE[0], y * MOUSE[1]), prende = () => { marca(false); if (manete.usando || preso()) return; try { const p = tela.requestPointerLock?.({ unadjustedMovement: false }); if (p?.catch) p.catch(falhou); else if (!tela.requestPointerLock) falhou(); } catch { falhou(); } }; cena.prender = prende;
    const largaMouse = () => { for (let i = 0; i < 5; i++) teclas.largou('M' + i); mouseTiro = false; }; cena.soltarMouse = () => { largaMouse(); if (preso()) { quis = true; document.exitPointerLock(); } };
    teclas.faz.rato = [() => { if (solta) { prende(); return; } mirar = false; cena.soltarMouse(); marca(true); }];
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (manete.usando) return; if (preso()) { if (!livreRato()) vira(e.movementX, e.movementY); return; } if (solto && !solta && visto && !livreRato()) vira(e.clientX - mx, e.clientY - my); mx = e.clientX; my = e.clientY; visto = true; });
    cena.beirada = dt => { if (manete.usando || !solto || solta || preso() || livreRato() || !visto) return; const b = innerWidth * .10, x = mx < b ? mx / b - 1 : mx > innerWidth - b ? 1 - (innerWidth - mx) / b : 0; if (x) vira(x * 2400 * dt, 0); };
    addEventListener('mousedown', e => { if (livreRato() || e.target.closest?.('button,input')) return; e.preventDefault(); const era = solta; if (era || !preso() && (!solto || falhas < 4)) { prende(); if (era || !solto && e.button === 0) return; } teclas.apertou('M' + e.button); });
    addEventListener('mouseup', e => { teclas.largou('M' + e.button); if (e.button > 2 && !document.body.classList.contains('lobby')) e.preventDefault(); }); // os botões do lado voltariam a página
    let tRoda = 0; addEventListener('wheel', e => { if (livreRato() || !e.deltaY || performance.now() - tRoda < 110) return; tRoda = performance.now(); const c = e.deltaY < 0 ? 'RC' : 'RB'; teclas.apertou(c); teclas.largou(c); }, { passive: true });
    document.addEventListener('pointerlockerror', falhou); document.addEventListener('pointerlockchange', () => { if (preso()) { solto = false; falhas = 0; quis = false; if (livreRato()) cena.soltarMouse(); return; } largaMouse(); mirar = false; if (!livreRato() && !solta && !quis) cena.aoSoltarMouse?.(); quis = false; });
  }; if (rato) ligaRato(); else for (const n of ['pointermove', 'pointerdown']) addEventListener(n, e => { if (e.pointerType === 'mouse' && !window.dzSemRato) ligaRato(); }, true); // celular com mouse de verdade (mobilador no cabo ou no Bluetooth): começa a valer no primeiro movimento

  // ---------- controle de Xbox ou PlayStation: o que cada botão faz ----------
  let livreAuto = false, viraT = 0, eraMao = false;
  const FAZ = { 0: pula, 1: () => { clica('bAgacha'); pegaAg('mao'); }, 2: () => cena.pega?.() || ($('bLevanta') && !$('bLevanta').hidden ? clica('bLevanta') : B.recarregar?.()), 3: () => clica(cena.proxima?.() || (!B.sem.pistola && (B.alvo === 'fuzil' || B.sem.fuzil && B.alvo !== 'pistola') ? 'bPistola' : 'bArma')), 4: () => clica(B.alvo === 'faca' || B.sem.faca && !B.alvo ? cena.longa === 'fuzil2' ? 'bArma2' : 'bArma' : 'bFaca'), 5: () => clica('bGelo'), 6: () => { if (podeMirar()) { mirar = true; if (!B.alvo) B.usar('fuzil'); } }, 7: () => { toquinho = true; }, 9: () => clica('bPausa'), 10: () => { correSo(!auto); livreAuto = true; }, 11: () => clica('bDeita'), 12: () => clica('bCamera'), 13: () => clica('bMochila'), 14: () => clica('bKit'), 15: () => clica('bInala') };
  const leManete = real => { // devolve [lado, frente] do analógico esquerdo
    manete.ler(real); for (const i of manete.solta) { if (i === 1) largaAg('mao'); if (i === 6) mirar = false; } if (!manete.usando) { if (eraMao) { eraMao = mirar = false; largaAg('mao'); } return null; } eraMao = true;
    if (controles.editando) { if (manete.aperta.includes(1) || manete.aperta.includes(9)) controles.editar(false); return null; } if (!naPartida()) { manete.menu(real); return null; }
    for (const i of manete.aperta) FAZ[i]?.(); if (manete.aperta.length || manete.lx || manete.ly) $('dica').classList.add('some');
    const l = hypot(manete.rx, manete.ry); viraT = l > .97 ? min(1, viraT + real / .45) : 0; if (l) cena.girar(manete.rx * (430 + 190 * viraT) * real, manete.ry * 330 * real, true); // no fundo do analógico ele vai virando mais rápido
    const m = hypot(manete.lx, manete.ly); if (m < .3) livreAuto = false; if (m && !(auto && livreAuto)) correSo(false); return m ? [manete.lx, manete.ly] : null; // L3 liga o correr sozinho; soltou o analógico e mexeu de novo, desliga
  };

  // espaço livre para o boneco na tela
  cena.aoMedir = () => { cena.topo = innerWidth < innerHeight ? 64 : 12; cena.base = innerHeight - (innerWidth < innerHeight ? 185 : 14); };

  // ---------- laço ----------
  const cmd = { x: 0, z: 0, v: 0, agachado: false }; let prox = 0, naLuneta = false, soltouAj = false, antes = performance.now(), alto = .95, soloV = 0; const oc = new T.Vector3(), od = new T.Vector3(), oe = new T.Vector3();
  window.claude?.hot?.snapshot?.(() => ({ arma: B.alvo, aj: pontos.guardar() }));
  const quadro = agora => {
    requestAnimationFrame(quadro); if (agora - antes < 1) return; if (cena.limite) { const passo = 1000 / cena.limite; if (agora < prox - 1) return; prox = Math.max(agora - passo, prox) + passo; } /* sem limite ele acompanha a tela: 60, 120, 144, 240… */ const t0 = performance.now(), real = min(.1, (agora - antes) / 1000); antes = agora; const dt = min(.05, real) * escala; cena.medir(); cena.medirFps(real);
    {
      const mao = leManete(real); let x = mao ? mao[0] : jx, z = mao ? mao[1] : jz; const kx = (tecla.d ? 1 : 0) - (tecla.e ? 1 : 0), kz = (tecla.b ? 1 : 0) - (tecla.c ? 1 : 0), kl = hypot(kx, kz); let f = hypot(x, z); if (kl) { x = kx / kl; z = kz / kl; f = correTecla() ? 1 : cena.op ? CORRE : .2; } if (kl) correSo(false); if (cena.livre && voa) x = z = f = 0; if (auto) { x = 0; z = -1; f = 1; } if (f <= CORRE) tCorre = 0; else tCorre ||= agora; if (agacha && tCorre > tAgacha && B.tGelo > tAgacha && agora - B.tGelo < 1500) agacha = false; /* agachou, pôs o gelo e mandou correr: levanta e corre */ // com a câmera ADM o analógico leva a câmera ou o boneco, como ele escolher
      const olha = cena.olhaCorpo() - Math.PI, s = sin(olha), c = cos(olha), l = hypot(x, z) || 1; x /= l; z /= l; cmd.x = f ? x * c + z * s : 0; cmd.z = f ? -x * s + z * c : 0; if (deita && B.alvo === 'gelo') { deita = false; agacha = true; } /* para jogar o gelo ele levanta até ficar agachado */ cmd.agachado = agacha; cmd.deitado = deita;
      const an = agacha ? MARCHAS.andarAgachado.v : MARCHAS.andar.v, co = agacha ? SOLTO.agachado : 6.8; cmd.olha = cena.olhaCorpo(); // o corpo olha para onde a câmera olha: para o lado ele anda de lado
      cmd.v = f > CORRE || kl && (agacha || deita) ? co : f ? an * .75 + (co * .62 - an * .75) * max(0, (f - MORTO) / (CORRE - MORTO)) : 0;
    }
    cmd.mira = mirar; cena.beirada?.(real); cmd.tiro = tiro !== null || tiro2 !== null || mouseTiro || toquinho || manete.rt && naPartida(); if (toquinho) B.dedo = false; /* cada toque é um tiro nas armas de um em um */ toquinho = false; /* toque rápido demais, entre dois quadros, também vale */ cmd.olhaMira = cena.olhaCorpo(); cmd.alvo = cena.mirado;
    if ((cmd.tiro || mirar) && cena.espiando) { cena.espiar(false, true); paraOlho(); } // atirou: volta a olhar para a frente na hora
    if (segura && cmd.tiro && B.alvo !== 'gelo' && agora - segura > 210 && !B.voando) { danca ||= agora; cmd.agachado = Math.floor((agora - danca) / 165) % 2 ? agacha : !agacha; }
    { const q = cena.primeira && !cena.livre ? 1 : 0; cena.p1 = q > cena.p1 ? min(1, cena.p1 + real / .20) : max(0, cena.p1 - real / .20 * (1 - q)); if (cena.p1) { const o = B.primeira ||= {}; o.k = cena.p1 * cena.p1 * (3 - 2 * cena.p1); o.giroX = cena.giroX; o.giroY = cena.giroY; o.perto = cena.perto; o.calmo = !!cena.calmo; o.lado = innerWidth < innerHeight ? B.atual === 'faca' ? .42 : .72 : 1; cena.olho1 = B.olho; } else B.primeira = null; }
    if (dt > 0) { B.atualizar(dt, cmd); luzes.fuzil.passo(dt); luzes.pistola.passo(dt); } else if (pontos.pego || pontos.mudou || soltouAj) B.repor(); soltouAj = pontos.mudou;
    if (op.limite) op.limite(B.pos); else { const l = hypot(B.pos.x, B.pos.z); if (l > 80) { B.pos.x *= 80 / l; B.pos.z *= 80 / l; } } // fim do chão
    { const k = 1 - Math.exp(-real / .13); cena.ombro += (1 - cena.ombro) * k; cena.zoomMira += ((B.querMira ? 1 : 0) - cena.zoomMira) * k; { const q = mirar && B.querMira && !cena.livre && B.miraS > .5 ? 1 : 0; cena.perto = q > cena.perto ? min(1, cena.perto + real / .20) : max(0, cena.perto - real / .20 * (1 - q)); const um = cena.p1 > .5 && !cena.livre; olhos.value = um ? 1 : 0; coldre.casca.visible = coldre.tiras.visible = !um; for (const [n, a] of [['fuzil', arma], ['pistola', pistola], ['faca', B.faca]]) if (a) a.visible = (!um || B.naMao === n) && !B.sem[n]; corte.value = um ? .14 : Math.max(cena.perto * .34, !cena.livre && cena.colada < 1.1 ? .55 : 0); } const m = $('mira'); m.hidden = !B.alvo || cena.livre || cena.perto > .4 || !!cena.assiste; m.style.top = cena.meio.toFixed(1) + 'px'; m.style.setProperty('--abre', (5 + min(12, B.rapidez * 2.2) * (1 - B.miraS * .5) + max(0, B.tranco) * 7 - B.miraS * 2).toFixed(1) + 'px'); }
    if (cena.livre) { const a = voa ? 1 : 0, kx = (tecla.d ? 1 : 0) - (tecla.e ? 1 : 0), kz = (tecla.b ? 1 : 0) - (tecla.c ? 1 : 0), v = (correTecla() ? 3 : .8) * (op.voo ? 4 : 1); cena.voar((jx * hypot(jx, jz) + kx) * v * a, -(jz * hypot(jx, jz) + kz) * v * a, sobe * (op.voo ? 6 : 1.6), real); }
    const S = cena.assiste || B; soloV += (S.solo - soloV) * (1 - Math.exp(-real / .12)); camAg += (S.agacha - camAg) * (1 - Math.exp(-real / (cmd.tiro ? .13 : .035))); /* atirando a câmera desce mais devagar que ele: na agachadinha a mira não treme */ alto = .93 - camAg * .20 - S.caido * .16 - S.bruco * .44 + soloV + (S.pos.y - soloV) * .7; cena.seguir(S.pos, alto, real, S !== B ? null : B.atual === 'fuzil' ? arma : B.atual === 'pistola' ? pistola : null);
    { const L = arma.userData.luneta && B.atual === 'fuzil' && cena.perto > .82 && !cena.livre; if (L !== naLuneta) { naLuneta = L; b.raiz.visible = !L; const e = $('luneta'); if (e) e.hidden = !L; } if (L) $('luneta')?.style.setProperty('--y', cena.meio.toFixed(1) + 'px'); } // luneta: some o boneco e fica só o círculo
    { const m = arma.userData.mira, o = m.ponto; o.visible = false; if (cena.perto > .5 && B.atual === 'fuzil' && !arma.userData.luneta) { arma.worldToLocal(oc.copy(cena.cam.position)); arma.worldToLocal(od.copy(cena.cam.position).add(cena.cam.getWorldDirection(oe))).sub(oc); const k = (m.z - oc.z) / od.z; o.position.x = oc.x + od.x * k; o.position.y = oc.y + od.y * k; o.visible = true; } } // a bolinha fica sempre no centro exato da tela, que é onde o tiro vai
    aCada?.(dt, real);
    cena.r.render(cena.s, cena.cam); pontos.desenhar(); hud(); cena.conta = (cena.conta || 0) * .95 + (performance.now() - t0) * .05;
  };
  let hAntes = ''; const hud = () => {
    if (!podeMirar()) mirar = false; const h = B.alvo + (cena.longa || '') + B.sem.faca + agacha + deita + pontos.mudou + mirar; if (h === hAntes) return; hAntes = h;
    $('bMira').setAttribute('aria-pressed', mirar); $('bMira').setAttribute('aria-disabled', !podeMirar()); $('bZerar').hidden = $('bCopiar').hidden = !pontos.mudou;
    $('bAgacha').setAttribute('aria-pressed', agacha); $('bDeita')?.setAttribute('aria-pressed', deita); $('bArma').setAttribute('aria-pressed', B.alvo === 'fuzil' && cena.longa !== 'fuzil2'); $('bArma2')?.setAttribute('aria-pressed', B.alvo === 'fuzil' && cena.longa === 'fuzil2'); $('bPistola').setAttribute('aria-pressed', B.alvo === 'pistola'); $('bFaca')?.setAttribute('aria-pressed', B.alvo === 'faca' || B.sem.faca && !B.alvo); { const q = String(!B.alvo && !B.cura && !B.danca); if (bT.dataset.soco !== q) { bT.dataset.soco = q; const b = $('bTiro2'); if (b) b.dataset.soco = q; } } /* sem nada na mão o botão de atirar vira um punho */ $('bGelo')?.setAttribute('aria-pressed', B.alvo === 'gelo');
  };
  cena.medir(); B.atualizar(1 / 60, cmd); $('carga').classList.add('some'); window.jogo = { B, pontos, cena, controles }; const aCada = op.depois?.({ B, cena, dados: malha, cmd }); requestAnimationFrame(t => { antes = t; quadro(t); });
}
export function comecar(opcoes = {}) { op = opcoes; const hot = window.claude?.hot; return (hot?.ready ? new Promise(ok => hot.ready(d => ok(d))) : Promise.resolve(hot?.data ?? {})).then(iniciar).catch(erro); }
