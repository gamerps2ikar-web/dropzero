// No endereço próprio: liga os jogadores pela sala (código de 5 letras) e cuida da tela cheia. Entra no lugar da sala do Claude.
(() => {
  const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', novo = () => [...crypto.getRandomValues(new Uint8Array(5))].map(n => LETRAS[n % LETRAS.length]).join('');
  const limpa = c => { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 5 ? c : ''; };
  const guarda = c => { try { localStorage.setItem('dz_sala', c); } catch { /* sem memória */ } }, lembra = () => { try { return limpa(localStorage.getItem('dz_sala')); } catch { return ''; } };
  const chave = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  let codigo = limpa(new URLSearchParams(location.search).get('sala')) || lembra() || novo(), ws = null, id = null, eu = {}, tenta = 0, relogio = 0, dentro = false, bate = 0, ouvi = 0; const outros = new Map(), pessoas = [], ligacoes = [];
  const pega = () => [...(id ? [{ peer: id, sameTab: true, kind: 'user', presence: eu }] : []), ...[...outros].map(([peer, presence]) => ({ peer, sameTab: false, kind: 'user', presence }))];
  const avisa = () => { const c = { peers: pega() }; for (const f of pessoas) f(c); }, estado = s => { if (dentro === s) return; dentro = s; for (const f of ligacoes) f(s); };
  const endereco = () => { const u = new URL(location.href); u.search = '?sala=' + codigo; u.hash = ''; return u.href; }, poe = () => { guarda(codigo); try { history.replaceState(null, '', endereco()); } catch { /* tudo bem */ } };
  const junta = (a, d) => { const r = { ...a }; for (const k in d) if (d[k] === null) delete r[k]; else r[k] = d[k]; return r; };
  const cai = w => { if (w !== ws) return; ws = null; clearInterval(bate); estado(false); if (outros.size) { outros.clear(); avisa(); } clearTimeout(relogio); relogio = setTimeout(liga, Math.min(10000, 600 * 2 ** tenta++)); };
  function liga() {
    clearTimeout(relogio); if (ws) return; const w = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/sala/${codigo}?k=${chave}`); ouvi = Date.now();
    w.onmessage = e => {
      if (w !== ws) return; ouvi = Date.now(); if (e.data === 'oi') return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.eu) { id = m.eu; tenta = 0; api.cheia = false; outros.clear(); for (const [p, d] of m.g) outros.set(p, d); if (Object.keys(eu).length) w.send(JSON.stringify(eu)); estado(true); }
      else if (m.p) outros.set(m.p, junta(outros.get(m.p) || {}, m.d)); else if (m.s) outros.delete(m.s); avisa();
    };
    w.onclose = e => { if (e.code === 4003) { api.cheia = true; tenta = 5; } cai(w); }; w.onerror = () => {};
    bate = setInterval(() => { if (w.readyState === 1) w.send('oi'); if (Date.now() - ouvi > 35000) { try { w.close(); } catch { /* já foi */ } cai(w); } }, 12000);
  }
  const larga = () => { const w = ws; ws = null; clearInterval(bate); clearTimeout(relogio); if (w) { w.onclose = null; try { w.close(); } catch { /* já foi */ } } outros.clear(); id = null; estado(false); avisa(); };
  addEventListener('visibilitychange', () => { if (!document.hidden && !ws) { tenta = 0; liga(); } }); addEventListener('online', () => { if (!ws) { tenta = 0; liga(); } });
  const sala = { presence: d => { eu = junta(eu, d); if (ws?.readyState === 1 && id && dentro) ws.send(JSON.stringify(d)); return Promise.resolve(); }, peers: pega, onPeers: f => { pessoas.push(f); f({ peers: pega() }); }, onConnection: f => { ligacoes.push(f); f(dentro); } };
  // ---- tela cheia ----
  const raiz = document.documentElement, pede = raiz.requestFullscreen || raiz.webkitRequestFullscreen, app = () => matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true, esta = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const cheia = async () => { if (!pede || esta()) return; try { await pede.call(raiz, { navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* o aparelho não deixa travar a tela */ } };
  const api = window.dzSala = {
    cheia: false, limpa, get codigo() { return codigo; }, get link() { return endereco(); }, entra(c) { c = limpa(c); if (!c || c === codigo) return !!c; larga(); codigo = c; tenta = 0; poe(); liga(); return true; }, nova() { api.entra(novo()); },
    async chama() { const dados = { title: 'Drop Zero', text: 'Bora um X1 no Drop Zero? Sala ' + codigo, url: endereco() }; if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share(dados); return ''; } catch (e) { if (e?.name === 'AbortError') return ''; } } try { await navigator.clipboard.writeText(dados.url); return 'Link copiado. Mande para o seu amigo.'; } catch { return 'Passe o código para o seu amigo: ' + codigo; } },
    tela: { get app() { return app(); }, get da() { return !!pede; }, get esta() { return esta(); }, entra: cheia, troca() { if (esta()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else cheia(); } }
  };
  window.claude = { use: async q => q === 'room' ? sala : null }; poe(); liga();
})();
