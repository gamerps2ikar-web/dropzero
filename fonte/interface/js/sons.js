// Sons feitos na hora pelo navegador, sem baixar arquivo: tiro, passo, clique, prêmio. O iPhone só libera som depois do primeiro toque.
export function criarSons(vol) { // vol(tipo) -> 0 a 1
  const C = window.AudioContext || window.webkitAudioContext; let x = null, ruido = null; const { min, max } = Math;
  const liga = () => { if (!C) return; try { if (!x) { x = new C(); ruido = x.createBuffer(1, x.sampleRate * .4 | 0, x.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (x.state !== 'running') x.resume()?.catch?.(() => {}); } catch { /* sem som */ } };
  for (const n of ['pointerup', 'touchend', 'keydown', 'manete']) addEventListener(n, liga, { capture: true, passive: true });
  const saida = (tipo, forca, lado) => { const v = vol(tipo) * forca; if (!x || x.state !== 'running' || v < .004) return null; const g = x.createGain(); g.gain.value = v; if (lado && x.createStereoPanner) { const p = x.createStereoPanner(); p.pan.value = max(-1, min(1, lado)); g.connect(p).connect(x.destination); } else g.connect(x.destination); return g; };
  const sopro = (g, dur, f0, f1, v, q = .7) => { const t = x.currentTime, s = x.createBufferSource(), f = x.createBiquadFilter(), e = x.createGain(); s.buffer = ruido; f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(e).connect(g); s.start(t, Math.random() * .1, dur + .02); };
  const nota = (g, tipo, f0, f1, dur, v, quando = 0) => { const t = x.currentTime + quando, o = x.createOscillator(), e = x.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(v, t + .004); e.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(e).connect(g); o.start(t); o.stop(t + dur + .02); };
  return {
    tiro(a, forca = 1, lado = 0) { // a: a ficha da arma; cada classe tem um som, e as mais fortes são mais graves
      const g = saida('tiros', forca * .5, lado); if (!g) return; const c = a?.classe || 'fuzil', id = a?.id;
      if (c === 'corpo') { sopro(g, .20, 900, 2600, .55, 2.2); return; } if (id === 'usp') { sopro(g, .09, 2400, 500, .5); nota(g, 'triangle', 190, 90, .06, .35); return; }
      const [dur, f0, f1, n0, n1, nd, v] = { fuzil: [.16, 5200, 420, 170, 48, .11, .9], precisao: [.24, 5600, 300, 150, 42, .16, 1], sniper: [.38, 6200, 170, 130, 30, .30, 1.25], sub: [.11, 6200, 700, 210, 70, .08, .75], escopeta: [.30, 3800, 180, 120, 34, .22, 1.2], pistola: [.13, 6800, 700, 230, 70, .09, .9] }[c], k = a?.dano > 45 && c === 'pistola' ? 1.5 : 1; sopro(g, min(.38, dur * k), f0, f1 / k, v); nota(g, 'triangle', n0 / k, n1 / k, nd * k, v);
    },
    passo(forca = 1, lado = 0) { const g = saida('passos', forca * .42, lado); if (g) { sopro(g, .07, 620 + Math.random() * 240, 140, .7); nota(g, 'sine', 95, 52, .06, .55); } },
    recarrega(n) { const g = saida('tiros', .34); if (!g) return; if (n === 0) nota(g, 'square', 420, 300, .03, .3); else { sopro(g, .05, n === 2 ? 5200 : 3200, 900, .7, 2); nota(g, 'square', n === 2 ? 880 : 520, n === 2 ? 420 : 300, .035, .45); if (n === 2) { nota(g, 'square', 640, 360, .04, .4, .11); } } },
    clique() { const g = saida('menu', .22); if (g) nota(g, 'triangle', 520, 720, .055, .8); },
    tique() { const g = saida('menu', .18); if (g) nota(g, 'square', 1100, 700, .02, .5); },
    abate(capa) { const g = saida('tiros', .55); if (!g) return; nota(g, 'triangle', capa ? 1568 : 660, capa ? 1568 : 660, .10, .8); nota(g, 'triangle', capa ? 2093 : 880, capa ? 2093 : 880, .22, .9, .08); sopro(g, .12, 1400, 300, .4); },
    gelo(f = 1) { const g = saida('tiros', .6 * f); if (g) { sopro(g, .26, 900, 5200, .6, 1.4); nota(g, 'triangle', 320, 1250, .16, .35); } },
    lasca(f = 1) { const g = saida('tiros', .22 * f); if (g) nota(g, 'triangle', 2600, 1700, .05, .6); },
    quebra(f = 1) { const g = saida('tiros', .7 * f); if (g) { sopro(g, .34, 6500, 1200, .8, 1); [2900, 2300, 3400].forEach((h, i) => nota(g, 'sine', h, h * .8, .10, .35, i * .05)); } },
    pega() { const g = saida('passos', .4); if (g) { nota(g, 'sine', 620, 620, .06, .7); nota(g, 'sine', 930, 930, .09, .7, .05); } },
    cura(inala) { const g = saida('passos', .5); if (!g) return; if (inala) sopro(g, .5, 3200, 900, .8, 1.2); else sopro(g, .22, 1500, 700, .7); },
    curou() { const g = saida('passos', .45); if (g) [523, 784].forEach((f, i) => nota(g, 'sine', f, f, .16, .7, i * .09)); },
    acerto(capa) { const g = saida('tiros', .3); if (g) nota(g, 'sine', capa ? 1500 : 980, capa ? 1900 : 900, .06, .8); },
    premio() { const g = saida('menu', .32); if (g) [523, 659, 784, 1047].forEach((f, i) => nota(g, 'triangle', f, f, .2, .6, i * .085)); },
    vento() { const g = saida('passos', .8); if (g) sopro(g, .39, 500, 2600, .8, .9); },
    abre() { const g = saida('passos', .9); if (g) { sopro(g, .30, 3800, 240, 1, .8); nota(g, 'sine', 120, 60, .16, .6); } },
    vitoria() { const g = saida('menu', .42); if (g) [[392, 0], [523, .13], [659, .26], [784, .39], [659, .56], [784, .68], [1047, .82]].forEach(([f, t], i) => { nota(g, 'triangle', f, f, i > 5 ? .7 : .2, .7, t); nota(g, 'square', f / 2, f / 2, i > 5 ? .6 : .16, .16, t); }); },
    nao() { const g = saida('menu', .25); if (g) nota(g, 'triangle', 260, 170, .14, .7); },
    recado() { const g = saida('menu', .28); if (g) { nota(g, 'sine', 740, 740, .1, .7); nota(g, 'sine', 988, 988, .14, .7, .09); } },
  };
}
