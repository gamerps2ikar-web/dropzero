// Teclado e mouse no computador: cada ação tem até duas teclas (ou botões do mouse), e a pessoa escolhe quais.
// O que cada ação faz fica em eu.faz: { ação: [apertou, soltou] }, preenchido por principal.js e pela tela inicial.
export const GRUPOS = [
  ['Andar', [['frente', 'Para a frente', 'KeyW', 'ArrowUp'], ['tras', 'Para trás', 'KeyS', 'ArrowDown'], ['esquerda', 'Para a esquerda', 'KeyA', 'ArrowLeft'], ['direita', 'Para a direita', 'KeyD', 'ArrowRight'], ['corre', 'Correr', 'ShiftLeft', 'ShiftRight'], ['corresozinho', 'Correr sozinho', 'KeyT', ''], ['pula', 'Pular', 'Space', ''], ['agacha', 'Agachar', 'KeyC', ''], ['deita', 'Deitar', 'KeyZ', ''], ['olha', 'Olhar em volta', 'AltLeft', '']]],
  ['Lutar', [['atira', 'Atirar', 'M0', 'KeyF'], ['mira', 'Mirar', 'M2', 'KeyQ'], ['recarrega', 'Recarregar', 'KeyR', ''], ['arma1', 'Arma 1', 'Digit1', ''], ['arma2', 'Arma 2', 'Digit2', ''], ['arma3', 'Arma 3', 'Digit3', ''], ['arma4', 'Arma 4', 'Digit4', ''], ['gelo', 'Parede de gelo', 'KeyG', ''], ['kit', 'Kit médico', 'Digit5', ''], ['inala', 'Inalador', 'Digit6', '']]],
  ['Outras', [['rato', 'Soltar o mouse', 'F1', 'KeyL'], ['pega', 'Pegar e levantar', 'KeyE', ''], ['mochila', 'Mochila', 'Tab', ''], ['mapa', 'Mapa', 'KeyM', ''], ['gestos', 'Gestos', 'KeyB', ''], ['mic', 'Ligar o microfone', 'KeyN', ''], ['camera', 'Trocar câmera', 'KeyV', '']]]
];
export const ACOES = GRUPOS.flatMap(g => g[1]);
const NOMES = { Space: 'Espaço', ShiftLeft: 'Shift', ShiftRight: 'Shift direito', ControlLeft: 'Ctrl', ControlRight: 'Ctrl direito', AltLeft: 'Alt', AltRight: 'Alt Gr', Tab: 'Tab', CapsLock: 'Caps Lock', Enter: 'Enter', Backspace: 'Backspace', Delete: 'Delete', Insert: 'Insert', Home: 'Home', End: 'End', PageUp: 'Page Up', PageDown: 'Page Down', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', NumpadEnter: 'Enter num.', NumpadAdd: '+ num.', NumpadSubtract: '− num.', NumpadMultiply: '* num.', NumpadDivide: '/ num.', NumpadDecimal: ', num.', M0: 'Mouse esquerdo', M1: 'Mouse do meio', M2: 'Mouse direito', M3: 'Mouse lateral 1', M4: 'Mouse lateral 2', RC: 'Roda para cima', RB: 'Roda para baixo' };
const CURTOS = { Space: 'Esp', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', CapsLock: 'Caps', Backspace: 'Back', Delete: 'Del', Insert: 'Ins', PageUp: 'PgUp', PageDown: 'PgDn', M0: 'M1', M1: 'M3', M2: 'M2', M3: 'M4', M4: 'M5', RC: 'Roda', RB: 'Roda' };
// teclas que são do navegador ou do sistema: Esc sempre pausa
const NAO = /^(Escape|F5|F11|F12|Meta.*|OS.*|ContextMenu|PrintScreen|ScrollLock|Pause|NumLock|Fn.*|Power|Sleep|WakeUp|Audio.*|Media.*|Browser.*|Launch.*|Unidentified|)$/;
const VALE = c => typeof c === 'string' && c.length < 24 && (/^(M[0-4]|R[CB])$/.test(c) || /^[A-Z][A-Za-z0-9]+$/.test(c) && !NAO.test(c));

export function criarTeclas({ pode = () => true } = {}) {
  const eu = { de: {}, nomes: {}, faz: {}, aoMudar: null }, dono = new Map(), baixas = new Map(); let ouvindo = null, engole = false;
  const refaz = () => { dono.clear(); for (const [id] of ACOES) for (const c of eu.de[id]) if (c) dono.set(c, id); };
  eu.padrao = () => { eu.solta(); for (const [id, , a, b] of ACOES) eu.de[id] = [a, b]; eu.nomes = {}; refaz(); eu.aoMudar?.(); };
  // lê o que estava guardado: ação nova que ainda não existia fica com a tecla de fábrica, se ela estiver livre
  // quem guardou antes de existir a quarta arma e não mexeu no kit nem no inalador: eles andam uma tecla, de 4 e 5 para 5 e 6
  eu.ler = (t, nomes) => { if (!t || typeof t !== 'object') return; if (Array.isArray(t.kit) && !Array.isArray(t.arma4) && t.kit[0] === 'Digit4' && t.inala?.[0] === 'Digit5' && !Object.values(t).flat().includes('Digit6')) t = { ...t, arma4: ['Digit4', ''], kit: ['Digit5', t.kit[1]], inala: ['Digit6', t.inala[1]] }; const usada = new Set(); for (const [id] of ACOES) if (Array.isArray(t[id])) { eu.de[id] = [0, 1].map(i => { const c = t[id][i]; if (!VALE(c) || usada.has(c)) return ''; usada.add(c); return c; }); } for (const [id, , a, b] of ACOES) if (!Array.isArray(t[id])) eu.de[id] = [a, b].map(c => usada.has(c) ? '' : c); if (nomes && typeof nomes === 'object') for (const k in nomes) if (VALE(k) && typeof nomes[k] === 'string') eu.nomes[k] = nomes[k].slice(0, 2); refaz(); };
  eu.guarda = () => Object.fromEntries(ACOES.map(([id]) => [id, [...eu.de[id]]]));
  // troca a tecla de um lugar. Se ela já era de outra ação, as duas trocam entre si: nenhuma fica perdida
  eu.poe = (id, i, c) => { const era = eu.de[id][i]; if (c === era) return null; const outro = c && dono.get(c); let troca = null; eu.solta(); if (outro) { const j = eu.de[outro].indexOf(c); eu.de[outro][j] = era; if (outro !== id) troca = [outro, era]; } eu.de[id][i] = c; refaz(); eu.aoMudar?.(); return troca; };
  eu.titulo = id => ACOES.find(a => a[0] === id)[1]; eu.eh = (id, c) => dono.get(c) === id;
  eu.nome = c => !c ? '' : NOMES[c] || eu.nomes[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad(\d)$/, '$1 num.'); eu.curto = c => !c ? '' : CURTOS[c] || eu.nome(c);
  eu.tecla = (id, curto) => { const c = eu.de[id].find(Boolean) || ''; return curto ? eu.curto(c) : eu.nome(c); };
  eu.temCtrl = () => dono.has('ControlLeft') || dono.has('ControlRight');

  const aperta = c => { const id = dono.get(c); if (!id || baixas.has(c)) return !!id; const ja = [...baixas.values()].includes(id); baixas.set(c, id); if (!ja) eu.faz[id]?.[0]?.(c); return true; };
  const larga = c => { const id = baixas.get(c); if (!id) return false; baixas.delete(c); if (![...baixas.values()].includes(id)) eu.faz[id]?.[1]?.(); return true; };
  eu.solta = () => { for (const c of [...baixas.keys()]) larga(c); }; eu.apertou = c => aperta(c); eu.largou = c => larga(c);
  addEventListener('blur', eu.solta); document.addEventListener('visibilitychange', () => { if (document.hidden) eu.solta(); });

  // ---------- teclado ----------
  const campo = e => e.target.closest?.('input,textarea,select');
  addEventListener('keydown', e => {
    if (!e.code || campo(e) || !pode()) return; const ctrl = eu.temCtrl(); if ((e.ctrlKey || e.metaKey) && !ctrl) return; // Ctrl + tecla é do navegador, a não ser que ele use o Ctrl no jogo
    if (!eu.faz[dono.get(e.code)]) return; e.preventDefault(); if (!e.repeat) aperta(e.code);
  });
  addEventListener('keyup', e => { if (larga(e.code)) e.preventDefault(); });
  // o Ctrl no jogo: Ctrl + W fecha a aba e nenhuma página consegue impedir; aqui ela pergunta antes. Em tela cheia o navegador deixa o jogo ficar com essas teclas
  addEventListener('beforeunload', e => { if (pode() && [...baixas.keys()].some(c => c.startsWith('Control'))) { e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('fullscreenchange', () => { try { if (document.fullscreenElement && eu.temCtrl()) navigator.keyboard?.lock?.(['KeyW', 'KeyT', 'KeyN'])?.catch?.(() => {}); else navigator.keyboard?.unlock?.(); } catch { /* este navegador não tem */ } });

  // ---------- escolher uma tecla: a próxima que apertar, no teclado ou no mouse ----------
  eu.ouve = f => { ouvindo = f; }; const ouviu = (e, c) => { e.preventDefault(); e.stopImmediatePropagation(); if (c === 'Escape') { const f = ouvindo; ouvindo = null; f(null); return; } if (!VALE(c)) return; if (e.key?.length === 1 && e.key !== ' ' && /^[^\p{C}\s]$/u.test(e.key) && !/^Numpad/.test(c)) eu.nomes[c] = e.key.toUpperCase(); const f = ouvindo; ouvindo = null; f(c); };
  addEventListener('keydown', e => { if (ouvindo) ouviu(e, e.code); }, true); addEventListener('wheel', e => { if (ouvindo && e.deltaY) ouviu(e, e.deltaY < 0 ? 'RC' : 'RB'); }, { capture: true, passive: false });
  addEventListener('mousedown', e => { if (!ouvindo || e.target.closest?.('[data-larga]')) return; engole = true; ouviu(e, 'M' + e.button); }, true); // [data-larga]: os botões Cancelar e Sem tecla
  for (const n of ['click', 'auxclick', 'contextmenu']) addEventListener(n, e => { if (!engole) return; e.preventDefault(); e.stopImmediatePropagation(); }, true); addEventListener('mouseup', e => { if (!engole) return; if (e.button > 2) e.preventDefault(); setTimeout(() => { engole = false; }, 60); }, true);
  eu.ouvindo = () => !!ouvindo; eu.padrao(); return eu;
}
