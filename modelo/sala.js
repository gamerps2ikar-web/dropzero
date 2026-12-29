// No endereço próprio: liga o jogo ao servidor (a central e a sala da partida, veja src/) e cuida da tela cheia. Entra no lugar da sala do Claude.
(() => {
  // voltou da tela do Google: guarda o comprovante para a conta ler, antes que o endereço da sala apague ele
  if (/[#&](id_token|error)=/.test(location.hash) && /[#&]state=/.test(location.hash)) window.dzVolta = location.hash;
  { const p = /[?&]presente=([A-Z0-9]{12,40})/.exec(location.search); if (p) try { localStorage.setItem('dz_presente', p[1]); } catch { /* sem memória */ } } // link de presente: a conta entrega depois (lobby.js)
  { const q = new URLSearchParams(location.search), a = /^\d{8}-[a-f0-9]{6}$/.exec(q.get('amigo') || ''), s = /^\d{6}$/.exec(q.get('sala') || ''), e = /^\d{6}$/.exec(q.get('equipe') || ''); try { if (e) sessionStorage.setItem('dz_equipe', e[0]); if (a) localStorage.setItem('dz_amigo', a[0]); if (s) sessionStorage.setItem('dz_convite', s[0]); } catch { /* sem memória */ } if (q.has('amigo') || q.has('sala') || q.has('equipe')) { q.delete('amigo'); q.delete('equipe'); q.delete('sala'); try { history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash); } catch { /* tudo bem */ } } } // link de amizade ou de sala: o menu cuida depois (social.js)
  // o servidor é o da própria página; no GitHub Pages, que não tem servidor, é o da Cloudflare: todo mundo joga junto, venha de onde vier
  const CASA = window.DZ_SERVIDOR || (/\.github\.io$/.test(location.hostname) ? 'dropzero.dzjogo.workers.dev' : location.host), WS = (/^(localhost|127\.)/.test(CASA) || location.protocol === 'http:' ? 'ws' : 'wss') + '://' + CASA;
  // o celular pode guardar a página antiga: confere se saiu versão nova e troca sozinho, mas só na tela inicial, sem nada aberto
  const VER = /v\/([0-9a-f]{10})\/jogo\.js/, tenho = VER.exec(document.querySelector('link[rel=modulepreload]')?.href || '')?.[1]; let nova = '', olhei = 0;
  const troca = () => { if (!nova || window.dzVolta || !document.body?.classList.contains('lobby') || document.body.classList.contains('editando') || document.body.classList.contains('nafila') || document.body.classList.contains('emequipe') || document.querySelector('.folha:not([hidden])') || /^(input|textarea)$/i.test(document.activeElement?.tagName)) return; try { if (sessionStorage.getItem('dz_nova') === nova) { nova = ''; return; } sessionStorage.setItem('dz_nova', nova); } catch { return; } location.reload(); };
  const olha = async () => { if (!tenho || nova || Date.now() - olhei < 20000) return; olhei = Date.now(); try { const v = VER.exec(await (await fetch(location.href, { cache: 'reload' })).text())?.[1]; if (v && v !== tenho) { nova = v; troca(); } } catch { /* sem internet: segue com a que tem */ } };
  setTimeout(olha, 0); setInterval(() => { if (nova) troca(); else if (!document.hidden && Date.now() - olhei > 180000) olha(); }, 3000); addEventListener('visibilitychange', () => { if (!document.hidden) olha(); }); addEventListener('pageshow', olha);
  // ---- liga e religa sozinho; "oi" de tempos em tempos para saber se a linha ainda está viva ----
  const linha = ({ endereco, chega, aoAbrir, aoCair, acabou }) => {
    let ws = null, tenta = 0, relogio = 0, bate = 0, ouvi = 0, quer = false;
    const cai = (w, c) => { if (w !== ws) return; ws = null; clearInterval(bate); aoCair(); if (acabou?.(c)) { quer = false; return; } if (!quer) return; clearTimeout(relogio); relogio = setTimeout(abre, Math.min(15000, 500 * 2 ** tenta++) * (.7 + Math.random() * .6)); };
    const abre = () => { clearTimeout(relogio); if (ws || !quer) return; let w; try { w = ws = new WebSocket(WS + endereco()); w.binaryType = 'arraybuffer'; } catch { ws = null; return; } ouvi = Date.now(); w.onopen = () => { if (w === ws) aoAbrir?.(); }; w.onmessage = e => { if (w !== ws) return; ouvi = Date.now(); tenta = 0; if (e.data === 'oi') return; if (e.data instanceof ArrayBuffer) return api.aoSom?.(e.data); let m; try { m = JSON.parse(e.data); } catch { return; } chega(m); }; w.onclose = e => cai(w, e.code); w.onerror = () => {};
      bate = setInterval(() => { if (w.readyState === 1) w.send('oi'); if (Date.now() - ouvi > 35000) { try { w.close(); } catch { /* já foi */ } cai(w); } }, 12000); };
    const eu = { liga() { quer = true; tenta = 0; abre(); }, larga() { quer = false; clearTimeout(relogio); clearInterval(bate); const w = ws; ws = null; if (w) { w.onclose = null; try { w.close(); } catch { /* já foi */ } } }, manda(x) { if (ws?.readyState !== 1) return false; ws.send(JSON.stringify(x)); return true; }, cru(x) { if (ws?.readyState !== 1 || ws.bufferedAmount > 6000) return false; ws.send(x); return true; } };
    const volta = () => { if (quer && !ws) { tenta = 0; abre(); } }; addEventListener('visibilitychange', () => { if (!document.hidden) volta(); }); addEventListener('online', volta); addEventListener('pageshow', volta); return eu;
  };

  // ---- a sala onde a partida acontece: só entra quem tem o bilhete que a central deu ----
  let sala1 = '', bilhete = '', id = null, eu = {}, dentro = false; const outros = new Map(), pessoas = [], ligacoes = [];
  const pega = () => [...(id ? [{ peer: id, sameTab: true, kind: 'user', presence: eu }] : []), ...[...outros].map(([peer, presence]) => ({ peer, sameTab: false, kind: 'user', presence }))];
  const avisa = () => { const c = { peers: pega() }; for (const f of pessoas) f(c); }, estado = s => { if (dentro === s) return; dentro = s; for (const f of ligacoes) f(s); };
  const junta = (a, d) => { const r = { ...a }; for (const k in d) if (d[k] === null) delete r[k]; else r[k] = d[k]; return r; };
  const um = m => { if (m.eu) { id = m.eu; api.fim = ''; outros.clear(); for (const [p, d] of m.g) outros.set(p, d); estado(true); if (Object.keys(eu).length) L.manda(eu); } else if (m.p) outros.set(m.p, junta(outros.get(m.p) || {}, m.d)); else if (m.s) outros.delete(m.s); };
  const L = linha({ endereco: () => `/jogo/${sala1}?k=${bilhete}`, chega: m => { for (const q of Array.isArray(m) ? m : [m]) um(q); avisa(); }, aoCair: () => { estado(false); if (outros.size) { outros.clear(); avisa(); } }, acabou: c => { api.fim = { 4003: 'cheia', 4004: 'fechou' }[c] || ''; if (api.fim) api.aoFim?.(api.fim); return !!api.fim; } });
  const sala = { presence: d => { eu = junta(eu, d); if (id && dentro) L.manda(d); return Promise.resolve(); }, peers: pega, onPeers: f => { pessoas.push(f); f({ peers: pega() }); }, onConnection: f => { ligacoes.push(f); f(dentro); } };

  // ---- a central: conta, amigos, conversas, lista de salas e fila ----
  let nPed = 0; const espera = new Map(), ouvem = new Map(), chaveAp = (() => { let k = ''; try { k = localStorage.getItem('dz_aparelho') || ''; } catch { /* sem memória */ } if (!/^[a-f0-9]{32}$/.test(k)) { k = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem('dz_aparelho', k); } catch { /* sem memória */ } } return k; })();
  const toca = (t, m) => { for (const f of ouvem.get(t) || []) f(m); };
  const C = linha({ endereco: () => '/central', aoAbrir: () => { central.ligada = true; toca('ligou'); }, aoCair: () => { const era = central.ligada; central.ligada = false; for (const f of espera.values()) f({ erro: 'internet' }); espera.clear(); if (era) toca('caiu'); }, chega: m => { if (m.r) { const f = espera.get(m.r); espera.delete(m.r); f?.(m); } else if (m.t) toca(m.t, m); } });
  const central = window.dzCentral = { ligada: false, chave: chaveAp, quando(t, f) { if (!ouvem.has(t)) ouvem.set(t, []); ouvem.get(t).push(f); }, liga: () => C.liga(),
    pede: (t, x = {}) => new Promise(ok => { const r = ++nPed, fim = setTimeout(() => { if (espera.delete(r)) ok({ erro: 'internet' }); }, 9000); if (!C.manda({ ...x, t, r })) { clearTimeout(fim); ok({ erro: 'internet' }); return; } espera.set(r, m => { clearTimeout(fim); ok(m); }); }) };
  // ---- tela cheia ----
  const raiz = document.documentElement, pede = raiz.requestFullscreen || raiz.webkitRequestFullscreen, app = () => matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true, esta = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const cheia = async () => { if (!pede || esta()) return; try { await pede.call(raiz, { navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* o aparelho não deixa travar a tela */ } };
  const casa = () => location.origin + location.pathname, manda1 = async (text, url) => { if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'Drop Zero', text, url }); api.mandou = true; return ''; } catch (e) { if (e?.name === 'AbortError') return ''; } } try { await navigator.clipboard.writeText(url); api.mandou = true; return 'Link copiado. Mande para o seu amigo.'; } catch { return 'Mande este link para o seu amigo: ' + url; } };
  const api = window.dzSala = {
    fim: '', aoFim: null, get dentro() { return dentro; }, get codigo() { return sala1; }, manda: manda1, casa,
    entra(q, b) { L.larga(); outros.clear(); id = null; eu = junta(eu, { j: null, pa: null, q: null }); estado(false); sala1 = q; bilhete = b; api.fim = ''; avisa(); L.liga(); },
    som: x => (sala1 && dentro ? L : C).cru(x), aoSom: null, // voz: na partida vai pela sala, na tela inicial pela central (js/voz.js)
    larga() { if (!sala1) return; L.larga(); sala1 = bilhete = ''; id = null; outros.clear(); estado(false); avisa(); },
    chama: s => manda1(`Bora um ${s.modo.toUpperCase().replace('X', s.modo === 'x1' ? 'X' : 'x')} no Drop Zero? Sala ${s.nome}, número ${s.id}` + (s.trava ? ' (tem senha)' : ''), casa() + '?sala=' + s.id),
    chamaEquipe: (c, t) => manda1(`Entra na minha equipe no Drop Zero! ${t}, código ${c}.`, casa() + '?equipe=' + c),
    tela: { get app() { return app(); }, get da() { return !!pede; }, get esta() { return esta(); }, entra: cheia, troca() { if (esta()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else cheia(); } }
  };
  window.claude = { use: async q => q === 'room' ? sala : null }; C.liga();
})();
