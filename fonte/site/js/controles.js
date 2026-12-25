// Personalizar os controles: arrastar para mudar de lugar, mudar tamanho e transparência. Fica guardado neste navegador, separado para o celular em pé e deitado.
const $ = i => document.getElementById(i), NOVO = !!$('lobby'), CHAVE = NOVO ? 'controles-v2' : 'controles-v1', // o jogo com tela inicial tem outro desenho de botões, então guarda separado
  lim = (v, a, b) => Math.min(b, Math.max(a, v));
const LISTA = [['zona', 'Andar e correr'], ['bAuto', 'Auto correr'], ['bPula', 'Pular'], ['bMira', 'Mirar'], ['bTiro', 'Atirar'], ['bArma', NOVO ? 'Arma principal' : 'Fuzil'], ['bPistola', NOVO ? 'Arma secundária' : 'Pistola'], ['bAgacha', 'Agachar'], ['bRecarrega', 'Recarregar'], ['bFaca', 'Corpo a corpo'], ['bKit', 'Kit médico'], ['bInala', 'Inalador'], ['bGelo', 'Parede de gelo']].filter(([id]) => $(id));

export function criarControles(aoMudar) {
  let conf = { pe: {}, deitado: {}, some: 0 }, sel = null, dedo = null, px = 0, py = 0, editando = false;
  const ler = d => { if (d && typeof d === 'object') conf = { pe: { ...d.pe }, deitado: { ...d.deitado }, some: lim(+d.some || 0, 0, 80) }; };
  try { ler(JSON.parse(localStorage.getItem(CHAVE))); } catch { /* sem memória: usa o padrão */ }
  const guarda = () => { try { localStorage.setItem(CHAVE, JSON.stringify(conf)); } catch { /* segue sem guardar */ } };
  const lado = () => innerWidth < innerHeight ? 'pe' : 'deitado', de = id => conf[lado()][id] || { x: 0, y: 0, k: 1 };
  const corpo = id => id === 'zona' ? $('base') : $(id).querySelector('svg') || $(id); // o que não pode sair da tela

  function aplicar() { // x e y são a distância do lugar padrão, em partes da tela
    for (const [id] of LISTA) { const e = $(id), c = de(id); e.style.translate = `${(c.x * innerWidth).toFixed(1)}px ${(c.y * innerHeight).toFixed(1)}px`; if (id === 'zona') e.style.setProperty('--k', c.k); else e.style.scale = c.k; }
    document.documentElement.style.setProperty('--some', 1 - conf.some / 100); aoMudar?.();
  }
  function dentro(id) { // traz de volta para a tela o que passou da borda ou ficou atrás do painel
    const p = $('painel').getBoundingClientRect(), q = corpo(id).getBoundingClientRect(), meio = (q.left + q.right) / 2; if (p.height && meio > p.left - 10 && meio < p.right + 10 && q.top < p.bottom && (q.top + q.bottom) / 2 < p.bottom + 12) { const d = de(id); conf[lado()][id] = { ...d, y: d.y + (p.bottom + 10 - q.top) / innerHeight }; aplicar(); }
    const c = { ...de(id) }, r = corpo(id).getBoundingClientRect(), m = 4; c.x += (Math.max(0, m - r.left) - Math.max(0, r.right - innerWidth + m)) / innerWidth; c.y += (Math.max(0, m - r.top) - Math.max(0, r.bottom - innerHeight + m)) / innerHeight; conf[lado()][id] = c; aplicar();
  }
  function mostra() { for (const [id] of LISTA) $(id).classList.toggle('escolhido', editando && id === sel); $('cNome').textContent = sel ? LISTA.find(l => l[0] === sel)[1] : 'Toque em um botão e arraste'; $('cTam').textContent = Math.round(de(sel || '').k * 100) + '%'; $('cSome').textContent = conf.some + '%'; $('cMenos').disabled = $('cMais').disabled = !sel; }
  function editar(sim) { editando = sim; sel = null; dedo = null; document.body.classList.toggle('editando', sim); $('painel').hidden = !sim; mostra(); if (!sim) guarda(); }
  const tamanho = d => { if (!sel) return; conf[lado()][sel] = { ...de(sel), k: lim(Math.round((de(sel).k + d) * 10) / 10, .6, 1.8) }; aplicar(); dentro(sel); mostra(); guarda(); };
  const some = d => { conf.some = lim(conf.some + d, 0, 80); aplicar(); mostra(); guarda(); };

  // enquanto edita, o toque pega o botão em vez de acionar o que ele faz
  const acha = (x, y) => { let m = null, md = 1e9; for (const [id] of LISTA) { const r = corpo(id).getBoundingClientRect(), dx = x - (r.left + r.right) / 2, dy = y - (r.top + r.bottom) / 2, d = Math.hypot(dx, dy); if (d < Math.max(30, r.width / 2 + 8) && d < md) { md = d; m = id; } } return m; };
  const nosso = e => editando && !e.target.closest?.('#painel');
  addEventListener('pointerdown', e => { if (!nosso(e)) return; e.preventDefault(); e.stopPropagation(); if (dedo !== null) return; const id = acha(e.clientX, e.clientY); if (!id) return; sel = id; dedo = e.pointerId; px = e.clientX; py = e.clientY; mostra(); }, true);
  addEventListener('pointermove', e => { if (!editando) return; if (nosso(e)) e.stopPropagation(); if (e.pointerId !== dedo) return; const c = de(sel); conf[lado()][sel] = { ...c, x: c.x + (e.clientX - px) / innerWidth, y: c.y + (e.clientY - py) / innerHeight }; px = e.clientX; py = e.clientY; aplicar(); }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (!editando || e.pointerId !== dedo) return; dedo = null; dentro(sel); guarda(); }, true);
  addEventListener('click', e => { if (nosso(e)) { e.preventDefault(); e.stopPropagation(); } }, true);
  addEventListener('resize', () => { aplicar(); if (editando) { sel = null; dedo = null; mostra(); } });
  $('cMenos').onclick = () => tamanho(-.1); $('cMais').onclick = () => tamanho(.1); $('cVe').onclick = () => some(-10); $('cEsconde').onclick = () => some(10);
  $('cPadrao').onclick = () => { conf[lado()] = {}; conf.some = 0; sel = null; aplicar(); mostra(); guarda(); }; $('cPronto').onclick = () => editar(false);
  aplicar(); return { editar, get editando() { return editando; }, conf: () => conf };
}
