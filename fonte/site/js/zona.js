// A zona segura que vai fechando: a mesma conta serve para o Battle Royale e para os rounds das salas.
// partes: [segundos parada, segundos fechando, raio novo, dano por segundo]
const T = window.THREE, { min, max, sin, cos, sqrt, abs, hypot, PI } = Math, lim = (v, a, b) => min(b, max(a, v));
// os círculos, um dentro do outro. r: sorteio (o mesmo número em todos os celulares); meio: { x, z }, lado: metade do mapa
// o último ponto sai primeiro, em qualquer lugar do mapa, e os círculos vão se achegando a ele por caminhos sorteados: cada partida (e cada round) termina num canto diferente.
// vez: o número do round. O salto entre um round e o seguinte é sempre de pelo menos metade do mapa, então dois seguidos nunca fecham no mesmo lugar. serve(x, z): dá para acabar ali?
export const sorteiaZona = (r, conf, meio, lado, vez = 0, serve = null) => {
  const m = lado * (serve ? 1 : .78), f = v => (v - Math.floor(v)) * 2 * m - m, p = r(), q = r(); let fx = 0, fz = 0; for (let k = 0; k < 300; k++) { const n = vez + k; fx = meio.x + f(p + n * .7548777); fz = meio.z + f(q + n * .5698403); if (!serve || serve(fx, fz)) break; }
  for (let i = 0; i < vez % 40; i++) r(); const l = [{ x: meio.x, z: meio.z, r: conf.comeco }];
  for (const [, , R] of conf.partes) { const a = l[l.length - 1], D = a.r - R; let x = fx, z = fz; if (R) { let ok = false; for (let k = 0; k < 40 && !ok; k++) { const g = r() * PI * 2, d = sqrt(r()) * D; x = a.x + sin(g) * d; z = a.z + cos(g) * d; ok = hypot(x - fx, z - fz) <= R * .92 && max(abs(x - meio.x), abs(z - meio.z)) < lado - R * .3; } if (!ok) { const w = hypot(a.x - fx, a.z - fz), k = w ? min(1, R * .9 / w) : 0; x = fx + (a.x - fx) * k; z = fz + (a.z - fz) * k; } } l.push({ x, z, r: R }); }
  return l; };
// t: segundos desde que ela começou a contar. Escreve em Z
export const andaZona = (conf, l, t, Z) => { t -= conf.espera; for (let i = 0; i < conf.partes.length; i++) { const [w, f, , d] = conf.partes[i], a = l[i], b = l[i + 1]; if (t < w + f || i === conf.partes.length - 1) { const k = lim((t - w) / f, 0, 1); Z.x = a.x + (b.x - a.x) * k; Z.z = a.z + (b.z - a.z) * k; Z.r = a.r + (b.r - a.r) * k; Z.prox = b; Z.fecha = t >= w; Z.falta = t < w ? w - t : max(0, w + f - t); Z.dano = d; Z.i = i; return Z; } t -= w + f; } return Z; };
export const foraDaZona = (Z, p, folga = 0) => hypot(p.x - Z.x, p.z - Z.z) > Z.r - folga;
export const criarMuro = cena => { const m = new T.Mesh(new T.CylinderGeometry(1, 1, 90, 72, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec3 p;uniform float t;void main(){float a=.42*exp(-max(p.y,0.)*.045)+.10;a*=.78+.22*sin(p.y*1.1-t*2.4);gl_FragColor=vec4(.22,.50,1.,a);\n#include <colorspace_fragment>\n}' })); m.visible = false; m.frustumCulled = false; m.position.y = 40; cena.s.add(m); return m; };
// risco branco no chão: onde a próxima zona vai parar
export const criarRisco = cena => { const m = new T.Mesh(new T.CylinderGeometry(1, 1, .5, 96, 1, true), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55, depthWrite: false, side: T.DoubleSide })); m.visible = false; m.frustumCulled = false; m.position.y = .2; cena.s.add(m); return m; };
