// Personalizar os controles: arrastar para mudar de lugar, mudar tamanho e transparência. Fica guardado neste navegador, separado para o celular em pé e deitado.
const $ = i => document.getElementById(i), NOVO = !!$('lobby'), CHAVE = NOVO ? 'controles-v2' : 'controles-v1', // o jogo com tela inicial tem outro desenho de botões, então guarda separado
  lim = (v, a, b) => Math.min(b, Math.max(a, v));
const LISTA = [['zona', 'Andar e correr'], ['bAuto', 'Auto correr'], ['bPula', 'Pular'], ['bMira', 'Mirar'], ['bTiro', 'Atirar'], ['bArma', NOVO ? 'Arma principal' : 'Fuzil'], ['bPistola', NOVO ? 'Arma secundária' : 'Pistola'], ['bAgacha', 'Agachar'], ['bRecarrega', 'Recarregar'], ['bFaca', 'Corpo a corpo'], ['bKit', 'Kit médico'], ['bInala', 'Inalador'], ['bGelo', 'Parede de gelo'], ['bTiro2', 'Atirar 2'], ...(NOVO ? [['bPausa', 'Pausa'], ['bCamera', 'Trocar câmera'], ['vida', 'Barra de vida'], ['placa', 'Placar'], ['abate', 'Aviso de abate'], ['fps', 'FPS']] : [])].filter(([id]) => $(id));

const FIXOS = ['zona', 'bTiro', 'bPausa'], // estes não dá para desativar: sem eles não se joga nem se sai
  SOLTO = !CSS.supports('translate', '1px'), MEIO = { placa: 'translateX(-50%)' }; // navegador antigo: muda de lugar pelo transform

export function criarControles(aoMudar) {
  let conf = { pe: {}, deitado: {}, some: 0 }, sel = null, dedo = null, px = 0, py = 0, editando = false;
  const ler = d => { if (d && typeof d === 'object') conf = { pe: { ...d.pe }, deitado: { ...d.deitado }, some: lim(+d.some || 0, 0, 80) }; };
  try { ler(JSON.parse(localStorage.getItem(CHAVE))); } catch { /* sem memória: usa o padrão */ }
  const guarda = () => { try { localStorage.setItem(CHAVE, JSON.stringify(conf)); } catch { /* segue sem guardar */ } };
  const lado = () => innerWidth < innerHeight ? 'pe' : 'deitado', de = id => conf[lado()][id] || { x: 0, y: 0, k: 1 };
  const corpo = id => id === 'zona' ? $('base') : id[0] === 'b' && !$(id).closest('#topo') && $(id).querySelector('svg') || $(id); // o que não pode sair da tela

  function aplicar() { // x e y são a distância do lugar padrão, em partes da tela
    for (const [id] of LISTA) { const e = $(id), c = de(id); const x = (c.x * innerWidth).toFixed(1), y = (c.y * innerHeight).toFixed(1), z = id === 'zona'; if (z) e.style.setProperty('--k', c.k); if (SOLTO) e.style.transform = `translate(${x}px,${y}px) scale(${z ? 1 : c.k}) ${MEIO[id] || ''}`; else { e.style.translate = `${x}px ${y}px`; if (!z) e.style.scale = c.k; } e.classList.toggle('fora', !!c.off); }
    document.documentElement.style.setProperty('--some', 1 - conf.some / 100); aoMudar?.();
  }
  function dentro(id) { // traz de volta para a tela o que passou da borda; em cima, embaixo e dos lados vale até a beirada
    const c = { ...de(id) }, r = corpo(id).getBoundingClientRect(), m = 2; if (!r.width) return; c.x += (Math.max(0, m - r.left) - Math.max(0, r.right - innerWidth + m)) / innerWidth; c.y += (Math.max(0, m - r.top) - Math.max(0, r.bottom - innerHeight + m)) / innerHeight; conf[lado()][id] = c; aplicar();
  }
  // o painel sai da frente: vai para o lugar que tapa menos botões, e nunca em cima do escolhido. Também dá para arrastar pelo nome.
  const P = $('painel'), poePainel = (x, y) => { P.style.transform = 'none'; P.style.left = lim(x, 4, Math.max(4, innerWidth - P.offsetWidth - 4)) + 'px'; P.style.top = lim(y, 4, Math.max(4, innerHeight - P.offsetHeight - 4)) + 'px'; };
  const tapa = (x, y, r) => Math.max(0, Math.min(x + P.offsetWidth, r.right) - Math.max(x, r.left)) * Math.max(0, Math.min(y + P.offsetHeight, r.bottom) - Math.max(y, r.top));
  function saiDaFrente(sempre) {
    const p = P.getBoundingClientRect(), s = sel && corpo(sel).getBoundingClientRect(); if (!sempre && (!s || !tapa(p.left, p.top, s))) return; const l = LISTA.map(([id]) => [id, corpo(id).getBoundingClientRect()]), W = innerWidth - P.offsetWidth, H = innerHeight - P.offsetHeight; let m = null, n0 = 1e12;
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) { const x = W * i / 12, y = H * j / 8; let n = Math.hypot(x - W / 2, y - H / 2); for (const [id, r] of l) n += tapa(x, y, r) * (id === sel ? 1000 : 1); if (n < n0) { n0 = n; m = [x, y]; } } poePainel(...m);
  }
  let pd = null, pox = 0, poy = 0; const alca = $('cNome'); alca.style.touchAction = 'none'; alca.addEventListener('pointerdown', e => { const r = P.getBoundingClientRect(); pd = e.pointerId; pox = e.clientX - r.left; poy = e.clientY - r.top; alca.setPointerCapture(pd); }); alca.addEventListener('pointermove', e => { if (e.pointerId === pd) poePainel(e.clientX - pox, e.clientY - poy); }); for (const n of ['pointerup', 'pointercancel']) alca.addEventListener(n, () => { pd = null; });
  function mostra() { for (const [id] of LISTA) $(id).classList.toggle('escolhido', editando && id === sel); $('cNome').textContent = sel ? LISTA.find(l => l[0] === sel)[1] : 'Toque em um botão e arraste'; $('cTam').textContent = Math.round(de(sel || '').k * 100) + '%'; $('cSome').textContent = conf.some + '%'; $('cMenos').disabled = $('cMais').disabled = !sel; const l = $('cLiga'); if (l) { l.disabled = !sel || FIXOS.includes(sel); l.textContent = sel && de(sel).off ? 'Ativar' : 'Desativar'; } }
  function editar(sim) { editando = sim; sel = null; dedo = null; document.body.classList.toggle('editando', sim); P.hidden = !sim; mostra(); if (sim) saiDaFrente(true); if (!sim) guarda(); }
  const tamanho = d => { if (!sel) return; conf[lado()][sel] = { ...de(sel), k: lim(Math.round((de(sel).k + d) * 10) / 10, .6, 1.8) }; aplicar(); dentro(sel); saiDaFrente(); mostra(); guarda(); };
  const some = d => { conf.some = lim(conf.some + d, 0, 80); aplicar(); mostra(); guarda(); };

  // enquanto edita, o toque pega o botão em vez de acionar o que ele faz
  const acha = (x, y) => { let m = null, md = 1e9; for (const [id] of LISTA) { const r = corpo(id).getBoundingClientRect(), fora = Math.hypot(Math.max(0, r.left - x, x - r.right), Math.max(0, r.top - y, y - r.bottom)), d = fora * 10 + Math.hypot((x - (r.left + r.right) / 2) / (r.width || 1), (y - (r.top + r.bottom) / 2) / (r.height || 1)); if (r.width && fora < 14 && d < md) { md = d; m = id; } } return m; };
  const nosso = e => editando && !e.target.closest?.('#painel');
  addEventListener('pointerdown', e => { if (!nosso(e)) return; e.preventDefault(); e.stopPropagation(); if (dedo !== null) return; const id = acha(e.clientX, e.clientY); if (!id) return; sel = id; dedo = e.pointerId; px = e.clientX; py = e.clientY; P.classList.add('some'); mostra(); }, true);
  addEventListener('pointermove', e => { if (!editando) return; if (nosso(e)) e.stopPropagation(); if (e.pointerId !== dedo) return; const c = de(sel); conf[lado()][sel] = { ...c, x: c.x + (e.clientX - px) / innerWidth, y: c.y + (e.clientY - py) / innerHeight }; px = e.clientX; py = e.clientY; aplicar(); }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (!editando || e.pointerId !== dedo) return; dedo = null; P.classList.remove('some'); dentro(sel); saiDaFrente(); guarda(); }, true);
  addEventListener('click', e => { if (nosso(e)) { e.preventDefault(); e.stopPropagation(); } }, true);
  addEventListener('resize', () => { aplicar(); if (editando) { sel = null; dedo = null; P.classList.remove('some'); mostra(); saiDaFrente(true); } });
  $('cMenos').onclick = () => tamanho(-.1); $('cMais').onclick = () => tamanho(.1); $('cVe').onclick = () => some(-10); $('cEsconde').onclick = () => some(10);
  $('cPadrao').onclick = () => { conf[lado()] = {}; conf.some = 0; sel = null; aplicar(); mostra(); guarda(); }; $('cPronto').onclick = () => editar(false); if ($('cLiga')) $('cLiga').onclick = () => { if (!sel || FIXOS.includes(sel)) return; const c = de(sel); conf[lado()][sel] = { ...c, off: !c.off }; aplicar(); mostra(); guarda(); };
  aplicar(); return { editar, get editando() { return editando; }, conf: () => conf };
}
