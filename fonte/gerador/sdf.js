// Biblioteca de "escultura": cada forma é uma função (x,y,z) => distância até a superfície, em metros.
// Negativo = dentro. Unir, subtrair e misturar formas é só fazer conta com essas distâncias.
const { sqrt, abs, sin, cos, PI, hypot, floor, ceil } = Math;
const mn = Math.min, mx = Math.max;

export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const suave = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;

// ---------- vetores ----------
export const soma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const esc = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const tam = a => hypot(a[0], a[1], a[2]);
export const unit = a => esc(a, 1 / (tam(a) || 1));
export const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// base local: eixos X, Y, Z (colunas) usados para girar formas
export const base = (X, Y, Z) => ({ X, Y, Z });
export const giro = (rx = 0, ry = 0, rz = 0) => { // graus; ordem X, depois Y, depois Z
  const r = PI / 180, a = rx * r, b = ry * r, c = rz * r;
  const g = v => {
    let [x, y, z] = v;
    [y, z] = [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
    [x, z] = [x * cos(b) + z * sin(b), -x * sin(b) + z * cos(b)];
    [x, y] = [x * cos(c) - y * sin(c), x * sin(c) + y * cos(c)];
    return [x, y, z];
  };
  return base(g([1, 0, 0]), g([0, 1, 0]), g([0, 0, 1]));
};
// base com o eixo Y apontando para "dir" e o Z o mais perto possível de "frente"
export const baseDir = (dir, frente = [0, 0, 1]) => {
  const Y = unit(dir), X = unit(cruz(Y, frente)), Z = cruz(X, Y);
  return base(X, Y, Z);
};

// ---------- formas ----------
export const esf = (c, r) => (x, y, z) => { const a = x - c[0], b = y - c[1], d = z - c[2]; return sqrt(a * a + b * b + d * d) - r; };

export const elip = (c, r, B) => {
  const [cx, cy, cz] = c, [rx, ry, rz] = r;
  const f = (a, b, d) => {
    const ux = a / rx, uy = b / ry, uz = d / rz, vx = ux / rx, vy = uy / ry, vz = uz / rz;
    const k0 = sqrt(ux * ux + uy * uy + uz * uz), k1 = sqrt(vx * vx + vy * vy + vz * vz);
    return k1 < 1e-9 ? -mn(rx, ry, rz) : k0 * (k0 - 1) / k1;
  };
  if (!B) return (x, y, z) => f(x - cx, y - cy, z - cz);
  const { X, Y, Z } = B;
  return (x, y, z) => {
    const a = x - cx, b = y - cy, d = z - cz;
    return f(a * X[0] + b * X[1] + d * X[2], a * Y[0] + b * Y[1] + d * Y[2], a * Z[0] + b * Z[1] + d * Z[2]);
  };
};

// cone de pontas redondas entre a e b
export const cone = (a, b, r1, r2 = r1) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, sg = Math.sign(rr) * rr * rr;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const Y = px * bx + py * by + pz * bz, Z = Y - l2;
    const ux = px * l2 - bx * Y, uy = py * l2 - by * Y, uz = pz * l2 - bz * Y;
    const x2 = ux * ux + uy * uy + uz * uz, y2 = Y * Y * l2, z2 = Z * Z * l2, k = sg * x2;
    if (Math.sign(Z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(Y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
    return (sqrt(x2 * a2 * il2) + Y * rr) * il2 - r1;
  };
};

export const caixa = (c, h, r = 0, B) => {
  const [cx, cy, cz] = c, hx = h[0] - r, hy = h[1] - r, hz = h[2] - r;
  const f = (a, b, d) => {
    const qx = abs(a) - hx, qy = abs(b) - hy, qz = abs(d) - hz;
    const ox = mx(qx, 0), oy = mx(qy, 0), oz = mx(qz, 0);
    return sqrt(ox * ox + oy * oy + oz * oz) + mn(mx(qx, qy, qz), 0) - r;
  };
  if (!B) return (x, y, z) => f(x - cx, y - cy, z - cz);
  const { X, Y, Z } = B;
  return (x, y, z) => {
    const a = x - cx, b = y - cy, d = z - cz;
    return f(a * X[0] + b * X[1] + d * X[2], a * Y[0] + b * Y[1] + d * Y[2], a * Z[0] + b * Z[1] + d * Z[2]);
  };
};

// cilindro de eixo Y local, meia-altura h, raio r, borda arredondada q
export const cil = (c, h, r, q = 0, B) => {
  const [cx, cy, cz] = c;
  const f = (a, b, d) => {
    const dx = sqrt(a * a + d * d) - r + q, dy = abs(b) - h + q;
    const ox = mx(dx, 0), oy = mx(dy, 0);
    return mn(mx(dx, dy), 0) + sqrt(ox * ox + oy * oy) - q;
  };
  if (!B) return (x, y, z) => f(x - cx, y - cy, z - cz);
  const { X, Y, Z } = B;
  return (x, y, z) => {
    const a = x - cx, b = y - cy, d = z - cz;
    return f(a * X[0] + b * X[1] + d * X[2], a * Y[0] + b * Y[1] + d * Y[2], a * Z[0] + b * Z[1] + d * Z[2]);
  };
};

// anel no plano XZ local
export const toro = (c, R, r, B, ex = 1, ez = 1) => {
  const [cx, cy, cz] = c;
  const f = (a, b, d) => { const q = sqrt(a * a / (ex * ex) + d * d / (ez * ez)) - R; return sqrt(q * q + b * b) - r; };
  if (!B) return (x, y, z) => f(x - cx, y - cy, z - cz);
  const { X, Y, Z } = B;
  return (x, y, z) => {
    const a = x - cx, b = y - cy, d = z - cz;
    return f(a * X[0] + b * X[1] + d * X[2], a * Y[0] + b * Y[1] + d * Y[2], a * Z[0] + b * Z[1] + d * Z[2]);
  };
};

// metade do espaço: dentro é o lado contrário da normal
export const plano = (p, n) => { const u = unit(n), k = dot(p, u); return (x, y, z) => x * u[0] + y * u[1] + z * u[2] - k; };

// curva suave passando pelos pontos
export const curva = (pts, n = 24) => {
  const out = [], P = i => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i <= n; i++) {
    const u = i / n * (pts.length - 1), k = mn(floor(u), pts.length - 2), t = u - k;
    const [a, b, c, d] = [P(k - 1), P(k), P(k + 1), P(k + 2)];
    out.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  return out;
};
// tubo que segue os pontos; r pode ser número ou lista de raios
export const tubo = (pts, r, k = 0) => {
  const R = i => typeof r === 'number' ? r : r[0] + (r[1] - r[0]) * i / (pts.length - 1);
  const s = []; for (let i = 0; i < pts.length - 1; i++) s.push(cone(pts[i], pts[i + 1], R(i), R(i + 1)));
  return une(k, ...s);
};

// ---------- operações ----------
export const smin = (a, b, k) => { if (k <= 0) return a < b ? a : b; const h = mx(k - abs(a - b), 0) / k; return (a < b ? a : b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const une = (k, ...f) => { const n = f.length; return (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < n; i++) d = smin(d, f[i](x, y, z), k); return d; }; };
export const tira = (k, a, ...bs) => (x, y, z) => { let d = a(x, y, z); for (const b of bs) d = smax(d, -b(x, y, z), k); return d; };
export const corta = (k, a, ...bs) => (x, y, z) => { let d = a(x, y, z); for (const b of bs) d = smax(d, b(x, y, z), k); return d; };
export const incha = (f, r) => (x, y, z) => f(x, y, z) - r;
export const espelho = f => (x, y, z) => f(-x, y, z);
export const par = (f, k = 0) => (x, y, z) => smin(f(x, y, z), f(-x, y, z), k);
export const relevo = (f, g) => (x, y, z) => f(x, y, z) - g(x, y, z);
// estica o espaço ao longo de um eixo u: fator < 1 achata, > 1 engorda
export const estica = (f, c, u, s) => {
  u = unit(u); const k = 1 / s - 1, m = mn(1, s);
  return (x, y, z) => { const d = ((x - c[0]) * u[0] + (y - c[1]) * u[1] + (z - c[2]) * u[2]) * k; return f(x + d * u[0], y + d * u[1], z + d * u[2]) * m; };
};
// casca colada na superfície f: começa em "ini" e tem espessura "esp", limitada pela região
export const casca = (f, ini, esp, regiao, q = .006) => (x, y, z) => {
  const r = regiao(x, y, z); if (r > .08) return r;
  const d = f(x, y, z); return smax(abs(d - ini - esp / 2) - esp / 2, r, q);
};

export const grad = (f, x, y, z, e = 1e-3) => {
  const k = f(x + e, y - e, z - e), l = f(x - e, y - e, z + e), m = f(x - e, y + e, z - e), n = f(x + e, y + e, z + e);
  return [(k - l - m + n) / (4 * e), (-k - l + m + n) / (4 * e), (-k + l - m + n) / (4 * e)];
};

// ruído suave barato para dobras irregulares
export const onda = (x, y, z, f, s = 0) => sin(x * f * 1.3 + s) * sin(y * f + s * 1.7) * sin(z * f * 1.1 + s * 2.3);

// ---------- superfície em triângulos ("surface nets") ----------
export function malha(f, h, lim) {
  const [lo, hi] = lim, N = 8, H = h * N, folga = 1.35;
  const nb = [0, 1, 2].map(i => ceil((hi[i] - lo[i]) / H) + 1);
  const NX = nb[0] * N + 2, NY = nb[1] * N + 2, chave = (i, j, k) => i + NX * (j + NY * k);
  const verts = new Map(), pos = [], quads = [], S = N + 1, g = new Float32Array(S * S * S);
  const raio = H * sqrt(3) / 2 * folga + h;
  const at = (i, j, k) => g[i + S * (j + S * k)];
  const quad = (a, b, c, d, inv) => quads.push(inv ? [d, c, b, a] : [a, b, c, d]);
  for (let bk = 0; bk < nb[2]; bk++) for (let bj = 0; bj < nb[1]; bj++) for (let bi = 0; bi < nb[0]; bi++) {
    const ox = lo[0] + bi * H, oy = lo[1] + bj * H, oz = lo[2] + bk * H;
    if (abs(f(ox + H / 2, oy + H / 2, oz + H / 2)) > raio) continue;
    let p = 0; for (let k = 0; k < S; k++) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) g[p++] = f(ox + i * h, oy + j * h, oz + k * h);
    for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const c = [at(i, j, k), at(i + 1, j, k), at(i, j + 1, k), at(i + 1, j + 1, k), at(i, j, k + 1), at(i + 1, j, k + 1), at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1)];
      let neg = 0; for (const v of c) if (v < 0) neg++;
      if (!neg || neg === 8) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b, ax] of ARESTAS) if (c[a] < 0 !== c[b] < 0) {
        const t = c[a] / (c[a] - c[b]);
        sx += (a & 1) + (ax === 0 ? t : 0); sy += (a >> 1 & 1) + (ax === 1 ? t : 0); sz += (a >> 2 & 1) + (ax === 2 ? t : 0); n++;
      }
      const I = bi * N + i + 1, J = bj * N + j + 1, K = bk * N + k + 1;
      verts.set(chave(I, J, K), pos.length / 3);
      pos.push(ox + (i + sx / n) * h, oy + (j + sy / n) * h, oz + (k + sz / n) * h);
      const s0 = c[0] < 0;
      if (s0 !== c[1] < 0) quad(chave(I, J, K), chave(I, J - 1, K), chave(I, J - 1, K - 1), chave(I, J, K - 1), s0);
      if (s0 !== c[2] < 0) quad(chave(I, J, K), chave(I, J, K - 1), chave(I - 1, J, K - 1), chave(I - 1, J, K), s0);
      if (s0 !== c[4] < 0) quad(chave(I, J, K), chave(I - 1, J, K), chave(I - 1, J - 1, K), chave(I, J - 1, K), s0);
    }
  }
  // encosta cada vértice exatamente na superfície
  const n = pos.length / 3, nor = new Float32Array(pos.length);
  for (let v = 0; v < n; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    for (let it = 0; it < 4; it++) {
      const d = f(x, y, z), G = grad(f, x, y, z, h * .3), g2 = mx(dot(G, G), .15), s = clamp(d / g2, -h * .5, h * .5);
      x -= G[0] * s; y -= G[1] * s; z -= G[2] * s;
    }
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
    const G = unit(grad(f, x, y, z, h * .45)); nor[v * 3] = G[0]; nor[v * 3 + 1] = G[1]; nor[v * 3 + 2] = G[2];
  }
  const idx = [], P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]; let furos = 0;
  for (const q of quads) {
    const [a, b, c, d] = q.map(k => verts.get(k));
    if (a === undefined || b === undefined || c === undefined || d === undefined) { furos++; continue; }
    if (tam(sub(P(a), P(c))) < tam(sub(P(b), P(d)))) idx.push(a, c, b, a, d, c); else idx.push(a, d, b, b, d, c);
  }
  return { pos: new Float32Array(pos), nor, idx: new Uint32Array(idx), furos };
}
const ARESTAS = [[0, 1, 0], [2, 3, 0], [4, 5, 0], [6, 7, 0], [0, 2, 1], [1, 3, 1], [4, 6, 1], [5, 7, 1], [0, 4, 2], [1, 5, 2], [2, 6, 2], [3, 7, 2]];
