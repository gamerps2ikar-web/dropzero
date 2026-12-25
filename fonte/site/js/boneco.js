// Lê dados/boneco.json e monta o manequim: ossos + pele. Todos os ossos nascem sem giro (eixos do mundo na pose "A").
const T = window.THREE;

export async function baixar(url, aoAndar) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  if (!r.body) return r.arrayBuffer();
  const leitor = r.body.getReader(), partes = []; let n = 0;
  for (;;) { const { done, value } = await leitor.read(); if (done) break; partes.push(value); n += value.length; aoAndar?.(n); }
  const tudo = new Uint8Array(n); let o = 0; for (const p of partes) { tudo.set(p, o); o += p.length; }
  return tudo.buffer;
}

const bytes = (b64, Tipo) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Tipo(a.buffer); };
export function lerBoneco(buf) {
  const cab = JSON.parse(new TextDecoder().decode(buf)), { nv, lo, T: esc } = cab;
  const idx = bytes(cab.idx, nv < 65536 ? Uint16Array : Uint32Array), P = bytes(cab.pos, Uint16Array), N = bytes(cab.nor, Int8Array), SI = bytes(cab.osso, Uint8Array), SW = bytes(cab.peso, Uint8Array), C = bytes(cab.cor, Uint8Array), Z = bytes(cab.luz, Uint8Array);
  const N4 = new Int8Array(nv * 4); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) N4[i * 4 + k] = N[i * 3 + k]; // 4 em 4 bytes: o iPhone não lê de 3 em 3 sem converter
  const pos = new Float32Array(nv * 3), cor = new Float32Array(nv * 3), tons = cab.cores.map(c => new T.Color(c[1]));
  for (let i = 0; i < nv; i++) {
    const c = tons[C[i]], z = Z[i] / 255 * 1.5;
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = P[i * 3 + k] / 65535 * esc + lo[k];
    cor[i * 3] = c.r * z; cor[i * 3 + 1] = c.g * z; cor[i * 3 + 2] = c.b * z;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(N4, 4, true)); g.setAttribute('color', new T.BufferAttribute(cor, 3));
  g.setAttribute('skinIndex', new T.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(SW, 4, true)); g.setIndex(new T.BufferAttribute(idx, 1));
  const deBraco = cab.ossos.map(([n]) => /[ED]$/.test(n) && !/^(clav|ombro|coxa|canela|joelho|viril|pe|ponta)[ED]$/.test(n)), so = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) { let q = 0; for (let k = 0; k < 4; k++) if (deBraco[SI[i * 4 + k]]) q += SW[i * 4 + k]; so[i * 4] = q > 127 ? 255 : 0; } g.setAttribute('soBraco', new T.BufferAttribute(so, 4, true)); // em primeira pessoa só os braços aparecem
  return { geo: g, ossos: cab.ossos, pecas: cab.pecas };
}

export function montar({ geo, ossos }, material) {
  const lista = [], O = {}, bind = {};
  for (const [nome, pai, p] of ossos) {
    const b = new T.Bone(); b.name = nome; bind[nome] = new T.Vector3(...p);
    b.position.copy(bind[nome]); if (pai) { b.position.sub(bind[pai]); O[pai].add(b); }
    O[nome] = b; lista.push(b);
  }
  const malha = new T.SkinnedMesh(geo, material), raiz = new T.Group();
  raiz.add(O.quadril, malha); malha.frustumCulled = false; malha.castShadow = malha.receiveShadow = true;
  raiz.updateMatrixWorld(true); malha.bind(new T.Skeleton(lista), new T.Matrix4());
  return { raiz, malha, O, bind, pais: Object.fromEntries(ossos.map(o => [o[0], o[1]])) };
}
