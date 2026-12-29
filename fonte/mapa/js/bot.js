// O outro boneco: anda sozinho pelo mapa, vem, foge, anda de lado, agacha, pula e faz o movimento de atirar. Não machuca ninguém.
import { comRosto } from './roupa.js';
import { tinta } from './aparelho.js';
import { montar } from './boneco.js';
import { Boneco, COLDRE } from './movimento.js';
import { criarFuzil, criarPistola, criarColdre, criarClarao } from './arma.js';
import { LADO } from './mapa.js';
import { tomba, CAIDO } from './duelo.js';
const T = window.THREE, { sin, cos, atan2, min, max, abs, hypot, floor, PI } = Math, ale = (a = 0, b = 1) => a + (b - a) * Math.random(), volta = a => atan2(sin(a), cos(a));

// ---------- caminhos: quadradinhos de 80 cm por onde dá para andar no chão ----------
export class Trilha {
  constructor(mundo) {
    const n = this.n = floor((LADO * 2 - 1.6) / .8); this.c = .8; this.o = -LADO + .8; this.livre = new Uint8Array(n * n).fill(1); const R = .46;
    for (const s of mundo.S) { if (s.y0 > 1.9) continue; const a = max(0, floor((s.x0 - R - this.o) / .8)), b = min(n - 1, floor((s.x1 + R - this.o) / .8) + 1), c = max(0, floor((s.z0 - R - this.o) / .8)), d = min(n - 1, floor((s.z1 + R - this.o) / .8) + 1);
      for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const x = this.o + i * .8, z = this.o + j * .8, px = min(s.x1, max(s.x0, x)), pz = min(s.z1, max(s.z0, z)); if (s.pedra ? mundo.encosta(s, x, z, .25)?.d < R : hypot(px - x, pz - z) < R && mundo.topo(s, px, pz) > .25) this.livre[i * n + j] = 0; } }
    this.g = new Float32Array(n * n); this.de = new Int32Array(n * n);
    // só vale o que dá para alcançar a partir do começo dele
    const vai = new Uint8Array(n * n), fila = [this.cel(0, 22)]; vai[fila[0]] = 1; while (fila.length) { const k = fila.pop(); for (const q of [k - n, k + n, k % n ? k - 1 : -1, k % n < n - 1 ? k + 1 : -1]) if (q >= 0 && q < n * n && this.livre[q] && !vai[q]) { vai[q] = 1; fila.push(q); } } this.livre = vai;
  }
  cel(x, z) { const l = v => min(this.n - 1, max(0, Math.round((v - this.o) / .8))); return l(x) * this.n + l(z); }
  ponto(k) { return [this.o + floor(k / this.n) * .8, this.o + k % this.n * .8]; }
  perto(x, z) { const n = this.n, k = this.cel(x, z); if (this.livre[k]) return k; const i = floor(k / n), j = k % n; let m = -1, d = 1e9; for (let r = 1; r < 14 && m < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (max(abs(a), abs(b)) !== r || i + a < 0 || j + b < 0 || i + a >= n || j + b >= n || !this.livre[(i + a) * n + j + b]) continue; const q = a * a + b * b; if (q < d) { d = q; m = (i + a) * n + j + b; } } return m; }
  reto(x, z, a, b) { const d = hypot(a - x, b - z), q = Math.ceil(d / .3); for (let i = 1; i < q; i++) if (!this.livre[this.cel(x + (a - x) * i / q, z + (b - z) * i / q)]) return false; return true; }
  achar(x, z, a, b) {
    const n = this.n, s = this.perto(x, z), f = this.perto(a, b); if (s < 0 || f < 0) return []; const { g, de, livre } = this; g.fill(1e9); de.fill(-1); g[s] = 0; const fi = floor(f / n), fj = f % n, h = k => hypot(floor(k / n) - fi, k % n - fj), H = [[h(s), s]];
    const sobe = v => { let i = H.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, tira = () => { const v = H[0], u = H.pop(); if (H.length) { H[0] = u; let i = 0; for (;;) { let m = i; const e = 2 * i + 1; if (e < H.length && H[e][0] < H[m][0]) m = e; if (e + 1 < H.length && H[e + 1][0] < H[m][0]) m = e + 1; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return v; };
    while (H.length) { const [fk, k] = tira(); if (k === f) break; if (fk > g[k] + h(k) + 1e-3) continue; const i = floor(k / n), j = k % n; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { if (!u && !v || i + u < 0 || j + v < 0 || i + u >= n || j + v >= n) continue; const q = k + u * n + v; if (!livre[q] || u && v && (!livre[k + u * n] || !livre[k + v])) continue; const c = g[k] + (u && v ? 1.4142 : 1); if (c < g[q] - 1e-4) { g[q] = c; de[q] = k; sobe([c + h(q), q]); } } }
    if (de[f] < 0) return []; const l = []; for (let k = f; k !== s; k = de[k]) l.push(this.ponto(k)); l.reverse(); const r = []; let p = [x, z]; for (let i = 0; i < l.length;) { let j = i; while (j + 1 < l.length && this.reto(p[0], p[1], ...l[j + 1])) j++; r.push(p = l[j]); i = j + 1; } return r;
  }
}

export function criarBot({ dados, cena, jogador }) {
  const { mundo } = cena, pele = comRosto(tinta({ vertexColors: true, color: '#8f959d', roughness: .62 })), claro = tinta({ color: '#c9ccd0', roughness: .5 }), escuro = tinta({ color: '#33363b', roughness: .5 });
  const b = montar(dados, pele), arma = criarFuzil(claro, escuro), pistola = criarPistola(claro, escuro), coldre = criarColdre(escuro); b.raiz.add(arma, pistola); coldre.casca.position.copy(COLDRE.p); coldre.casca.quaternion.copy(COLDRE.q); b.O.coxaD.add(coldre.casca, coldre.tiras); cena.s.add(b.raiz); arma.userData.mira.ponto.visible = false;
  const B = new Boneco(b, arma, pistola, mundo), luz = criarClarao(arma, .026, .522); B.aoAtirar = q => { if (q === 'fuzil') luz.brilha(); }; const trilha = new Trilha(mundo);
  const eu = { B, b, trilha, ordem: 'livre', faz: 'passeia', ve: false, dist: 0 }, cmd = { x: 0, z: 0, v: 0, agachado: false, olha: PI, olhaMira: PI, mira: false, tiro: false, alvo: new T.Vector3() }, o = new T.Vector3(), d = new T.Vector3();
  B.colocar(0, 22, PI); B.usar('fuzil'); let t = 1.2, rota = [], refaz = 0, lado = 1, trocaLado = 0, rajada = 0, pausa = .6, pulo = 3, preso = 0, ax = 0, az = 22, destino = null, desconto = 0;
  const longeDele = () => { const P = jogador.pos, p = B.pos; let m = null, n = -1e9; for (let i = 0; i < 22; i++) { const x = ale(-29, 29), z = ale(-29, 29), k = trilha.cel(x, z); if (!trilha.livre[k]) continue; const dp = hypot(x - P.x, z - P.z), de = hypot(x - p.x, z - p.z), v = min(30, dp) - .3 * de - 9 * max(0, ((x - p.x) * (P.x - p.x) + (z - p.z) * (P.z - p.z)) / (de * hypot(P.x - p.x, P.z - p.z) + .1)); if (v > n) { n = v; m = [x, z]; } } return m; };
  const muda = faz => { eu.faz = faz; rota = []; refaz = 0; destino = null; t = { vem: ale(5, 9), foge: ale(4, 7), lado: ale(2.5, 5), agacha: ale(1.6, 3), passeia: ale(4, 7), parado: 1e9 }[faz]; };
  const escolhe = () => { if (eu.ordem === 'parado') return muda('parado'); if (eu.ordem === 'foge') return muda('foge'); if (eu.ordem === 'vem') return muda(eu.dist < 7 && eu.ve ? 'lado' : 'vem'); const r = Math.random(), q = eu.dist; muda(q > 24 ? (r < .7 ? 'vem' : 'passeia') : q < 7 ? (r < .5 ? 'foge' : r < .85 ? 'lado' : 'agacha') : r < .3 ? 'vem' : r < .6 ? 'lado' : r < .8 ? 'foge' : r < .92 ? 'agacha' : 'passeia'); };
  eu.mandar = m => { eu.ordem = m; escolhe(); };
  // no treino ele tem vida: leva(x) devolve true quando esse tiro derruba; depois de um tempo levanta longe de mim
  const VIDA = 200, LEVANTA = 2.2; let cai = 0, tMorto = 0; eu.peer = 'treino';
  eu.revive = () => { eu.vida = VIDA; eu.morto = false; cai = 0; b.raiz.rotation.x = 0; }; eu.revive();
  eu.leva = x => { if (eu.morto) return false; eu.vida -= x; if (eu.vida > 0) return false; eu.vida = 0; eu.morto = true; tMorto = LEVANTA; return true; };
  const levanta = () => { let m = null, n = -1; for (const [x, z] of [[0, -24], [0, 22], [-27, 0], [27, 0]]) { const q = hypot(x - jogador.pos.x, z - jogador.pos.z) + ale(0, 8); if (q > n) { n = q; m = [x, z]; } } const [x, z] = trilha.ponto(trilha.perto(...m)); eu.revive(); B.colocar(x, z, atan2(jogador.pos.x - x, jogador.pos.z - z)); B.encher(); cmd.olha = B.vira; ax = x; az = z; preso = 0; escolhe(); };
  eu.passo = dt => {
    if (eu.morto) { if ((tMorto -= dt) <= 0) levanta(); else { B.atualizar(dt, CAIDO(cmd)); luz.passo(dt); cai = min(1, cai + dt / .55); tomba(b, cai); return; } }
    const P = jogador.pos, p = B.pos, dx = P.x - p.x, dz = P.z - p.z, dist = eu.dist = hypot(dx, dz), para = atan2(dx, dz);
    o.set(p.x, p.y + 1.5 - .5 * B.agacha, p.z); d.set(P.x, P.y + 1.15 - .35 * jogador.agacha, P.z).sub(o); const l = d.length(); d.divideScalar(l || 1); eu.ve = l < 45 && mundo.raio(o, d, l, .02) >= l - .05;
    if ((t -= dt) < 0) escolhe(); let f = eu.faz; if (f === 'vem' && dist < 4.5 && eu.ve && abs(dy(P, p)) < 1.5) { muda('lado'); f = 'lado'; } if (f === 'lado' && !eu.ve && t > .4) { muda('vem'); f = 'vem'; }
    // ---- para onde ir ----
    let x = 0, z = 0, v = 0; refaz -= dt; const seguir = () => { while (rota.length && hypot(rota[0][0] - p.x, rota[0][1] - p.z) < (rota.length > 1 ? .55 : .35)) rota.shift(); if (!rota.length) return false; x = rota[0][0] - p.x; z = rota[0][1] - p.z; const q = hypot(x, z) || 1; x /= q; z /= q; return true; };
    if (f === 'vem') { if (refaz <= 0) { rota = trilha.achar(p.x, p.z, P.x, P.z); refaz = .7; } v = 5; if (!seguir() || dist < 2.4) v = 0; }
    else if (f === 'foge' || f === 'passeia') { if (!destino || refaz <= 0) { destino = f === 'foge' ? longeDele() : trilha.ponto(trilha.perto(ale(-27, 27), ale(-27, 27))); rota = destino ? trilha.achar(p.x, p.z, ...destino) : []; refaz = f === 'foge' ? 3.5 : 9; } v = f === 'foge' ? 5 : 1.5; if (!seguir()) { v = 0; refaz = min(refaz, .25); } }
    else if (f === 'lado') { trocaLado -= dt; const cx = cos(para), cz = -sin(para), cabe = s => trilha.livre[trilha.cel(p.x + cx * s * 1.1, p.z + cz * s * 1.1)]; if (trocaLado < 0) { lado = -lado; trocaLado = ale(.7, 1.7); } if (!cabe(lado)) { lado = -lado; trocaLado = ale(.7, 1.4); } const perto = dist < 5 ? -.6 : dist > 13 ? .5 : 0; x = cx * lado + sin(para) * perto; z = cz * lado + cos(para) * perto; const q = hypot(x, z); x /= q; z /= q; v = cabe(lado) ? 3 : 0; if (v && !trilha.livre[trilha.cel(p.x + x * .9, p.z + z * .9)]) { x = cx * lado; z = cz * lado; } }
    // ---- preso em alguma coisa: refaz o caminho e tenta pular ----
    if (v > 1) { preso += dt; if (hypot(p.x - ax, p.z - az) > .45) { preso = 0; ax = p.x; az = p.z; } if (preso > .9) { preso = 0; refaz = 0; destino = null; lado = -lado; B.pular(); } } else preso = 0;
    // ---- atirar em rajadas, só quando está vendo ----
    const luta = f === 'lado' || f === 'agacha' || f === 'vem' && dist < 20; if (luta && eu.ve) { if (rajada > 0) { rajada -= dt; if (rajada <= 0) pausa = ale(.5, 1.3); } else if ((pausa -= dt) <= 0) rajada = ale(.35, 1.1); } else { rajada = 0; pausa = max(pausa, .35); }
    cmd.tiro = rajada > 0; cmd.mira = cmd.tiro || f === 'agacha' || f === 'lado'; cmd.agachado = f === 'agacha';
    if ((pulo -= dt) < 0) { pulo = ale(2.5, 6); if (v > 2.5 && f !== 'passeia') B.pular(); }
    // ---- vira o corpo aos poucos ----
    const quer = cmd.mira || f === 'parado' || !v ? para : atan2(x, z); cmd.olha += max(-8 * dt, min(8 * dt, volta(quer - cmd.olha))); cmd.olhaMira = cmd.olha; cmd.x = x; cmd.z = z; cmd.v = v; cmd.alvo.set(P.x + sin(performance.now() * .0031) * .25, P.y + 1.15 - .35 * jogador.agacha + sin(performance.now() * .0043) * .15, P.z);
    B.atualizar(dt, cmd); luz.passo(dt); const L = LADO - .85; p.x = min(L, max(-L, p.x)); p.z = min(L, max(-L, p.z));
    if (dist < .62 && abs(dy(P, p)) < 1.6) { const q = (.62 - dist) / (dist || 1); p.x -= dx * q; p.z -= dz * q; } // não entra um no outro
  };
  const dy = (a, c) => a.y - c.y;
  return eu;
}
