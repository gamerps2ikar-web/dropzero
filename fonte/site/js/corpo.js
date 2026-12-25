// Do "quero a mão aqui e o pé ali" para o giro de cada osso.
// Espaço do boneco: +Z frente, +X esquerda dele, +Y cima, origem no chão embaixo do quadril.
const T = window.THREE;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const Q = () => new T.Quaternion();
export const G = Math.PI / 180;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const X1 = V(1, 0, 0), Y1 = V(0, 1, 0), Z1 = V(0, 0, 1);

// giro em graus: inclina para a frente (+), vira para a esquerda (+), tomba para a direita dele (+ sobe o lado esquerdo)
const _e = new T.Euler();
export const giro = (frente = 0, vira = 0, tomba = 0, q = Q()) => q.setFromEuler(_e.set(frente * G, vira * G, tomba * G, 'YXZ'));

// giro que leva o par (direção, lado) da pose A para o par desejado
const _m = new T.Matrix4(), _a = V(), _b = V(), _c = V();
export const quadro = (d, n, q = Q()) => { _a.copy(d).normalize(); _b.copy(n).addScaledVector(_a, -n.dot(_a)).normalize(); _c.crossVectors(_a, _b); return q.setFromRotationMatrix(_m.makeBasis(_a, _b, _c)); };

const LADOS = ['E', 'D'], DEDOS = ['indi', 'medio', 'anel', 'mini', 'poleg'];

export const novaPose = () => ({
  quadP: V(0, .95, 0), quadR: Q(), peitoR: Q(), cabR: Q(),
  ombro: { E: { sobe: 0, frente: 0 }, D: { sobe: 0, frente: 0 } },
  mao: { E: { p: V(), r: Q(), polo: V(0, 0, -1) }, D: { p: V(), r: Q(), polo: V(0, 0, -1) } },
  pe: { E: { p: V(), r: Q(), polo: V(0, 0, 1), ponta: 0 }, D: { p: V(), r: Q(), polo: V(0, 0, 1), ponta: 0 } },
  dedos: { E: [20, 26, 30, 34, 12], D: [20, 26, 30, 34, 12] }, // graus de fechamento: indicador, médio, anelar, mínimo, polegar
});

export class Corpo {
  constructor(b) {
    this.b = b; const { bind, pais } = b; this.W = {}; this.P = {}; this.off = {}; this.nomes = Object.keys(bind);
    for (const n of this.nomes) { this.W[n] = Q(); this.P[n] = V(); this.off[n] = pais[n] ? bind[n].clone().sub(bind[pais[n]]) : bind[n].clone(); }
    const membro = (a, m, f, polo) => {
      const d1 = bind[m].clone().sub(bind[a]), d2 = bind[f].clone().sub(bind[m]), L1 = d1.length(), L2 = d2.length();
      d1.normalize(); d2.normalize();
      const h1 = V().crossVectors(d1, polo).normalize(), h2 = V().crossVectors(d2, polo).normalize();
      return { L1, L2, d1, d2, h: h1.clone().negate(), q1: quadro(d1, h1).invert(), q2: quadro(d2, h2).invert() };
    };
    this.perna = {}; this.braco = {}; this.maoBind = {}; this.eixos = {};
    for (const s of LADOS) {
      this.perna[s] = membro('coxa' + s, 'canela' + s, 'pe' + s, Z1);
      this.braco[s] = membro('braco' + s, 'ante' + s, 'mao' + s, V(0, 0, -1));
      // direção dos dedos e da palma na pose A
      const k = s === 'E' ? 1 : -1, D = this.braco[s].d2.clone(), N = V(-.74 * k, -.66, 0); N.addScaledVector(D, -N.dot(D)).normalize();
      this.maoBind[s] = { D, N, q: quadro(D, N).invert() };
      this.eixos[s] = DEDOS.map((d, i) => {
        const dir = bind[d + '2' + s].clone().sub(bind[d + '1' + s]).normalize();
        const n = i < 4 ? N.clone() : N.clone().multiplyScalar(.55).addScaledVector(V().crossVectors(D, N).multiplyScalar(k), 0.85); // polegar fecha na direção dos dedos
        return V().crossVectors(dir, n).normalize();
      });
    }
    this.pernaMax = this.perna.E.L1 + this.perna.E.L2; this.bracoMax = this.braco.E.L1 + this.braco.E.L2;
  }
  // orientação da mão pelos eixos: para onde apontam os dedos e para onde olha a palma
  maoGiro(s, dedos, palma, q = Q()) { return quadro(dedos, palma, q).multiply(this.maoBind[s].q); }

  _filho(n) { const p = this.b.pais[n]; return this.P[n].copy(this.off[n]).applyQuaternion(this.W[p]).add(this.P[p]); }

  _dois(m, o, alvo, polo, w1, w2, joelho) { // resolve coxa+canela ou braço+antebraço
    const D = _d.subVectors(alvo, o); let L = D.length() || 1e-4; D.multiplyScalar(1 / L);
    const max = m.L1 + m.L2, ini = max * .985; if (L > ini) L = ini + (max * .9992 - ini) * (1 - Math.exp(-(L - ini) / (max * .9992 - ini))); // estica macio, sem tranco
    L = Math.max(L, Math.abs(m.L1 - m.L2) + .02);
    const x = (m.L1 * m.L1 - m.L2 * m.L2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, m.L1 * m.L1 - x * x));
    const k = _k.copy(polo).addScaledVector(D, -polo.dot(D)); if (k.lengthSq() < 1e-6) k.set(0, D.z, -D.y); k.normalize();
    joelho.copy(o).addScaledVector(D, x).addScaledVector(k, h);
    const n = _n.crossVectors(D, k), t1 = _t1.subVectors(joelho, o).normalize(), t2 = _t2.copy(o).addScaledVector(D, L).sub(joelho).normalize();
    quadro(t1, n, w1).multiply(m.q1); quadro(t2, n, w2).multiply(m.q2);
  }

  // ---------- ajustes feitos à mão nos pontos: somam por cima de qualquer movimento ----------
  // aj: { cabeca: [vira, sobe], ombroE: Quaternion (no peito), cotovE: graus, punhoE: graus, virilE: Quaternion (no quadril), joelhoE: graus, tornE: graus, ... }
  _ajustar() {
    const { W, P, aj } = this, R = _r1, gira = (pivo, lista, pos) => { for (const n of lista) W[n].premultiply(R); for (const n of pos) P[n].sub(pivo).applyQuaternion(R).add(pivo); };
    const noOsso = (o, A) => R.copy(W[o]).multiply(A).multiply(_q2.copy(W[o]).invert()), dobra = this.dobra = this.dobra || {};
    if (aj.cabeca) { giro(-aj.cabeca[1], aj.cabeca[0], 0, _q); noOsso('peito', _q); W.cabeca.premultiply(R); R.slerp(_id, .5); W.pescoco.premultiply(R); P.cabeca.sub(P.pescoco).applyQuaternion(R).add(P.pescoco); }
    const chao = () => { let y = 9; for (const s of LADOS) for (const z of [-.058, .124]) y = Math.min(y, _v.set(0, -.09, z).applyQuaternion(W['pe' + s]).y + P['pe' + s].y); return y; }, antes = chao(); let mexeu = false;
    for (const s of LADOS) {
      const junta = (nome, m, cima, baixo, lista, pos) => { // cotovelo e joelho: dobradiça com limite
        const f = Math.acos(clamp(_u.copy(m.d1).applyQuaternion(W[cima]).dot(_w.copy(m.d2).applyQuaternion(W[baixo])), -1, 1)) / G; dobra[nome] = f; const a = aj[nome]; if (!a) return;
        R.setFromAxisAngle(_u.copy(m.h).applyQuaternion(W[cima]), (clamp(f + a, 1, 148) - f) * G); gira(P[baixo], lista, pos);
      };
      const br = ['ante' + s, 'anteM' + s, 'punho' + s, 'mao' + s], pn = ['canela' + s, 'pe' + s, 'ponta' + s];
      if (aj['ombro' + s]) { noOsso('peito', aj['ombro' + s]); gira(P['braco' + s], ['braco' + s, ...br], ['ante' + s, 'mao' + s]); W['ombro' + s].slerpQuaternions(W['clav' + s], W['braco' + s], .5); }
      junta('cotov' + s, this.braco[s], 'braco' + s, 'ante' + s, br, ['mao' + s]); W['cotov' + s].slerpQuaternions(W['braco' + s], W['ante' + s], .5);
      if (aj['punho' + s]) { const b = this.maoBind[s]; _u.crossVectors(b.N, b.D).applyQuaternion(W['mao' + s]); W['mao' + s].premultiply(R.setFromAxisAngle(_u, aj['punho' + s] * G)); }
      if (aj['viril' + s]) { mexeu = true; noOsso('quadril', aj['viril' + s]); gira(P['coxa' + s], ['coxa' + s, ...pn], ['canela' + s, 'pe' + s]); W['viril' + s].slerpQuaternions(W.quadril, W['coxa' + s], .5); }
      if (aj['joelho' + s]) mexeu = true; junta('joelho' + s, this.perna[s], 'coxa' + s, 'canela' + s, pn, ['pe' + s]); W['joelho' + s].slerpQuaternions(W['coxa' + s], W['canela' + s], .5);
      if (aj['torn' + s]) { mexeu = true; R.setFromAxisAngle(_u.copy(X1).applyQuaternion(W['pe' + s]), -aj['torn' + s] * G); W['pe' + s].premultiply(R); W['ponta' + s].premultiply(R); }
    }
    if (mexeu) { const d = antes - chao(); for (const n of this.nomes) P[n].y += d; } // ele continua com um pé no chão
  }

  resolver(p) {
    const { W, P } = this;
    // coluna: a diferença entre quadril e peito se espalha pelas vértebras
    P.quadril.copy(p.quadP); W.quadril.copy(p.quadR); W.peito.copy(p.peitoR);
    W.coluna1.slerpQuaternions(p.quadR, p.peitoR, .30); W.coluna2.slerpQuaternions(p.quadR, p.peitoR, .66);
    this._filho('coluna1'); this._filho('coluna2'); this._filho('peito'); const leva = _leva.set(0, 0, 0);
    if (this.aj?.quadril) { // ponto da virilha: o quadril vai para onde o dedo levou; as pernas dobram, a coluna acompanha e os braços vão junto
      const [x, y, z] = this.aj.quadril; leva.copy(P.peito); P.quadril.x += x; P.quadril.y += y; P.quadril.z += z; W.quadril.multiply(giro(-z * 95, 0, x * 95, _q)); W.coluna1.slerpQuaternions(W.quadril, W.peito, .30); W.coluna2.slerpQuaternions(W.quadril, W.peito, .66);
      this._filho('coluna1'); this._filho('coluna2'); this._filho('peito'); leva.subVectors(P.peito, leva); }
    W.pescoco.slerpQuaternions(p.peitoR, p.cabR, .42); W.cabeca.copy(p.cabR); this._filho('pescoco'); this._filho('cabeca');
    for (const s of LADOS) {
      const k = s === 'E' ? 1 : -1;
      // perna
      const c = this._filho('coxa' + s), pe = p.pe[s];
      this._dois(this.perna[s], c, pe.p, pe.polo, W['coxa' + s], W['canela' + s], P['canela' + s]);
      W['viril' + s].slerpQuaternions(W.quadril, W['coxa' + s], .5); W['joelho' + s].slerpQuaternions(W['coxa' + s], W['canela' + s], .5);
      this._filho('pe' + s); W['pe' + s].copy(pe.r); W['ponta' + s].copy(pe.r).multiply(_q.setFromAxisAngle(X1, pe.ponta));
      // clavícula acompanha o braço
      const cl = 'clav' + s, m = p.mao[s], O = p.ombro[s];
      this._filho(cl);
      const base = _v.copy(this.off['braco' + s]).applyQuaternion(W.peito).add(P[cl]);
      const alvoM = _alvoM.copy(m.p).add(leva), u = _u.subVectors(alvoM, base).applyQuaternion(_q.copy(W.peito).invert()); const Lu = u.length(); u.multiplyScalar(1 / (Lu || 1));
      const cot = _w.copy(m.polo).applyQuaternion(_q); // o cotovelo alto também sobe o ombro
      const alto = clamp(u.y * .55 + cot.y * .55 + .10, -.15, 1), sobe = O.sobe + 30 * suave(-.15, 1, alto) - 3, frente = O.frente + 20 * suave(.15, 1, u.z) * clamp(Lu / .5) - 12 * suave(.1, .9, -u.z) + 9 * suave(.1, .8, -u.x * k) * clamp(u.z + .6);
      W[cl].copy(W.peito).multiply(_q2.setFromAxisAngle(Z1, sobe * G * k)).multiply(_q2.setFromAxisAngle(Y1, -frente * G * k));
      const o = this._filho('braco' + s);
      this._dois(this.braco[s], o, alvoM, m.polo, W['braco' + s], W['ante' + s], P['ante' + s]);
      W['ombro' + s].slerpQuaternions(W[cl], W['braco' + s], .5); W['cotov' + s].slerpQuaternions(W['braco' + s], W['ante' + s], .5);
      W['mao' + s].copy(m.r);
      // a torção do punho se espalha pelo antebraço
      const r = _q.copy(W['ante' + s]).invert().multiply(m.r), ax = this.braco[s].d2, pr = r.x * ax.x + r.y * ax.y + r.z * ax.z; let a = 2 * Math.atan2(pr, r.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI;
      this['torcao' + s] = a / G;
      W['anteM' + s].copy(W['ante' + s]).multiply(_q2.setFromAxisAngle(ax, a * .46)); W['punho' + s].copy(W['ante' + s]).multiply(_q2.setFromAxisAngle(ax, a * .92));
      this._filho('mao' + s);
    }
    if (this.aj) this._ajustar();
    // passa os giros para os ossos
    const { O, pais } = this.b;
    O.quadril.position.copy(P.quadril);
    for (const n of this.nomes) {
      const pai = pais[n]; if (/\d[ED]$/.test(n)) continue;
      if (!pai) O[n].quaternion.copy(W[n]); else O[n].quaternion.copy(_q.copy(W[pai]).invert().multiply(W[n]));
    }
    for (const s of LADOS) DEDOS.forEach((d, i) => {
      const f = p.dedos[s][i], e = this.eixos[s][i], partes = i < 4 ? [.95, 1.1, .75] : [.55, .8, .9];
      for (let j = 0; j < 3; j++) O[d + (j + 1) + s].quaternion.setFromAxisAngle(e, f * partes[j] * G);
    });
  }
}
const _leva = V(), _alvoM = V(), _d = V(), _k = V(), _n = V(), _t1 = V(), _t2 = V(), _v = V(), _u = V(), _w = V(), _q = Q(), _q2 = Q(), _r1 = Q(), _id = Q();

// mistura duas poses (usada nas transições)
export function misturar(a, b, t, o) {
  o.quadP.lerpVectors(a.quadP, b.quadP, t); for (const k of ['quadR', 'peitoR', 'cabR']) o[k].slerpQuaternions(a[k], b[k], t);
  for (const s of LADOS) {
    for (const k of ['sobe', 'frente']) o.ombro[s][k] = mix(a.ombro[s][k], b.ombro[s][k], t);
    for (const m of ['mao', 'pe']) { o[m][s].p.lerpVectors(a[m][s].p, b[m][s].p, t); o[m][s].r.slerpQuaternions(a[m][s].r, b[m][s].r, t); o[m][s].polo.lerpVectors(a[m][s].polo, b[m][s].polo, t); }
    o.pe[s].ponta = mix(a.pe[s].ponta, b.pe[s].ponta, t);
    for (let i = 0; i < 5; i++) o.dedos[s][i] = mix(a.dedos[s][i], b.dedos[s][i], t);
  }
  return o;
}

// curva suave por pontos [tempo, valor, valor...]; ciclo > 0 faz ela se repetir; param = pontos em que ela para por um instante
export function curva(pts, ciclo = 0, param = []) {
  const n = pts.length, k = pts[0].length - 1, t = pts.map(p => p[0]), at = i => ciclo ? pts[(i % n + n) % n] : pts[clamp(i, 0, n - 1)], tm = i => ciclo ? t[(i % n + n) % n] + Math.floor(i / n) * ciclo : t[clamp(i, 0, n - 1)];
  const tan = (i, j) => { const a = ciclo || i > 0 ? i - 1 : i, b = ciclo || i < n - 1 ? i + 1 : i; return (at(b)[j] - at(a)[j]) / (tm(b) - tm(a) || 1); };
  const D = []; for (let i = 0; i < n; i++) D.push(Array.from({ length: k }, (_, j) => param.includes(i) ? 0 : tan(i, j + 1)));
  const saida = new Array(k);
  return (x, out = saida) => {
    if (ciclo) x = t[0] + (((x - t[0]) % ciclo) + ciclo) % ciclo; else x = clamp(x, t[0], t[n - 1]);
    let i = 0; while (i < n - 1 && x >= t[i + 1]) i++; if (!ciclo && i > n - 2) i = n - 2;
    const a = at(i), b = at(i + 1), h = tm(i + 1) - tm(i), s = (x - tm(i)) / h, s2 = s * s, s3 = s2 * s, da = D[i], db = D[ciclo ? (i + 1) % n : i + 1];
    for (let j = 0; j < k; j++) out[j] = (2 * s3 - 3 * s2 + 1) * a[j + 1] + (s3 - 2 * s2 + s) * h * da[j] + (3 * s2 - 2 * s3) * b[j + 1] + (s3 - s2) * h * db[j];
    return out;
  };
}

// mola: persegue o alvo com um pouquinho de balanço
export class Mola {
  constructor(v = 0, freq = 3, amort = 1) { this.v = v; this.d = 0; this.f = freq; this.z = amort; }
  passo(alvo, dt, f = this.f) { const w = 2 * Math.PI * f; let n = Math.max(1, Math.ceil(dt * w / .3)); const h = dt / n; while (n--) { this.d += ((alvo - this.v) * w * w - 2 * this.z * w * this.d) * h; this.v += this.d * h; } return this.v; }
  empurra(i) { this.d += i; }
}
