// Monta o boneco com uma skin: junta as peças escolhidas numa malha só (uma chamada de desenho), com cor, brilho e textura guardados em cada ponto.
import { numero, escala, criarTexturas, NP } from './texturas.js';
const T = window.THREE, bytes = (b64, Tipo) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Tipo(a.buffer); };
const guarda = new Map(); let ossos = null, idx = {}, par = [], bracos = [];
const grupos = new Map(), buscaGrupo = g => { if (!grupos.has(g)) { const p = fetch(`dados/g/${g}.json`).then(r => { if (!r.ok) throw new Error(g + ' ' + r.status); return r.json(); }); p.catch(() => grupos.delete(g)); grupos.set(g, p); } return grupos.get(g); };
export const buscaPeca = nome => { if (guarda.has(nome)) return guarda.get(nome); const p = buscaGrupo(nome.split('_')[0]).then(x => { if (!x[nome]) throw new Error('falta ' + nome); return x[nome]; }).then(c => ({ c: c.c, par: c.par, nv: c.nv, lo: c.lo, T: c.T, idx: bytes(c.idx, Uint16Array), pos: bytes(c.pos, Uint16Array), nor: bytes(c.nor, Int8Array), osso: bytes(c.osso, Uint8Array), peso: bytes(c.peso, Uint8Array), luz: bytes(c.luz, Uint8Array) })).catch(e => { guarda.delete(nome); throw e; }); guarda.set(nome, p); return p; };
export const buscaOssos = async () => { if (ossos) return ossos; ossos = await (await fetch('dados/ossos.json')).json(); ossos.forEach(([n], i) => { idx[n] = i; }); par = ossos.map(([n], i) => n.endsWith('E') ? idx[n.slice(0, -1) + 'D'] ?? i : i); bracos = ossos.map(([n]) => /[ED]$/.test(n) && !/^(clav|ombro|coxa|canela|joelho|viril|pe|ponta)[ED]$/.test(n)); return ossos; };
// cor: { c: '#..', c2: '#..', t: textura, r: aspereza 0 a 1, m: metal 0 a 1, e: brilho próprio 0 a 1 }
const C1 = new T.Color(), C2 = new T.Color(), PADRAO = { c: '#8f959d' };
// lista: [[peça, pedaço do corpo]]; cores: { pedaço: { nome da cor: cor } }; pele: a cor da pele, que vale para tudo
export async function montarRoupa(lista, cores, pele) {
  await buscaOssos(); const P = await Promise.all(lista.map(l => buscaPeca(l[0]))); let j = -1; let nv = 0, ni = 0; for (const p of P) { nv += p.nv * (p.par + 1); ni += p.idx.length * (p.par + 1); }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), cor = new Float32Array(nv * 3), cor2 = new Uint8Array(nv * 4), so = new Uint8Array(nv * 4), jeito = new Uint8Array(nv * 4), SI = new Uint8Array(nv * 4), SW = new Uint8Array(nv * 4), ind = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni); let v = 0, q = 0;
  for (const p of P) {
    j++; const k = (p.c === 'pele' ? pele : cores[lista[j][1]]?.[p.c]) || PADRAO, cam = numero[k.t] ?? 0, rosto = cam >= NP; C1.set(k.c); C2.set(k.c2 || k.c); const c2 = [C2.r, C2.g, C2.b].map(x => Math.sqrt(x) * 255);
    for (let l = 0; l <= p.par; l++) {
      const s = l ? -1 : 1, base = v;
      for (let i = 0; i < p.nv; i++, v++) {
        const z = p.luz[i] / 255 * 1.5; for (let a = 0; a < 3; a++) { pos[v * 3 + a] = (p.pos[i * 3 + a] / 65535 * p.T + p.lo[a]) * (a ? 1 : s); nor[v * 4 + a] = p.nor[i * 3 + a] * (a ? 1 : s); }
        cor[v * 3] = C1.r * z; cor[v * 3 + 1] = C1.g * z; cor[v * 3 + 2] = C1.b * z; for (let a = 0; a < 3; a++) cor2[v * 4 + a] = c2[a]; cor2[v * 4 + 3] = p.luz[i];
        let b = 0; for (let a = 0; a < 4; a++) { const o = p.osso[i * 4 + a], w = p.peso[i * 4 + a]; SI[v * 4 + a] = l ? par[o] : o; SW[v * 4 + a] = w; if (bracos[o]) b += w; } so[v * 4] = b > 127 ? 255 : 0;
        jeito[v * 4] = cam; jeito[v * 4 + 1] = (k.r ?? .75) * 255; jeito[v * 4 + 2] = (k.m || 0) * 255; jeito[v * 4 + 3] = (k.e || 0) * 255;
      }
      for (let i = 0; i < p.idx.length; i += 3) { ind[q++] = base + p.idx[i]; ind[q++] = base + p.idx[i + (l ? 2 : 1)]; ind[q++] = base + p.idx[i + (l ? 1 : 2)]; }
    }
  }
  const g = new T.BufferGeometry(), A = (n, a, k, nrm) => g.setAttribute(n, new T.BufferAttribute(a, k, nrm)); A('position', pos, 3); A('normal', nor, 4, true); A('color', cor, 3); A('cor2', cor2, 4, true); A('soBraco', so, 4, true); A('jeito', jeito, 4); A('skinIndex', SI, 4); A('skinWeight', SW, 4, true); g.setIndex(new T.BufferAttribute(ind, 1)); return g;
}

// reflexo do céu e do chão para os metais: um degradê simples, feito uma vez
let reflexo = null; export const criarReflexo = r => reflexo ||= (() => { const s = new T.Scene(), luz = (c, i, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); }, g = new T.SphereGeometry(20, 24, 16), a = g.attributes.position, c = new Float32Array(a.count * 3), x = new T.Color(), cima = new T.Color('#bcd6f5'), meio = new T.Color('#eef3fa'), baixo = new T.Color('#4b566b'); for (let i = 0; i < a.count; i++) { const y = a.getY(i) / 20; x.copy(meio).lerp(y > 0 ? cima : baixo, Math.min(1, Math.abs(y) * (y > 0 ? 1.4 : 3.5))); c[i * 3] = x.r; c[i * 3 + 1] = x.g; c[i * 3 + 2] = x.b; } g.setAttribute('color', new T.BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }))); luz('#fff6e4', 7, 7, 5, [7, 9, 8]); luz('#dfeaff', 4, 4, 9, [-10, 3, 4]); luz('#ffffff', 3, 9, 2, [2, 5, -11]); const p = new T.PMREMGenerator(r), t = p.fromScene(s, .02).texture; p.dispose(); return t; })();
let texturas = null; const pegaTex = r => texturas ||= r.capabilities.isWebGL2 ? criarTexturas(Math.min(4, r.capabilities.getMaxAnisotropy())) : null;
// o tecido é pintado pela posição na pose de descanso: gruda no corpo e não escorrega quando ele se mexe
// passo: quanto a textura estica (a parede de gelo é grande, a arma é pequena)
export function materialRoupa(r, op = {}, passo = 1) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: 0, envMap: criarReflexo(r), envMapIntensity: 1, ...op }), tex = pegaTex(r);
  m.onBeforeCompile = s => {
    if (tex) { s.uniforms.panos = { value: tex.panos }; s.uniforms.rostos = { value: tex.rostos }; }
    s.vertexShader = `attribute vec4 cor2,jeito;varying vec3 vB,vNo;varying vec4 vC2;varying vec4 vJ;varying float vE;const float ESC[${escala.length}]=float[${escala.length}](${escala.map(e => (passo / e).toFixed(4)).join(',')});\n` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;vNo=normal;vC2=cor2;vJ=vec4(jeito.x,jeito.yzw/255.);vE=ESC[int(jeito.x+.5)];');
    s.fragmentShader = (tex ? 'precision highp sampler2DArray;uniform sampler2DArray panos,rostos;' : '') + 'varying vec3 vB,vNo;varying vec4 vC2;varying vec4 vJ;varying float vE;\n' + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (tex ? `{float c=floor(vJ.x+.5);vec3 a=abs(vNo),dx=dFdx(vB)*vE,dy=dFdy(vB)*vE,l2=vC2.rgb*vC2.rgb*(vC2.a*1.5);
if(c>${NP - 1}.5){if(vNo.z>.05){vec2 u=vec2(vB.x,vB.y-1.66)*vE+.5;vec4 t=(u.x>.0&&u.x<1.&&u.y>0.&&u.y<1.)?textureGrad(rostos,vec3(u.x,1.-u.y,c-${NP}.),dx.xy*vec2(1,-1),dy.xy*vec2(1,-1)):vec4(0.);diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb*t.rgb*(vC2.a*1.5),t.a*smoothstep(.05,.25,vNo.z));}}
else if(c>.5){vec2 u,p,q;if(a.z>a.x&&a.z>a.y*.8){u=vB.xy;p=dx.xy;q=dy.xy;}else if(a.x>a.y*.8){u=vB.zy;p=dx.zy;q=dy.zy;}else{u=vB.xz;p=dx.xz;q=dy.xz;}vec4 t=textureGrad(panos,vec3(u*vE,c),p,q);diffuseColor.rgb=mix(diffuseColor.rgb,l2,t.r)*(t.g*2.);}}` : ''))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vJ.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vJ.z;')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\niblIrradiance*=.0;radiance*=mix(.35,1.,vJ.z);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float f=1.-saturate(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=diffuseColor.rgb*(vJ.w*.85+f*f*f*.55);}');
  }; m.customProgramCacheKey = () => 'roupa' + passo; return m;
}
