// O contorno da ilha do Battle Royale: onde é terra, onde é mar e por onde passam as pontes. Tudo em metros, a partir do meio da ilha.
const { min, max, abs, hypot, floor, sqrt } = Math, lim = (v, a, b) => min(b, max(a, v));
export const MEIO = { x: 600, z: 0, L: 350 }; const { L } = MEIO, LONGE = 56, C = 2, N = L * 2 / C + 1;
// pontos do contorno, na ordem; a linha entre eles sai em curva. A terra grande primeiro, depois as que ficam do outro lado das pontes
const CONTORNOS = [
  [[-205, -250], [-150, -288], [-75, -296], [-28, -262], [18, -212], [62, -248], [112, -290], [178, -304], [262, -270], [292, -205], [246, -140], [258, -74], [318, -34], [304, 40], [236, 74], [226, 146], [272, 188], [244, 262], [164, 294], [92, 266], [56, 214], [12, 176], [-32, 214], [-60, 284], [-142, 314], [-232, 278], [-262, 204], [-216, 138], [-236, 84], [-304, 48], [-322, -36], [-278, -112], [-296, -186]],
  [[266, 104], [300, 86], [338, 104], [342, 142], [314, 168], [272, 158]],
  [[-28, 270], [16, 252], [52, 276], [48, 318], [6, 336], [-32, 312]],
  [[-338, -298], [-298, -336], [-244, -330], [-236, -276], [-262, -244], [-312, -240], [-340, -262]]];
export const COSTAS = CONTORNOS.map(l => { const n = l.length, o = [], q = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); for (let i = 0; i < n; i++) { const [a, b, c, d] = [0, 1, 2, 3].map(k => l[(i + k) % n]); for (let k = 0; k < 6; k++) o.push([q(a[0], b[0], c[0], d[0], k / 6), q(a[1], b[1], c[1], d[1], k / 6)]); } return o; });
// pontes: retas, de terra a terra
export const PONTES = [{ x0: 220, x1: 280, z0: 122, z1: 129, x: true }, { x0: 8, x1: 15, z0: 166, z1: 264, x: false }, { x0: -290, x1: -283, z0: -254, z1: -176, x: false }];
// distância até a beira num quadriculado de 2 m: positiva em terra, negativa no mar
export const G = new Float32Array(N * N).fill(LONGE); { for (const l of COSTAS) for (let i = 0; i < l.length; i++) { const [ax, az] = l[i], [bx, bz] = l[(i + 1) % l.length], dx = bx - ax, dz = bz - az, q = dx * dx + dz * dz, a = v => lim(floor((v + L) / C), 0, N - 1); for (let u = a(min(ax, bx) - LONGE); u <= a(max(ax, bx) + LONGE); u++) for (let v = a(min(az, bz) - LONGE); v <= a(max(az, bz) + LONGE); v++) { const x = u * C - L - ax, z = v * C - L - az, t = lim((x * dx + z * dz) / q, 0, 1), d = hypot(x - dx * t, z - dz * t); if (d < G[u * N + v]) G[u * N + v] = d; } }
  for (let v = 0; v < N; v++) { const z = v * C - L + .001, X = []; for (const l of COSTAS) for (let i = 0; i < l.length; i++) { const [ax, az] = l[i], [bx, bz] = l[(i + 1) % l.length]; if (az > z !== bz > z) X.push(ax + (z - az) / (bz - az) * (bx - ax)); } X.sort((a, b) => a - b); let k = 0; for (let u = 0; u < N; u++) { const x = u * C - L; while (k < X.length && X[k] < x) k++; if (k % 2 === 0) G[u * N + v] *= -1; } } }
export const LADO_G = N, LONGE_G = LONGE;
export const terra = (x, z) => { const a = lim((x + L) / C, 0, N - 1.001), b = lim((z + L) / C, 0, N - 1.001), i = floor(a), j = floor(b), u = a - i, v = b - j, k = i * N + j; return (G[k] * (1 - v) + G[k + 1] * v) * (1 - u) + (G[k + N] * (1 - v) + G[k + N + 1] * v) * u; };
export const naPonte = (x, z) => { let m = -1e9; for (const p of PONTES) m = max(m, min(x - p.x0, p.x1 - x, z - p.z0, p.z1 - z)); return m; };
export const pisa = (x, z) => max(terra(x, z) - .6, naPonte(x, z) - .55); // maior que zero: dá para pisar
// segura na terra quem chega na beira; no céu, o vento leva para a praia mais perto
export const segura = (p, dt = 0, ceu = false) => { if (p.x < 200) return; for (let n = 0; n < 5; n++) { const x = p.x - MEIO.x, z = p.z - MEIO.z, d = pisa(x, z); if (ceu && p.y > 1.2 ? p.y > 80 || d > 3 : d >= 0) return;
  const e = 2, gx = terra(x + e, z) - terra(x - e, z), gz = terra(x, z + e) - terra(x, z - e), g = hypot(gx, gz); let vx, vz, falta; if (terra(x, z) < -LONGE + 2 || g < .05) { const l = hypot(x, z) || 1; vx = -x / l; vz = -z / l; falta = 40; } else { vx = gx / g; vz = gz / g; falta = .62 - terra(x, z); }
  if (ceu && p.y > 1.2) { const k = 15 * dt; p.x += vx * k; p.z += vz * k; return; }
  for (const q of PONTES) { const a = lim(x, q.x0 + .56, q.x1 - .56), b = lim(z, q.z0 + .56, q.z1 - .56), l = hypot(a - x, b - z); if (l < falta) { falta = l; vx = (a - x) / (l || 1); vz = (b - z) / (l || 1); } }
  p.x += vx * falta; p.z += vz * falta; }
  if (pisa(p.x - MEIO.x, p.z - MEIO.z) < 0) { const x = lim(p.x - MEIO.x, -L, L), z = lim(p.z - MEIO.z, -L, L); for (let r = 1; r < 900; r += r < 12 ? 1 : 4) for (let k = 0, n = min(64, 8 + r); k < n; k++) { const a = k / n * 6.2832, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r; if (pisa(u, v) > .4) { p.x = u + MEIO.x; p.z = v + MEIO.z; return; } } } }; // longe demais para a conta de cima: procura em volta
