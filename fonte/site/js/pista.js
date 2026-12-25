// Pista de treino, toda cinza: escada, ponte, rampas, blocos, muretas, túnel e barra. Aqui ficam o desenho e as contas de pisar, bater e passar por baixo.
const { min, max, abs, floor, hypot, sqrt } = Math, lim = (v, a, b) => min(b, max(a, v));

// caixa: centro x, começo z, largura, comprimento, base e topo
const caixa = (x, z, l, c, y0, y1) => ({ x0: x - l / 2, x1: x + l / 2, z0: z, z1: z + c, y0, y1 });
// subida no sentido z, da altura "de" (no começo) até "ate" (no fim); com degraus vira escada
const subida = (x, z, l, c, de, ate, degraus = 0) => ({ ...caixa(x, z, l, c, 0, max(de, ate)), de, ate, degraus });

// ele começa em (0, 0) olhando para +z; x negativo é a direita dele
export const PISTA = [
  // no meio, em linha: muretas para pular, túnel para passar agachado, barra
  caixa(0, 5.0, 2.6, .30, 0, .38), caixa(0, 8.2, 2.6, .30, 0, .50),
  caixa(-.95, 12.0, .20, 2.6, 0, 1.48), caixa(.95, 12.0, .20, 2.6, 0, 1.48), caixa(0, 12.0, 2.1, 2.6, 1.48, 1.64),
  caixa(-1.4, 18.0, .16, .16, 0, 1.62), caixa(1.4, 18.0, .16, .16, 0, 1.62), caixa(0, 18.0, 2.96, .16, 1.48, 1.62),
  // à esquerda: escada, ponte (dá para passar por baixo em pé) e rampa para descer
  subida(4.4, 4.0, 1.9, 4.16, 0, 2.21, 13), caixa(4.4, 8.16, 1.9, 3.0, 2.05, 2.21), subida(4.4, 11.16, 1.9, 5.8, 2.21, 0),
  // à direita: blocos em escadinha, cada um dá para subir com um pulo
  caixa(-4.0, 4.6, 1.7, 1.7, 0, .48), caixa(-4.0, 6.3, 1.7, 1.7, 0, .96), caixa(-4.0, 8.0, 1.7, 1.7, 0, 1.44),
  // rampa curta para pular lá de cima e blocos separados para pular de um para o outro
  subida(-4.0, 12.2, 1.8, 2.6, 0, .80), caixa(-4.0, 14.8, 1.8, .9, 0, .80),
  caixa(-7.4, 4.6, .9, .9, 0, .45), caixa(-7.4, 6.8, .9, .9, 0, .45), caixa(-7.4, 9.0, .9, .9, 0, .45), caixa(-7.4, 11.2, .9, .9, 0, .45),
];

export class Mundo {
  constructor(solidos = PISTA) {
    this.S = solidos; this.gx = this.gz = 0; this.vazio = []; this.Q = new Map(); this.pego = null; // quadrados de 4 m: só confere o que está perto
    for (const s of solidos) this._quadros(s, l => l.push(s));
  }
  _quadros(s, f) { for (let i = floor((s.x0 - .8) / 4); i <= floor((s.x1 + .8) / 4); i++) for (let j = floor((s.z0 - .8) / 4); j <= floor((s.z1 + .8) / 4); j++) { const k = i * 1000 + j; if (!this.Q.has(k)) this.Q.set(k, []); f(this.Q.get(k)); } }
  // coisas que aparecem e somem no meio do jogo (parede de gelo)
  poe(s) { this.S.push(s); this._quadros(s, l => l.push(s)); }
  tira(s) { const t = l => { const i = l.indexOf(s); if (i >= 0) l.splice(i, 1); }; t(this.S); this._quadros(s, t); }
  perto(x, z) { return this.Q.get(floor(x / 4) * 1000 + floor(z / 4)) || this.vazio; }
  // altura do topo neste ponto; pe = degrau de verdade, senão a linha média da escada (o corpo sobe liso, o pé pisa no degrau)
  topo(s, x, z, pe) {
    if (s.de === undefined) return s.y1; const t = lim(s.eixo === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0), 0, 1), h = s.ate - s.de; if (!s.degraus) return s.de + h * t;
    const n = s.degraus, H = abs(h), u = h > 0 ? t : 1 - t; const b = min(s.de, s.ate); return b + (pe ? min(n, floor(u * n + 1e-6) + 1) * H / n : min(H, u * H + H / n / 2));
  }
  // chão mais alto embaixo de um círculo, sem passar de "ate"; deixa a inclinação em gx/gz
  chao(x, z, ate, raio = 0, pe = false, ateRampa = ate) {
    let g = 0; this.gx = this.gz = 0; this.escada = false;
    for (const s of this.perto(x, z)) {
      const px = lim(x, s.x0, s.x1), pz = lim(z, s.z0, s.z1); if (abs(px - x) > raio || abs(pz - z) > raio || hypot(px - x, pz - z) > raio) continue;
      const h = this.topo(s, px, pz, pe); if (h <= g || h > (s.de === undefined ? ate : ateRampa)) continue;
      g = h; this.gx = this.gz = 0; this.escada = !!s.degraus; if (s.de !== undefined && z >= s.z0 && z <= s.z1 && x >= s.x0 && x <= s.x1 && !(pe && s.degraus)) { if (s.eixo === 'x') this.gx = (s.ate - s.de) / (s.x1 - s.x0); else this.gz = (s.ate - s.de) / (s.z1 - s.z0); }
    }
    return g;
  }
  // meio do degrau que está neste ponto (ou nada, se não for escada)
  degrau(x, z, y) { for (const s of this.perto(x, z)) if (s.degraus && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && abs(this.topo(s, x, z) - y) < .9) { const X = s.eixo === 'x', a = X ? s.x0 : s.z0, c = ((X ? s.x1 : s.z1) - a) / s.degraus; return { x: X, m: a + (floor(((X ? x : z) - a) / c) + .5) * c }; } return null; }
  teto(x, z, y, raio = .22) { let t = 99; for (const s of this.perto(x, z)) if (s.y0 > y && s.y0 < t && hypot(lim(x, s.x0, s.x1) - x, lim(z, s.z0, s.z1) - z) < raio) t = s.y0; return t; }
  // empurra o círculo para fora do que está entre o joelho e a cabeça; soma a direção da batida em o.nx/nz
  bater(p, y0, y1, r, o, rampa = 0) {
    o.nx = o.nz = 0;
    for (let v = 0; v < 3; v++) { let mexeu = false;
      for (const s of this.perto(p.x, p.z)) {
        if (s.y0 >= y1) continue; const px = lim(p.x, s.x0, s.x1), pz = lim(p.z, s.z0, s.z1); let dx = p.x - px, dz = p.z - pz; const d = hypot(dx, dz); if (d >= r || this.topo(s, px, pz) <= y0 + (s.de === undefined ? 0 : rampa)) continue;
        let f; if (d > 1e-6) { dx /= d; dz /= d; f = r - d; } else { const q = [[p.x - s.x0, -1, 0], [s.x1 - p.x, 1, 0], [p.z - s.z0, 0, -1], [s.z1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; dx = q[1]; dz = q[2]; f = q[0] + r; }
        p.x += dx * f; p.z += dz * f; o.nx += dx; o.nz += dz; mexeu = true;
      } if (!mexeu) break; }
    const l = hypot(o.nx, o.nz); if (l > 1e-6) { o.nx /= l; o.nz /= l; } return l > 1e-6;
  }
  // cabe um corpo aqui (sem empurrar nada)?
  livre(x, z, y0, y1, r) { for (const s of this.perto(x, z)) if (s.y0 < y1 && s.y1 > y0 && hypot(x - lim(x, s.x0, s.x1), z - lim(z, s.z0, s.z1)) < r) return false; return true; }
  // janela ou mureta fina na direção (dx, dz). y0 = altura do pé, piso = altura do chão. Devolve por onde passar, ou nada
  janela(x, z, dx, dz, y0, piso, alcance, noAr = false) {
    let m = null; const L = new Set([...this.perto(x, z), ...this.perto(x + dx * alcance, z + dz * alcance)]);
    for (const s of L) {
      if (s.de !== undefined || s.y1 < piso + .38 || s.y1 > piso + 1.66 || s.y1 < y0 + (noAr ? -.40 : .12) || s.y0 > piso + .5) continue;
      for (const X of [true, false]) { // atravessa em x ou em z, sempre reto
        const d = X ? dx : dz; if (abs(d) < .5) continue; const n = d > 0 ? 1 : -1, a = X ? (n > 0 ? s.x0 : s.x1) : (n > 0 ? s.z0 : s.z1), b = X ? (n > 0 ? s.x1 : s.x0) : (n > 0 ? s.z1 : s.z0), p = X ? x : z, q = X ? z : x, q0 = X ? s.z0 : s.x0, q1 = X ? s.z1 : s.x1, falta = (a - p) * n;
        if ((b - a) * n > .70 || falta < -.05 || falta > alcance || q1 - q0 < .55 || m && m.falta <= falta) continue; // grosso demais, longe demais ou estreito demais
        const bate = q + (X ? dz : dx) / abs(d) * falta; if (bate < q0 - .25 || bate > q1 + .25) continue;
        const cabe = u => { const l = (c, y) => X ? this.livre(c, u, y, s.y1 + 1.12, .24) : this.livre(u, c, y, s.y1 + 1.12, .24); return l((a + b) / 2, s.y1 + .06) && l(b + n * .34, s.y1 + .06) && l(a - n * .30, max(y0 + .3, s.y1 - .1)); };
        let u = null; const c = lim(bate, q0 + .26, q1 - .26); for (let i = 0; i <= 16 && u === null; i++) { const t = c + (i % 2 ? 1 : -1) * ((i + 1) >> 1) * .08; if (t > q0 + .2 && t < q1 - .2 && cabe(t)) u = t; } if (u === null) continue; // procura o lugar mais perto de onde ele vai bater
        const P = (c, f) => X ? f(c, u) : f(u, c), teto = P((a + b) / 2, (x, z) => this.teto(x, z, s.y1 + .2)); if (teto > s.y1 + 2.6 && (s.y1 < piso + .62 || s.y1 < y0 + .12)) continue; // mureta baixinha sem nada em cima: o pulo normal passa
        if (P(b + n * .34, (x, z) => this.chao(x, z, s.y1 + .1, .15)) > s.y1 - .22) continue; // do outro lado é plano: não é janela
        m = { X, n, a, b, u, topo: s.y1, falta };
      }
    } return m;
  }
  // até onde dá para ir de "o" na direção "d" sem entrar em nada (para a câmera não atravessar)
  raio(o, d, longe, gordo = .14) {
    let m = longe; this.pego = null; // pego: em que peça o raio parou
    const ax = min(o.x, o.x + d.x * longe) - gordo, bx = max(o.x, o.x + d.x * longe) + gordo, ay = min(o.y, o.y + d.y * longe) - gordo, by = max(o.y, o.y + d.y * longe) + gordo, az = min(o.z, o.z + d.z * longe) - gordo, bz = max(o.z, o.z + d.z * longe) + gordo;
    for (const s of this.S) if (s.x1 >= ax && s.x0 <= bx && s.z1 >= az && s.z0 <= bz && s.y1 >= ay && s.y0 <= by) for (const e of [gordo, .02]) {
      const planos = [[1, 0, 0, s.x1], [-1, 0, 0, -s.x0], [0, 1, 0, s.y1], [0, -1, 0, -s.y0], [0, 0, 1, s.z1], [0, 0, -1, -s.z0]];
      if (s.de !== undefined) { const X = s.eixo === 'x', a0 = X ? s.x0 : s.z0, k = (s.ate - s.de) / ((X ? s.x1 : s.z1) - a0), n = sqrt(1 + k * k), folga = s.degraus ? abs(s.ate - s.de) / s.degraus * .5 : 0; planos.push([X ? -k / n : 0, 1 / n, X ? 0 : -k / n, (s.de + folga - k * a0) / n]); }
      let a = -1e9, b = 1e9; for (const [x, y, z, w] of planos) { const dist = w + e - (x * o.x + y * o.y + z * o.z), v = x * d.x + y * d.y + z * d.z; if (abs(v) < 1e-9) { if (dist < 0) b = -1e9; } else if (v < 0) a = max(a, dist / v); else b = min(b, dist / v); }
      if (a > b || b < 0) break; if (a < 0) continue; if (a < m) { m = a; this.pego = s; } break; // se já começa encostado, testa de novo sem a folga
    }
    return m;
  }
}

// o desenho: tudo numa malha só, cinza liso
export function criarPista(T, solidos = PISTA) {
  const pos = [], idx = []; const face = (...v) => { const n = pos.length / 3; for (const p of v) pos.push(...p); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const bloco = (x0, x1, z0, z1, y0, a, b) => { // a e b: altura do topo no começo e no fim
    face([x0, a, z0], [x0, b, z1], [x1, b, z1], [x1, a, z0]); if (y0 > 0) face([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    face([x0, y0, z0], [x0, a, z0], [x1, a, z0], [x1, y0, z0]); face([x1, y0, z1], [x1, b, z1], [x0, b, z1], [x0, y0, z1]); face([x0, y0, z1], [x0, b, z1], [x0, a, z0], [x0, y0, z0]); face([x1, y0, z0], [x1, a, z0], [x1, b, z1], [x1, y0, z1]); };
  for (const s of solidos) {
    if (!s.degraus) bloco(s.x0, s.x1, s.z0, s.z1, s.y0, s.de ?? s.y1, s.ate ?? s.y1);
    else for (let i = 0, n = s.degraus, c = (s.z1 - s.z0) / n; i < n; i++) { const h = s.y1 * (s.ate > s.de ? i + 1 : n - i) / n; bloco(s.x0, s.x1, s.z0 + i * c, s.z0 + (i + 1) * c, 0, h, h); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#9a9da1', roughness: .85, metalness: 0 })); m.castShadow = m.receiveShadow = true; return m;
}
