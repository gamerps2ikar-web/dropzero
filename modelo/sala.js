// No endereço próprio: liga os jogadores pela sala (código de 5 letras) e cuida da tela cheia. Entra no lugar da sala do Claude.
(() => {
  // voltou da tela do Google: guarda o comprovante para a conta ler, antes que o endereço da sala apague ele
  if (/[#&](id_token|error)=/.test(location.hash) && /[#&]state=/.test(location.hash)) window.dzVolta = location.hash;
  { const p = /[?&]presente=([A-Z0-9]{12,40})/.exec(location.search); if (p) try { localStorage.setItem('dz_presente', p[1]); } catch { /* sem memória */ } } // link de presente: a conta entrega depois (lobby.js)
  const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', novo = () => [...crypto.getRandomValues(new Uint8Array(5))].map(n => LETRAS[n % LETRAS.length]).join('');
  const limpa = c => { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 5 ? c : ''; };
  const guarda = c => { try { localStorage.setItem('dz_sala', c); } catch { /* sem memória */ } }, lembra = () => { try { return limpa(localStorage.getItem('dz_sala')); } catch { return ''; } };
  const chave = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  let codigo = limpa(new URLSearchParams(location.search).get('sala')) || lembra() || novo(), ws = null, id = null, eu = {}, tenta = 0, relogio = 0, dentro = false, bate = 0, ouvi = 0, propria = '', tCasa = 0; const outros = new Map(), pessoas = [], ligacoes = [];
  // o celular pode guardar a página antiga: confere se saiu versão nova e troca sozinho, mas só na tela inicial, sem nada aberto
  const VER = /v\/([0-9a-f]{10})\/jogo\.js/, tenho = VER.exec(document.querySelector('link[rel=modulepreload]')?.href || '')?.[1]; let nova = '', olhei = 0;
  const troca = () => { if (!nova || window.dzVolta || !document.body?.classList.contains('lobby') || document.body.classList.contains('editando') || document.querySelector('.folha:not([hidden])') || /^(input|textarea)$/i.test(document.activeElement?.tagName)) return; try { if (sessionStorage.getItem('dz_nova') === nova) { nova = ''; return; } sessionStorage.setItem('dz_nova', nova); } catch { return; } location.reload(); };
  const olha = async () => { if (!tenho || nova || Date.now() - olhei < 20000) return; olhei = Date.now(); try { const v = VER.exec(await (await fetch(location.href, { cache: 'reload' })).text())?.[1]; if (v && v !== tenho) { nova = v; troca(); } } catch { /* sem internet: segue com a que tem */ } };
  setTimeout(olha, 0); setInterval(() => { if (nova) troca(); else if (!document.hidden && Date.now() - olhei > 180000) olha(); }, 3000); addEventListener('visibilitychange', () => { if (!document.hidden) olha(); }); addEventListener('pageshow', olha);
  const pega = () => [...(id ? [{ peer: id, sameTab: true, kind: 'user', presence: eu }] : []), ...[...outros].map(([peer, presence]) => ({ peer, sameTab: false, kind: 'user', presence }))];
  const avisa = () => { const c = { peers: pega() }; for (const f of pessoas) f(c); }, estado = s => { if (dentro === s) return; dentro = s; for (const f of ligacoes) f(s); };
  const endereco = () => { const u = new URL(location.href); u.search = '?sala=' + (propria || codigo); u.hash = ''; return u.href; }, poe = () => { guarda(codigo); try { history.replaceState(null, '', endereco()); } catch { /* tudo bem */ } };
  const junta = (a, d) => { const r = { ...a }; for (const k in d) if (d[k] === null) delete r[k]; else r[k] = d[k]; return r; };
  const PONTE = window.DZ_PONTE || (/\.github\.io$/.test(location.hostname) ? {} : null); // no GitHub Pages não existe servidor nosso: os celulares se ligam direto (abaixo)
  const chega = m => { if (m.eu) { id = m.eu; tenta = 0; api.cheia = false; outros.clear(); for (const [p, d] of m.g) outros.set(p, d); estado(true); } else if (m.p) outros.set(m.p, junta(outros.get(m.p) || {}, m.d)); else if (m.s) outros.delete(m.s); avisa(); };
  const cai = w => { if (w !== ws) return; ws = null; clearInterval(bate); estado(false); if (outros.size) { outros.clear(); avisa(); } clearTimeout(relogio); relogio = setTimeout(liga, Math.min(10000, 600 * 2 ** tenta++)); };
  function liga() {
    if (PONTE) return ligaDireto(); clearTimeout(relogio); if (ws) return; const w = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/sala/${codigo}?k=${chave}`); ouvi = Date.now();
    w.onmessage = e => {
      if (w !== ws) return; ouvi = Date.now(); if (e.data === 'oi') return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.eu && Object.keys(eu).length) w.send(JSON.stringify(eu)); chega(m);
    };
    w.onclose = e => { if (e.code === 4003) { api.cheia = true; tenta = 5; } cai(w); }; w.onerror = () => {};
    bate = setInterval(() => { if (w.readyState === 1) w.send('oi'); if (Date.now() - ouvi > 35000) { try { w.close(); } catch { /* já foi */ } cai(w); } }, 12000);
  }
  // ---- ligação direta: o primeiro da sala vira o dono e repassa para os outros; se ele sai, outro vira ----
  const MAX_GENTE = 8, curto = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''), objeto = x => x && typeof x === 'object' && !Array.isArray(x), marca = c => 'dropzero-sala-' + c.toLowerCase();
  let par = null, dono = null, donos = null, biblioteca = null, volta = 0;
  const carrega = () => biblioteca ||= new Promise((ok, nao) => { const e = document.createElement('script'); e.src = document.querySelector('meta[name=dz-par]').content; e.onload = ok; e.onerror = () => { biblioteca = null; nao(new Error('par')); }; document.head.append(e); });
  const solta = () => { volta++; clearInterval(bate); clearTimeout(relogio); const p = par; par = dono = donos = null; try { p?.destroy(); } catch { /* já foi */ } estado(false); if (outros.size) { outros.clear(); avisa(); } };
  const denovo = (ms = 0) => { solta(); relogio = setTimeout(ligaDireto, ms || Math.min(8000, 500 * 2 ** tenta++) * (.6 + Math.random() * .8)); };
  const passa = (menos, x) => { for (const [c] of donos) if (c !== menos && c.open) c.send(x); };
  async function ligaDireto() {
    clearTimeout(relogio); if (par) return; const v = ++volta, vale = () => v === volta; try { await carrega(); } catch { if (vale()) denovo(); return; } if (!vale() || par) return;
    const sala = codigo, p = par = new Peer(curto() + curto(), { debug: 0, ...PONTE }); let abriu = false, prazo = setTimeout(() => { if (vale() && !abriu) denovo(); }, 12000);
    p.on('open', () => { if (!vale()) return; const c = dono = p.connect(marca(sala), { reliable: true, serialization: 'json' });
      c.on('open', () => { if (!vale()) return; abriu = true; clearTimeout(prazo); ouvi = Date.now(); bate = setInterval(() => { if (c.open) c.send({ oi: 1 }); if (Date.now() - ouvi > 9000) denovo(); }, 2500); });
      c.on('data', m => { if (!vale() || !objeto(m)) return; ouvi = Date.now(); if (m.oi) return; if (m.cheia) { api.cheia = true; tenta = 5; avisa(); return denovo(); } if (m.eu ? !Array.isArray(m.g) : m.p && !objeto(m.d)) return; chega(m); if (m.eu && Object.keys(eu).length) c.send(eu); });
      c.on('close', () => { if (vale()) denovo(300 + Math.random() * 1500); }); });
    p.on('error', e => { if (!vale()) return; clearTimeout(prazo); if (e.type === 'peer-unavailable') { solta(); viraDono(sala); } else denovo(); });
    p.on('disconnected', () => { if (vale() && !abriu) denovo(); });
  }
  function viraDono(sala) { // ninguém na sala ainda
    const v = ++volta, vale = () => v === volta, p = par = new Peer(marca(sala), { debug: 0, ...PONTE }), prazo = setTimeout(() => { if (vale() && !donos) denovo(); }, 12000);
    p.on('open', () => { if (!vale() || donos) return; clearTimeout(prazo); donos = new Map(); chega({ eu: curto(), g: [] }); bate = setInterval(() => { const a = Date.now(); for (const [c, g] of [...donos]) if (a - g.visto > 9000) fora(c); if (p.disconnected && !p.destroyed) try { p.reconnect(); } catch { /* tenta na próxima */ } }, 2500); });
    const fora = c => { const g = donos?.get(c); if (!g) return; donos.delete(c); try { c.close(); } catch { /* já foi */ } passa(null, { s: g.id }); chega({ s: g.id }); };
    p.on('connection', c => { c.on('open', () => { if (!vale()) return; if (donos.size >= MAX_GENTE - 1) { c.send({ cheia: 1 }); setTimeout(() => c.close(), 800); return; } const g = { id: curto(), p: {}, visto: Date.now(), t: 0, n: 0 }; c.send({ eu: g.id, g: [[id, eu], ...[...donos.values()].map(o => [o.id, o.p])] }); donos.set(c, g); passa(c, { p: g.id, d: {} }); chega({ p: g.id, d: {} }); });
      c.on('data', d => { const g = donos?.get(c); if (!vale() || !g || !objeto(d)) return; g.visto = Date.now(); if (d.oi) { c.send({ oi: 1 }); return; } const s = Date.now() / 1000 | 0; if (g.t !== s) { g.t = s; g.n = 0; } if (++g.n > 60) return; for (const k in d) if (!/^[a-z]{1,2}$/.test(k)) return; const n = junta(g.p, d); if (JSON.stringify(n).length > 6000) return; g.p = n; passa(c, { p: g.id, d }); chega({ p: g.id, d }); });
      c.on('close', () => { if (vale()) fora(c); }); c.on('error', () => { if (vale()) fora(c); }); });
    p.on('error', e => { if (!vale()) return; if (e.type === 'unavailable-id') { clearTimeout(prazo); denovo(400 + Math.random() * 1200); } else if (!donos) { clearTimeout(prazo); denovo(); } });
  }
  addEventListener('pagehide', () => { if (PONTE) solta(); }); addEventListener('pageshow', e => { if (PONTE && e.persisted) liga(); });
  const larga = () => { if (PONTE) { solta(); id = null; avisa(); return; } const w = ws; ws = null; clearInterval(bate); clearTimeout(relogio); if (w) { w.onclose = null; try { w.close(); } catch { /* já foi */ } } outros.clear(); id = null; estado(false); avisa(); };
  addEventListener('visibilitychange', () => { if (!document.hidden && !(PONTE ? par : ws)) { tenta = 0; liga(); } }); addEventListener('online', () => { if (!(PONTE ? par : ws)) { tenta = 0; liga(); } });
  const sala = { presence: d => { eu = junta(eu, d); if (PONTE) { if (donos) passa(null, { p: id, d }); else if (dentro && dono?.open) dono.send(d); } else if (ws?.readyState === 1 && id && dentro) ws.send(JSON.stringify(d)); return Promise.resolve(); }, peers: pega, onPeers: f => { pessoas.push(f); f({ peers: pega() }); }, onConnection: f => { ligacoes.push(f); f(dentro); } };
  // ---- tela cheia ----
  const raiz = document.documentElement, pede = raiz.requestFullscreen || raiz.webkitRequestFullscreen, app = () => matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true, esta = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const cheia = async () => { if (!pede || esta()) return; try { await pede.call(raiz, { navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* o aparelho não deixa travar a tela */ } };
  const api = window.dzSala = {
    cheia: false, limpa, get codigo() { return propria || codigo; }, get longe() { return !!propria; }, /* longe: está na fila de todo mundo, quem aparece não é amigo */ get link() { return endereco(); }, entra(c) { c = limpa(c); if (!c || c === codigo) return !!c; clearTimeout(tCasa); propria = ''; larga(); codigo = c; tenta = 0; poe(); liga(); return true; }, nova() { api.entra(novo()); },
    // Battle Royale: sala de todo mundo (código fixo). A sala dos amigos fica guardada e casa() volta para ela
    publica(c) { clearTimeout(tCasa); api.cheia = false; if (c === codigo) return; if (!propria) propria = codigo; larga(); codigo = c; tenta = 0; liga(); },
    casa(ja) { clearTimeout(tCasa); if (!propria) return; if (!ja && donos && [...outros.values()].some(p => p.pa)) { tCasa = setTimeout(api.casa, 2000); return; } larga(); codigo = propria; propria = ''; tenta = 0; api.cheia = false; poe(); liga(); }, // se a sala passa por este celular e ainda tem gente jogando, espera acabarem
    async chama(modo = 'X1') { const dados = { title: 'Drop Zero', text: `Bora um ${modo} no Drop Zero? Sala ` + (propria || codigo), url: endereco() }; if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share(dados); api.mandou = true; return ''; } catch (e) { if (e?.name === 'AbortError') return ''; } } try { await navigator.clipboard.writeText(dados.url); api.mandou = true; return 'Link copiado. Mande para o seu amigo.'; } catch { return 'Passe o código para o seu amigo: ' + codigo; } },
    tela: { get app() { return app(); }, get da() { return !!pede; }, get esta() { return esta(); }, entra: cheia, troca() { if (esta()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else cheia(); } }
  };
  window.claude = { use: async q => q === 'room' ? sala : null }; api.direto = () => PONTE ? donos ? 'dono' : dentro ? 'visita' : '' : null; poe(); liga();
})();
