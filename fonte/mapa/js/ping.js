// Quem atirou primeiro. Cada celular tem um relógio diferente e a internet atrasa os recados: aqui os dois acertam os relógios (indo e voltando, como se mede o ping)
// e, quando dois se matam quase juntos, vale a hora em que cada tiro SAIU, e não a hora em que chegou. Os dois celulares fazem a mesma conta com os mesmos números, então só um morre.
const { round, min, max } = Math, n = Number.isFinite;
export function criarPing(amigos) {
  const eu = {}, R = new Map(), agora = eu.agora = () => round(performance.now()); let meu = null;
  // vai junto com o meu recado: que horas são aqui, e o último horário que recebi de cada um (com há quanto tempo chegou)
  eu.manda = () => { const t = agora(), novo = [...R.values()].some(r => r.am.length < 4); if (!meu || t - meu[0] > (novo ? 250 : 900)) meu = [t, [...R].filter(([, r]) => n(r.ck) && t - r.quando < 5000).slice(0, 8).map(([p, r]) => [p, r.ck, t - r.quando])]; return meu; };
  eu.ouve = q => {
    let r = R.get(q.peer); if (!r) R.set(q.peer, r = { ck: null, quando: 0, am: [], off: null, ping: 160 }); const c = q.dados?.ck; if (!Array.isArray(c) || !n(c[0]) || c[0] === r.ck) return; r.ck = c[0]; r.quando = round(q.quando || agora());
    const e = Array.isArray(c[1]) ? c[1].find(e => Array.isArray(e) && e[0] === amigos.meu) : null; if (!e || !n(e[1]) || !n(e[2])) return; const vai = r.quando - e[1] - e[2]; if (!(vai >= 0 && vai < 3000)) return;
    r.am.push([vai, c[0] - (r.quando - vai / 2)]); if (r.am.length > 10) r.am.shift(); r.off = r.am.reduce((a, b) => b[0] < a[0] ? b : a)[1]; const l = r.am.slice(-4); r.ping = max(...l.map(x => x[0])); // a volta mais rápida é a que mostra melhor a diferença dos relógios
  };
  eu.esquece = p => R.delete(p); eu.tem = R;
  eu.de = p => R.get(p)?.ping ?? 160; eu.off = p => { const o = R.get(p)?.off; return n(o) ? round(o) : null; }; // relógio dele menos o meu
  // tDele: hora do tiro dele que me zerou (no relógio dele); a: relógio dele menos o meu, medido por mim. tMeu: hora do meu tiro que zerou ele (no meu); b: relógio meu menos o dele, medido por ele. true: ele atirou primeiro
  eu.elePrimeiro = (tDele, a, tMeu, b, peer) => { const D = n(a) ? n(b) ? (a - b) / 2 : a : n(b) ? -b : null; if (!n(tDele) || !n(tMeu) || D === null || tDele - D === tMeu) return peer < amigos.meu; return tDele - D < tMeu; };
  eu.espera = (p, robo) => robo ? min(1000, eu.de(p) * 1.3 + 220) : min(2200, eu.de(p) * 2 + 450); // o máximo que espera: quase sempre a resposta dele (ca, em duelo.js) chega bem antes
  return eu;
}
