// Controle de Xbox e de PlayStation (cabo ou Bluetooth), no computador, no Android e no iPhone. Aqui só se lê o controle e se anda pelos menus;
// o que cada botão faz na partida está em principal.js. Vale o último controle em que se mexeu.
// ordem padrão dos botões: 0 A/X · 1 B/O · 2 X/quadrado · 3 Y/triângulo · 4 LB · 5 RB · 6 LT · 7 RT · 8 Ver · 9 Menu · 10 L3 · 11 R3 · 12 a 15 setas (cima, baixo, esquerda, direita)
const { hypot, max, min, abs } = Math, corpo = document.body;
export const NOMES = {
  xbox: { nome: 'Xbox', a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', menu: 'Menu' },
  ps: { nome: 'PlayStation', a: '✕', b: '○', x: '□', y: '△', lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', menu: 'Options' }
};
// controle que o navegador não reconhece como padrão (Firefox, quase sempre): a ordem dele passada para a padrão
const FORA = {
  ps: { b: [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11], e: [0, 1, 2, 5], cruz: 9 },
  ps17: { b: [0, 1, 3, 2, 4, 5, 6, 7, 8, 9, 11, 12], e: [0, 1, 3, 4], setas: [6, 7] },
  xbox: { b: [0, 1, 2, 3, 4, 5, -2, -5, 6, 7, 9, 10], e: [0, 1, 3, 4], setas: [6, 7] } // -2 e -5: gatilho que chega como eixo
};
const tipoDe = id => /045e|xbox|xinput/i.test(id) ? 'xbox' : /054c|sony|playstation|dual ?s(hock|ense)|wireless controller/i.test(id) ? 'ps' : 'xbox';

export function criarManete() {
  const eu = { usando: false, tipo: 'xbox', lx: 0, ly: 0, rx: 0, ry: 0, rt: false, lt: false, aperta: [], solta: [], treme: true, aoLigar: null, aoSair: null, nomes: NOMES.xbox };
  let qual = null, antes = [], proc = 0, gatilho = [0, 0], cruzP = null; const agora = new Array(16).fill(false), lista = () => { try { return [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected !== false && g.buttons.length >= 10 && g.axes.length >= 2); } catch { return []; } }; // dentro de outra página o navegador pode proibir

  // lê um controle já na ordem padrão: { b: 16 botões de 0 a 1, e: 4 eixos }
  const le = g => {
    const v = i => g.buttons[i] ? max(g.buttons[i].value || 0, g.buttons[i].pressed ? 1 : 0) : 0, x = i => g.axes[i] || 0; if (g.mapping === 'standard') return { b: agora.map((_, i) => v(i)), e: [x(0), x(1), x(2), x(3)] };
    const F = FORA[tipoDe(g.id) === 'ps' ? g.axes.length === 8 ? 'ps17' : 'ps' : g.axes.length >= 8 ? 'xbox' : '']; if (!F) return { b: agora.map((_, i) => v(i)), e: [x(0), x(1), x(2), x(3)] };
    const b = F.b.map(i => i >= 0 ? v(i) : gatilho[i === -2 ? 0 : 1] || x(-i) ? (gatilho[i === -2 ? 0 : 1] = 1, (x(-i) + 1) / 2) : 0); // o gatilho em eixo marca 0 até o primeiro aperto e depois descansa em -1
    let s = [0, 0, 0, 0]; if (F.setas) { const [h, w] = F.setas.map(x); s = [w < -.5, w > .5, h < -.5, h > .5].map(Number); } else if (F.cruz !== undefined && g.axes.length > F.cruz) { const c = x(F.cruz); cruzP ??= c; if (abs(c) <= 1.01 && c !== 0) { const n = Math.round((c + 1) * 3.5); s = [[7, 0, 1], [3, 4, 5], [5, 6, 7], [1, 2, 3]].map(l => Number(l.includes(n))); } }
    return { b: [...b, ...s], e: F.e.map(x) };
  };
  // folga do meio e curva: perto do centro é bem fino, na ponta é cheio
  const alavanca = (x, y, folga, curva) => { const l = hypot(x, y); if (l < folga) return [0, 0]; const k = min(1, (l - folga) / (.94 - folga)) ** curva / l; return [x * k, y * k]; };

  const usa = (sim, g) => {
    if (sim === eu.usando && !(sim && g !== qual)) return; const novo = sim && g !== qual; if (sim) { qual = g; eu.tipo = tipoDe(eu.id = lista().find(q => q.index === g)?.id || ''); eu.nomes = NOMES[eu.tipo]; } eu.usando = sim; corpo.classList.toggle('mao', sim); corpo.classList.toggle('ps', sim && eu.tipo === 'ps');
    if (sim) corpo.classList.add('pc'); /* some com os botões de toque */ else { foco(null); zera(); } eu.aoTrocar?.(sim, novo);
  };
  const zera = () => { eu.lx = eu.ly = eu.rx = eu.ry = 0; eu.rt = eu.lt = false; eu.aperta = []; eu.solta = []; antes = []; };
  eu.ler = real => {
    eu.aperta.length = eu.solta.length = 0; if (qual === null && (proc -= real) > 0) return; const L = lista(); proc = L.length ? 0 : .4;
    if (qual !== null && !L.some(g => g.index === qual)) { const era = eu.usando; zera(); qual = null; if (era) { usa(false); eu.aoSair?.(); } return; }
    let g = null, lido = null; for (const q of L) { const d = le(q); if (q.index === qual) { g ||= q; lido ||= d; } if (d.b.some(v => v > .5) || hypot(d.e[0], d.e[1]) > .5 || hypot(d.e[2], d.e[3]) > .5) { if (!eu.usando || q.index !== qual) { if (eu.usando && lido && lido.b.some(v => v > .5)) continue; usa(true, q.index); } g = q; lido = d; if (q.index === qual) break; } }
    if (!g || !eu.usando) return; qual = g.index; [eu.lx, eu.ly] = alavanca(lido.e[0], lido.e[1], .16, 1); [eu.rx, eu.ry] = alavanca(lido.e[2], lido.e[3], .11, 1.8);
    for (let i = 0; i < 16; i++) { const v = lido.b[i] || 0, s = v > (antes[i] ? .2 : i === 6 || i === 7 ? .32 : .5); if (s && !antes[i]) eu.aperta.push(i); if (!s && antes[i]) eu.solta.push(i); agora[i] = s; } antes = [...agora]; eu.rt = agora[7]; eu.lt = agora[6]; if (eu.aperta.length) dispatchEvent(new Event('manete'));
  };
  eu.tem = i => !!antes[i]; eu.larga = () => usa(false);
  eu.vibra = (forte, fraco, ms) => { if (!eu.usando || !eu.treme) return; try { lista().find(g => g.index === qual)?.vibrationActuator?.playEffect?.('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: forte, weakMagnitude: fraco })?.catch?.(() => {}); } catch { /* este não treme */ } };
  // tocou na tela, clicou ou usou o teclado: volta para o jeito de antes
  addEventListener('pointerdown', e => { if (!eu.usando || !e.isTrusted) return; usa(false); if (e.pointerType !== 'mouse') corpo.classList.remove('pc'); }, true); addEventListener('keydown', e => { if (eu.usando && e.isTrusted) usa(false); }, true);

  // ---------- menus: um botão aceso por vez; as setas ou o analógico pulam para o vizinho daquele lado ----------
  let aceso = null, onde = null, rec = null, espera = 0, dirA = -1; const $ = i => document.getElementById(i), ve = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const foco = e => { if (aceso === e) return; aceso?.classList.remove('foco'); aceso = e; if (!e) return; e.classList.add('foco'); e.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); rec = e.getBoundingClientRect(); };
  const folha = () => document.querySelector('.folha:not([hidden])'), area = () => folha() || $('lobby'), botoes = a => [...a.querySelectorAll('button,input:not([type=range])')].filter(e => !e.disabled && ve(e));
  const primeiro = a => a.querySelector('.cheio:not([hidden])') && a.classList.contains('folha') ? [...a.querySelectorAll('.cheio')].find(ve) : [...a.querySelectorAll('.pg:not([hidden]) .jogar')].find(ve) || botoes(a.querySelector('.pg:not([hidden])') || a)[0] || botoes(a)[0];
  const chave = () => folha()?.id || $('lobby').dataset.p, perto = (l, r) => { let m = null, n = 1e9; for (const e of l) { const q = e.getBoundingClientRect(), d = hypot(q.left - r.left, q.top - r.top); if (d < n) { n = d; m = e; } } return m; };
  const rolo = e => { while (e && e !== corpo && !(e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; return e && e !== corpo ? e : null; }; // a lista que rola em volta dele
  const anda = d => { // 0 cima, 1 baixo, 2 esquerda, 3 direita
    const caixa = aceso.closest('label')?.querySelector('input[type=range]'); if (caixa && d > 1) { const b = [...aceso.parentElement.querySelectorAll('button')][d - 2]; b?.click(); if (b) foco(b); return; } // barrinha: para os lados muda o valor
    const r = aceso.getBoundingClientRect(), v = d < 2, s = d % 2 ? 1 : -1; const topo = !!aceso.closest('header'), rola = rolo(aceso); let m = null, n = 1e9;
    for (const e of botoes(area())) { if (e === aceso) continue; const q = e.getBoundingClientRect(), anda = v ? s * ((q.top + q.bottom) - (r.top + r.bottom)) / 2 : s * ((q.left + q.right) - (r.left + r.right)) / 2, vao = max(0, v ? s > 0 ? q.top - r.bottom : r.top - q.bottom : s > 0 ? q.left - r.right : r.left - q.right), fora = v ? max(0, q.left - r.right, r.left - q.right) : max(0, q.top - r.bottom, r.top - q.bottom), meio = v ? abs(q.left + q.right - r.left - r.right) / 2 : abs(q.top + q.bottom - r.top - r.bottom) / 2; if (anda < 6 || fora > 0 && vao <= 0) continue; const x = vao + fora * 3 + (fora && !v ? 2000 : 0) + (!v && !!e.closest('header') !== topo ? 4000 : 0) + meio * .25 + anda * .1; if (x < n) { n = x; m = e; } }
    if (v && rola && !rola.contains(m) && (s > 0 ? rola.scrollTop + rola.clientHeight < rola.scrollHeight - 4 : rola.scrollTop > 4)) rola.scrollTop += s * 90; else if (m) foco(m); // antes de sair de uma lista, vai até o fim dela
  };
  eu.menu = real => {
    const a = area(), k = chave(), t = eu.aperta; if (!a) return; if (k !== onde) { onde = k; foco(null); } if (aceso && (!aceso.isConnected || !ve(aceso) || !a.contains(aceso))) { const r = rec; foco(null); foco(perto(botoes(a), r)); } if (!aceso) foco(primeiro(a) || null); if (!aceso) return;
    if (t.includes(0)) { const e = aceso; if (e.tagName === 'INPUT') e.focus(); else e.click(); return; }
    if (t.includes(1)) { const f = folha(); if (f) f.querySelector('[data-fecha]')?.click(); else if (corpo.classList.contains('sobre')) $('bVoltaJogo').click(); else if (k !== 'inicio') $('lobby').querySelector('header [data-pg=inicio]').click(); return; }
    if (t.includes(9) && k === 'fPausa') { folha().querySelector('[data-fecha]').click(); return; }
    if ((t.includes(4) || t.includes(5)) && !folha() && !corpo.classList.contains('sobre')) { const l = [...$('lobby').querySelectorAll('header [data-pg]')], i = max(0, l.findIndex(e => e.dataset.pg === k)); l[(i + (t.includes(5) ? 1 : l.length - 1)) % l.length].click(); return; }
    const x = abs(eu.lx) > abs(eu.ly) ? eu.lx : 0, y = x ? 0 : eu.ly, d = agora[12] || y < -.5 ? 0 : agora[13] || y > .5 ? 1 : agora[14] || x < -.5 ? 2 : agora[15] || x > .5 ? 3 : -1; if (d < 0) dirA = -1; else if (d !== dirA) { dirA = d; espera = .36; anda(d); } else if ((espera -= real) < 0) { espera = .11; anda(d); }
    if (eu.ry) { const e = rolo(aceso) || [...a.querySelectorAll('.rola')].find(ve); if (e) e.scrollTop += eu.ry * 900 * real; }
  };
  return eu;
}
