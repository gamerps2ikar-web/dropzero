// O jogo é sempre deitado. Com o celular em pé (ou com a rotação travada) a página inteira gira 90 graus: é só virar o aparelho.
// No computador, janela estreita vira uma faixa deitada no meio. O resto do jogo não precisa saber: as medidas da tela e do toque já saem viradas.
(() => {
  const raiz = document.documentElement, acha = (o, k) => { for (; o; o = Object.getPrototypeOf(o)) { const d = Object.getOwnPropertyDescriptor(o, k); if (d) return d; } }, le = k => { const d = acha(window, k); return d.get ? () => d.get.call(window) : () => raiz[k === 'innerWidth' ? 'clientWidth' : 'clientHeight']; };
  const W = le('innerWidth'), H = le('innerHeight'), dedo = matchMedia('(pointer:coarse)'), t = { gira: false, outro: false, w: 1, h: 1, y: 0, r: 1 }; let antes = '';
  const mede = () => {
    const w = W(), h = H(); if (!w || !h) return; if (/^(input|textarea)$/i.test(document.activeElement?.tagName) && document.activeElement.type !== 'range' && w === t.r) return; // teclado aberto não vira a tela
    t.r = w; t.gira = dedo.matches && h > w; t.w = t.gira ? h : w; t.h = t.gira ? w : Math.min(h, h > w ? Math.round(w * .6) : h); t.y = t.gira ? 0 : Math.round((h - t.h) / 2);
    const s = [t.w, t.h, t.y, t.r, t.gira, t.outro].join(); if (s === antes) return; antes = s; raiz.classList.toggle('gira', t.gira); raiz.classList.toggle('outro', t.gira && t.outro); for (const [k, v] of [['w', t.w], ['h', t.h], ['y', t.y], ['r', t.r]]) raiz.style.setProperty('--p-' + k, v + 'px');
  };
  const troca = (o, k, get) => { try { Object.defineProperty(o, k, { configurable: true, enumerable: true, get }); } catch { /* fica a medida do navegador */ } };
  troca(window, 'innerWidth', () => t.w); troca(window, 'innerHeight', () => t.h);
  const M = MouseEvent.prototype, cx = acha(M, 'clientX').get, cy = acha(M, 'clientY').get; troca(M, 'clientX', function () { return t.gira ? t.outro ? t.w - cy.call(this) : cy.call(this) : cx.call(this); }); troca(M, 'clientY', function () { return t.gira ? t.outro ? cx.call(this) : t.r - cx.call(this) : cy.call(this) - t.y; });
  const caixa = Element.prototype.getBoundingClientRect; Element.prototype.getBoundingClientRect = function () { const r = caixa.call(this); return t.gira ? t.outro ? new DOMRect(t.w - r.bottom, r.left, r.height, r.width) : new DOMRect(r.top, t.r - r.right, r.height, r.width) : t.y ? new DOMRect(r.left, r.top - t.y, r.width, r.height) : r; };
  mede(); addEventListener('resize', mede); addEventListener('orientationchange', () => { mede(); setTimeout(mede, 350); }); addEventListener('focusout', () => setTimeout(mede, 350)); dedo.addEventListener?.('change', mede); window.deitado = t; t.lado = sim => { t.outro = !!sim; mede(); }; // para que lado virar o celular quando a rotação dele está travada
})();
