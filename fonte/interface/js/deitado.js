// O jogo é sempre deitado. Com o celular em pé (ou com a rotação travada) a página inteira gira 90 graus: é só virar o aparelho.
// Tela muito baixinha (Safari deitado com as abas em cima): a página inteira encolhe junto para caber (t.e), como se a tela tivesse ALTURA de altura.
// No computador, janela estreita vira uma faixa deitada no meio. O resto do jogo não precisa saber: as medidas da tela e do toque já saem viradas.
// iPhone, aberto pelo ícone da tela de início: às vezes ele diz que a tela é mais baixa do que é (desconta a barra da hora mesmo deitado) e sobrava uma faixa vazia embaixo. Ali o jogo ocupa a tela toda, então vale a medida do aparelho.
// aparelho antigo: o que o jogo usa e o navegador ainda não tem (iPhone que parou no iOS 15, Android com Chrome de 2021)
Object.hasOwn ||= (o, k) => Object.prototype.hasOwnProperty.call(o, k);
for (const C of [Array, String]) if (!C.prototype.at) Object.defineProperty(C.prototype, 'at', { configurable: true, writable: true, value(i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; } });
(() => {
  const ALTURA = 340, raiz = document.documentElement, acha = (o, k) => { for (; o; o = Object.getPrototypeOf(o)) { const d = Object.getOwnPropertyDescriptor(o, k); if (d) return d; } }, le = k => { const d = acha(window, k); return d.get ? () => d.get.call(window) : () => raiz[k === 'innerWidth' ? 'clientWidth' : 'clientHeight']; };
  const W = le('innerWidth'), H = le('innerHeight'), dedo = matchMedia('(pointer:coarse)'), t = { gira: false, outro: false, w: 1, h: 1, y: 0, r: 1, e: 1 }; let antes = '';
  const inteira = (w, h) => { if (navigator.standalone !== true) return h; const a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height), [lado, alto] = h > w ? [a, b] : [b, a]; return Math.abs(w - lado) <= 1 && alto > h && alto - h <= 100 ? alto : h; };
  const mede = () => {
    const w = W(), h0 = H(), h = inteira(w, h0); if (!w || !h0) return; if (/^(input|textarea)$/i.test(document.activeElement?.tagName) && document.activeElement.type !== 'range' && w === t.r) return; // teclado aberto não vira a tela
    t.r = w; t.gira = dedo.matches && h > w; t.w = t.gira ? h : w; t.h = t.gira ? w : Math.min(h, h > w ? Math.round(w * .6) : h); t.y = t.gira ? 0 : Math.round((h - t.h) / 2);
    const lr = t.w; t.e = Math.max(.6, Math.min(1, t.h / ALTURA)); t.w = Math.round(t.w / t.e); t.h = Math.round(t.h / t.e);
    for (const [k, x, n] of [['w900', t.w, 900], ['w700', t.w, 700], ['w600', t.w, 639], ['h480', t.h, 480]]) raiz.classList.toggle(k, x <= n); const s = [t.w, t.h, t.y, t.r, t.gira, t.outro, h > h0].join(); if (s === antes) return; antes = s; raiz.style.height = h > h0 ? h + 'px' : ''; raiz.classList.toggle('gira', t.gira); raiz.classList.toggle('outro', t.gira && t.outro); for (const [k, v] of [['w', t.w], ['h', t.h], ['y', t.y], ['r', t.r], ['l', lr]]) raiz.style.setProperty('--p-' + k, v + 'px'); raiz.style.setProperty('--p-e', t.e);
  };
  const troca = (o, k, get) => { try { Object.defineProperty(o, k, { configurable: true, enumerable: true, get }); } catch { /* fica a medida do navegador */ } };
  troca(window, 'innerWidth', () => t.w); troca(window, 'innerHeight', () => t.h);
  const M = MouseEvent.prototype, cx = acha(M, 'clientX').get, cy = acha(M, 'clientY').get; troca(M, 'clientX', function () { return t.gira ? t.outro ? t.w - cy.call(this) / t.e : cy.call(this) / t.e : cx.call(this) / t.e; }); troca(M, 'clientY', function () { return (t.gira ? t.outro ? cx.call(this) : t.r - cx.call(this) : cy.call(this) - t.y) / t.e; });
  const caixa = Element.prototype.getBoundingClientRect; Element.prototype.getBoundingClientRect = function () { const r = caixa.call(this), e = t.e; return t.gira ? t.outro ? new DOMRect(t.w - r.bottom / e, r.left / e, r.height / e, r.width / e) : new DOMRect(r.top / e, (t.r - r.right) / e, r.height / e, r.width / e) : t.y || e < 1 ? new DOMRect(r.left / e, (r.top - t.y) / e, r.width / e, r.height / e) : r; };
  // confere: o iPhone às vezes corrige a medida sem avisar
  mede(); addEventListener('resize', mede); addEventListener('orientationchange', () => { mede(); setTimeout(mede, 350); }); const confere = () => { const a = antes; mede(); if (a !== antes) dispatchEvent(new Event('resize')); }; addEventListener('pageshow', confere); document.addEventListener('visibilitychange', confere); window.visualViewport?.addEventListener('resize', confere); if (dedo.matches) setInterval(confere, 1000); addEventListener('focusout', () => setTimeout(mede, 350)); dedo.addEventListener?.('change', mede); window.deitado = t; t.lado = sim => { t.outro = !!sim; mede(); }; // para que lado virar o celular quando a rotação dele está travada
})();
