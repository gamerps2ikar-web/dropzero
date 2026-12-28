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

// pedra: usa o formato do desenho, não uma caixa. t = triângulos (x, y, z seguidos). Guarda a altura em cada ponto (pisar), o contorno em cada altura (bater) e os lados (câmera e tiros)
const PASSO = .1, contorno = l => { // o elástico em volta dos pontos, no sentido anti-horário
  l = l.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const f = l => { const r = []; for (const p of l) { while (r.length > 1 && (r.at(-1)[0] - r.at(-2)[0]) * (p[1] - r.at(-2)[1]) - (r.at(-1)[1] - r.at(-2)[1]) * (p[0] - r.at(-2)[0]) <= 1e-9) r.pop(); r.push(p); } r.pop(); return r; }; return [...f(l), ...f([...l].reverse())]; };
export const rocha = t => {
  const V = []; for (let i = 0; i < t.length; i += 3) V.push([t[i], t[i + 1], t[i + 2]]); const alto = max(...V.map(v => v[1])), niveis = [], lados = [];
  for (let y = 0; y < alto; y += PASSO) { const l = []; for (let i = 0; i < V.length; i += 3) for (let k = 0; k < 3; k++) { const a = V[i + k], b = V[i + (k + 1) % 3]; if (a[1] >= y) l.push([a[0], a[2]]); if ((a[1] - y) * (b[1] - y) < 0) { const u = (y - a[1]) / (b[1] - a[1]); l.push([a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u]); } } niveis.push(contorno(l)); }
  const x0 = min(...niveis[0].map(p => p[0])), x1 = max(...niveis[0].map(p => p[0])), z0 = min(...niveis[0].map(p => p[1])), z1 = max(...niveis[0].map(p => p[1])), nx = Math.ceil((x1 - x0) / PASSO) + 1, nz = Math.ceil((z1 - z0) / PASSO) + 1, H = new Float32Array(nx * nz);
  for (let i = 0; i < V.length; i += 3) { const [a, b, c] = [V[i], V[i + 1], V[i + 2]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; let n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; const l = hypot(...n) || 1; n = n.map(v => v / l); if (max(a[1], b[1], c[1]) > 0) lados.push([...n, max(...V.map(v => v[0] * n[0] + v[1] * n[1] + v[2] * n[2]))]);
    const D = ux * wz - wx * uz; if (abs(D) < 1e-9) continue; for (let p = max(0, floor((min(a[0], b[0], c[0]) - x0) / PASSO)); p < nx && x0 + p * PASSO <= max(a[0], b[0], c[0]); p++) for (let q = max(0, floor((min(a[2], b[2], c[2]) - z0) / PASSO)); q < nz && z0 + q * PASSO <= max(a[2], b[2], c[2]); q++) { const px = x0 + p * PASSO - a[0], pz = z0 + q * PASSO - a[2], u = (px * wz - wx * pz) / D, v = (ux * pz - px * uz) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue; const k = p * nz + q; H[k] = max(H[k], a[1] + u * uy + v * wy); } }
  return { x0, x1, z0, z1, y0: 0, y1: alto, pedra: { niveis, lados, H, nx, nz } };
};
const alturaP = (s, x, z) => { const { H, nx, nz } = s.pedra, a = (x - s.x0) / PASSO, b = (z - s.z0) / PASSO; if (a < 0 || b < 0 || a > nx - 1 || b > nz - 1) return 0; const i = min(nx - 2, floor(a)), j = min(nz - 2, floor(b)), u = a - i, v = b - j, k = i * nz + j; return (H[k] * (1 - v) + H[k + 1] * v) * (1 - u) + (H[k + nz] * (1 - v) + H[k + nz + 1] * v) * u; };
const EP = { d: 0, x: 0, z: 0 }, encosta = (s, x, z, y) => { // distância (negativa dentro) e direção para fora do contorno da pedra na altura y
  const P = s.pedra.niveis[max(0, floor(y / PASSO))]; if (!P || P.length < 3) return null; let m = -1e9, dentro = true; EP.d = 1e9;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], l = hypot(ex, ez) || 1, nx = ez / l, nz = -ex / l, f = (x - a[0]) * nx + (z - a[1]) * nz;
    if (f > 0) { if (dentro) { dentro = false; EP.d = 1e9; } const u = lim(((x - a[0]) * ex + (z - a[1]) * ez) / (l * l), 0, 1), dx = x - a[0] - ex * u, dz = z - a[1] - ez * u, d = hypot(dx, dz); if (d < EP.d) { EP.d = d; EP.x = d > 1e-6 ? dx / d : nx; EP.z = d > 1e-6 ? dz / d : nz; } } else if (dentro && f > m) { m = f; EP.d = f; EP.x = nx; EP.z = nz; } }
  return EP; };

// parede girada (a de gelo): uma peça só, lisa de ponta a ponta. giro = { x, z, c, s, hx, hz }: meio, para onde vira e metade do comprimento e da grossura
export const girada = (x, z, vira, hx, hz, y0, y1, mais) => { const c = Math.cos(vira), s = Math.sin(vira), a = abs(c) * hx + abs(s) * hz, b = abs(s) * hx + abs(c) * hz; return { x0: x - a, x1: x + a, z0: z - b, z1: z + b, y0, y1, giro: { x, z, c, s, hx, hz }, ...mais }; };
const longeG = (g, x, z) => { const dx = x - g.x, dz = z - g.z, a = dx * g.c - dz * g.s, f = dx * g.s + dz * g.c; return hypot(max(0, abs(a) - g.hx), max(0, abs(f) - g.hz)); };
const CX = { x0: 0, x1: 0, z0: 0, z1: 0 }, OL = { x: 0, y: 0, z: 0 };
export class Mundo {
  constructor(solidos = PISTA) {
    this.S = solidos; this.gx = this.gz = 0; this.vazio = []; this.Q = new Map(); this.pego = null; // quadrados de 4 m: só confere o que está perto
    for (const s of solidos) this._quadros(s, l => l.push(s));
  }
  _quadros(s, f) { for (let i = floor((s.x0 - .8) / 4); i <= floor((s.x1 + .8) / 4); i++) for (let j = floor((s.z0 - .8) / 4); j <= floor((s.z1 + .8) / 4); j++) { const k = i * 1000 + j; if (!this.Q.has(k)) this.Q.set(k, []); f(this.Q.get(k)); } }
  // altura do morro neste ponto (0 = não é morro)
  morro(x, z) { for (const s of this.perto(x, z)) if (s.morro) { const h = alturaP(s, x, z); if (h > .05) return h; } return 0; }
  // coisas que aparecem e somem no meio do jogo (parede de gelo)
  poe(s) { if (s.gelo) this.gelos = (this.gelos || 0) + 1; this.S.push(s); this._quadros(s, l => l.push(s)); }
  tira(s) { if (s.gelo) this.gelos--; const t = l => { const i = l.indexOf(s); if (i >= 0) l.splice(i, 1); }; t(this.S); this._quadros(s, t); }
  perto(x, z) { return this.Q.get(floor(x / 4) * 1000 + floor(z / 4)) || this.vazio; }
  // altura do topo neste ponto; pe = degrau de verdade, senão a linha média da escada (o corpo sobe liso, o pé pisa no degrau)
  topo(s, x, z, pe) {
    if (s.pedra) return alturaP(s, x, z); if (s.de === undefined) return s.y1; const t = lim(s.eixo === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0), 0, 1), h = s.ate - s.de; if (!s.degraus) return s.de + h * t;
    const n = s.degraus, H = abs(h), u = h > 0 ? t : 1 - t; const b = min(s.de, s.ate); return b + (pe ? min(n, floor(u * n + 1e-6) + 1) * H / n : min(H, u * H + H / n / 2));
  }
  // escada e rampa vazadas (vao = grossura): altura da parte de baixo neste ponto
  fundo(s, x, z) { return s.vao === undefined ? s.y0 : max(s.y0, s.de + (s.ate - s.de) * lim(s.eixo === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0), 0, 1) - s.vao); }
  // onde um corpo que vai até a altura y1 encosta nela: só da ponta baixa até onde a parte de baixo passa por cima da cabeça. Devolve em CX os limites
  _baixa(s, y1) { CX.x0 = s.x0; CX.x1 = s.x1; CX.z0 = s.z0; CX.z1 = s.z1; if (s.vao === undefined) return CX; const X = s.eixo === 'x', a = X ? s.x0 : s.z0, b = X ? s.x1 : s.z1, h = s.ate - s.de, t = lim((y1 + s.vao - s.de) / h, 0, 1), m = a + (b - a) * t; if (h > 0) { if (X) CX.x1 = m; else CX.z1 = m; } else if (X) CX.x0 = m; else CX.z0 = m; return CX; }
  // chão mais alto embaixo de um círculo, sem passar de "ate"; deixa a inclinação em gx/gz
  chao(x, z, ate, raio = 0, pe = false, ateRampa = ate) {
    let g = 0; this.gx = this.gz = 0; this.escada = false;
    for (const s of this.perto(x, z)) {
      if (s.pedra) { if (x < s.x0 - raio || x > s.x1 + raio || z < s.z0 - raio || z > s.z1 + raio) continue; let h = alturaP(s, x, z); if (h < .02 && raio) h = max(alturaP(s, x - raio, z), alturaP(s, x + raio, z), alturaP(s, x, z - raio), alturaP(s, x, z + raio)); if (h <= g || h > ate && !s.morro) continue; g = h; this.escada = false; this.gx = lim((alturaP(s, x + .12, z) - alturaP(s, x - .12, z)) / .24, -.8, .8); this.gz = lim((alturaP(s, x, z + .12) - alturaP(s, x, z - .12)) / .24, -.8, .8); continue; }
      const px = lim(x, s.x0, s.x1), pz = lim(z, s.z0, s.z1); if (abs(px - x) > raio || abs(pz - z) > raio || hypot(px - x, pz - z) > raio || s.giro && longeG(s.giro, x, z) > raio) continue;
      const h = this.topo(s, px, pz, pe); if (h <= g || h > (s.de === undefined ? ate : ateRampa)) continue;
      g = h; this.gx = this.gz = 0; this.escada = !!s.degraus; if (s.de !== undefined && z >= s.z0 && z <= s.z1 && x >= s.x0 && x <= s.x1 && !(pe && s.degraus)) { if (s.eixo === 'x') this.gx = (s.ate - s.de) / (s.x1 - s.x0); else this.gz = (s.ate - s.de) / (s.z1 - s.z0); }
    }
    return g;
  }
  // em cima de que ele está neste ponto (o sólido mais alto que não passa do pé), ou nada se for o chão do mapa
  embaixo(x, z, y) { let r = null, g = .012; for (const s of this.perto(x, z)) { if (x < s.x0 - .1 || x > s.x1 + .1 || z < s.z0 - .1 || z > s.z1 + .1 || s.giro) continue; const h = this.topo(s, x, z); if (h > g && h < y + .2 && h > y - .5) { g = h; r = s; } } return r; }
  // meio do degrau que está neste ponto (ou nada, se não for escada)
  degrau(x, z, y) { for (const s of this.perto(x, z)) if (s.degraus && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && abs(this.topo(s, x, z) - y) < .9) { const X = s.eixo === 'x', a = X ? s.x0 : s.z0, c = ((X ? s.x1 : s.z1) - a) / s.degraus; return { x: X, m: a + (floor(((X ? x : z) - a) / c) + .5) * c }; } return null; }
  encosta(s, x, z, y) { return encosta(s, x, z, y); }
  teto(x, z, y, raio = .22) { let t = 999; for (const s of this.perto(x, z)) { if (s.vao === undefined) { if (s.y0 > y && s.y0 < t && hypot(lim(x, s.x0, s.x1) - x, lim(z, s.z0, s.z1) - z) < raio && !s.giro) t = s.y0; continue; } const px = lim(x, s.x0, s.x1), pz = lim(z, s.z0, s.z1); if (hypot(px - x, pz - z) >= raio) continue; const f = this.fundo(s, px, pz); if (f > y && f < t) t = f; } return t; }
  // empurra o círculo para fora do que está entre o joelho e a cabeça; soma a direção da batida em o.nx/nz
  bater(p, y0, y1, r, o, rampa = 0) {
    o.nx = o.nz = 0;
    for (let v = 0; v < 3; v++) { let mexeu = false;
      for (const s of this.perto(p.x, p.z)) {
        if (s.morro) continue; // morro não segura ninguém: o chão é que sobe
        if (s.giro) { if (y0 >= s.y1 || s.y0 >= y1) continue; const g = s.giro, dx = p.x - g.x, dz = p.z - g.z, a = dx * g.c - dz * g.s, f = dx * g.s + dz * g.c; let na = a - lim(a, -g.hx, g.hx), nf = f - lim(f, -g.hz, g.hz), d = hypot(na, nf), k; if (d >= r - 1e-4) continue; if (d > 1e-6) { na /= d; nf /= d; k = r - d; } else { na = 0; nf = f < 0 ? -1 : 1; k = g.hz - abs(f) + r; }
          const X = g.c * na + g.s * nf, Z = g.c * nf - g.s * na; p.x += X * k; p.z += Z * k; o.nx += X; o.nz += Z; mexeu = true; continue; }
        if (s.pedra) { if (y0 >= s.y1 || p.x < s.x0 - r || p.x > s.x1 + r || p.z < s.z0 - r || p.z > s.z1 + r) continue; const e = encosta(s, p.x, p.z, y0); if (!e || e.d >= r - 1e-4) continue; p.x += e.x * (r - e.d); p.z += e.z * (r - e.d); o.nx += e.x; o.nz += e.z; mexeu = true; continue; }
        if (s.y0 >= y1) continue; const v = s.vao === undefined, k = v ? s : this._baixa(s, y1), px = lim(p.x, k.x0, k.x1), pz = lim(p.z, k.z0, k.z1); let dx = p.x - px, dz = p.z - pz; const d = hypot(dx, dz); if (d >= r || this.topo(s, px, pz) <= y0 + (s.de === undefined ? 0 : rampa)) continue;
        let f; if (d > 1e-6) { dx /= d; dz /= d; f = r - d; } else { const a = p.x - k.x0, b = k.x1 - p.x, c = p.z - k.z0, e = k.z1 - p.z, m = min(a, b, c, e); dx = m === a ? -1 : m === b ? 1 : 0; dz = dx ? 0 : m === c ? -1 : 1; f = m + r; }
        p.x += dx * f; p.z += dz * f; o.nx += dx; o.nz += dz; mexeu = true;
      } if (!mexeu) break; }
    const l = hypot(o.nx, o.nz); if (l > 1e-6) { o.nx /= l; o.nz /= l; } return l > 1e-6;
  }
  // cabe um corpo aqui (sem empurrar nada)?
  livre(x, z, y0, y1, r) { for (const s of this.perto(x, z)) if (s.morro ? false : s.pedra ? s.y1 > y0 && (encosta(s, x, z, y0)?.d ?? 9) < r : s.y0 < y1 && s.y1 > y0 && this._toca(s, x, z, y1, r)) return false; return true; }
  _toca(s, x, z, y1, r) { if (s.giro) return longeG(s.giro, x, z) < r; const k = this._baixa(s, y1); return hypot(x - lim(x, k.x0, k.x1), z - lim(z, k.z0, k.z1)) < r; }
  // janela ou mureta fina na direção (dx, dz). y0 = altura do pé, piso = altura do chão. Devolve por onde passar, ou nada
  janela(x, z, dx, dz, y0, piso, alcance, noAr = false) {
    let m = null; const L = new Set([...this.perto(x, z), ...this.perto(x + dx * alcance, z + dz * alcance)]);
    for (const s of L) {
      if (s.pedra || s.giro || s.de !== undefined || s.y1 < piso + .38 || s.y1 > piso + 1.66 || s.y1 < y0 + (noAr ? -.40 : .12) || s.y0 > piso + .5) continue;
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
  // o que a câmera vê a partir de "o", contando o gelo só da pessoa (p) para a frente: o que ficou entre a câmera e ela não atrapalha
  visada(o, d, longe, p, gordo = .01) {
    const m = this.raio(o, d, longe, gordo, true), k = this.pego, t = max(0, (p.x - o.x) * d.x + (p.y + 1.2 - o.y) * d.y + (p.z - o.z) * d.z); if (!this.gelos || t >= m) return m;
    OL.x = o.x + d.x * t; OL.y = o.y + d.y * t; OL.z = o.z + d.z * t; const q = this.raio(OL, d, m - t, gordo) + t; if (this.pego?.gelo && q < m) return q; this.pego = k; return m;
  }
  raio(o, d, longe, gordo = .14, semGelo = false) { // semGelo: a câmera e a arma passam pelo gelo como se ele fosse só desenho
    let m = longe; this.pego = null; // pego: em que peça o raio parou
    // anda pelos quadrados de 4 m no caminho do raio, do mais perto ao mais longe, e para assim que o que achou está antes do próximo quadrado
    const dx = d.x, dz = d.z, px = o.x, pz = o.z, sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ex = abs(dx) > 1e-9 ? 4 / abs(dx) : 1e9, ez = abs(dz) > 1e-9 ? 4 / abs(dz) : 1e9; let i = floor(px / 4), j = floor(pz / 4), tx = ex < 1e9 ? ((dx > 0 ? (i + 1) * 4 - px : px - i * 4) / abs(dx)) : 1e9, tz = ez < 1e9 ? ((dz > 0 ? (j + 1) * 4 - pz : pz - j * 4) / abs(dz)) : 1e9, t = 0; const vez = this.vez = (this.vez || 0) + 1;
    while (t <= m) {
      const l = this.Q.get(i * 1000 + j); if (l) for (let n = 0; n < l.length; n++) { const s = l[n]; if (s.vez === vez || semGelo && s.gelo) continue; s.vez = vez; m = this._raioEm(s, o, d, m, gordo); }
      if (tx < tz) { t = tx; tx += ex; i += sx; } else { t = tz; tz += ez; j += sz; }
    }
    return m;
  }
  _raioEm(s, o, d, m, gordo) { // um sólido só: os 6 lados da caixa e, na pedra e na rampa, os lados a mais
    const ox = o.x, oy = o.y, oz = o.z, dx = d.x, dy = d.y, dz = d.z; for (let volta = 0; volta < 2; volta++) { const e = volta ? .02 : gordo; let a = -1e9, b = 1e9; // se já começa encostado, testa de novo sem a folga
      if (abs(dx) < 1e-9) { if (ox > s.x1 + e || ox < s.x0 - e) return m; } else { const u = (s.x0 - e - ox) / dx, v = (s.x1 + e - ox) / dx; a = max(a, min(u, v)); b = min(b, max(u, v)); }
      if (abs(dy) < 1e-9) { if (oy > s.y1 + e || oy < s.y0 - e) return m; } else { const u = (s.y0 - e - oy) / dy, v = (s.y1 + e - oy) / dy; a = max(a, min(u, v)); b = min(b, max(u, v)); }
      if (abs(dz) < 1e-9) { if (oz > s.z1 + e || oz < s.z0 - e) return m; } else { const u = (s.z0 - e - oz) / dz, v = (s.z1 + e - oz) / dz; a = max(a, min(u, v)); b = min(b, max(u, v)); }
      if (a > b || b < 0 || a >= m) return m;
      const L = s.planos || (s.planos = planosDe(s)); for (let i = 0; i < L.length; i++) { const q = L[i], dist = q[3] + e - (q[0] * ox + q[1] * oy + q[2] * oz), v = q[0] * dx + q[1] * dy + q[2] * dz; if (abs(v) < 1e-9) { if (dist < 0) return m; } else if (v < 0) a = max(a, dist / v); else b = min(b, dist / v); }
      if (a > b || b < 0) return m; if (a < 0) continue; if (a < m) { this.pego = s; return a; } return m; }
    return m;
  }
}
const planosDe = s => { const l = []; if (s.pedra) l.push(...s.pedra.lados); if (s.giro) { const { x, z, c, s: n, hx, hz } = s.giro, a = c * x - n * z, f = n * x + c * z; l.push([c, 0, -n, a + hx], [-c, 0, n, hx - a], [n, 0, c, f + hz], [-n, 0, -c, hz - f]); } if (s.de !== undefined) { const X = s.eixo === 'x', a0 = X ? s.x0 : s.z0, k = (s.ate - s.de) / ((X ? s.x1 : s.z1) - a0), n = sqrt(1 + k * k), folga = s.degraus ? abs(s.ate - s.de) / s.degraus * .5 : 0; l.push([X ? -k / n : 0, 1 / n, X ? 0 : -k / n, (s.de + folga - k * a0) / n]); if (s.vao !== undefined) l.push([X ? k / n : 0, -1 / n, X ? 0 : k / n, (k * a0 + s.vao - s.de) / n]); } return l; };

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
