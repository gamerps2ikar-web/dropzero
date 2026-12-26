// Skins de verdade dentro do jogo: troca a malha do boneco (o esqueleto é o mesmo) e põe o rosto. Feitas por gerador/roupa_jogo.mjs
const T = window.THREE, bytes = (b64, Tipo) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Tipo(a.buffer); };
const ROUPAS = { noob: ['dados/roupa_noob.json', 'img/rosto_noob.webp'] }, prontas = new Map();
const vazio = new T.DataTexture(new Uint8Array(4), 1, 1); vazio.needsUpdate = true;
const busca = async nome => { const [d, f] = ROUPAS[nome], [r, foto] = await Promise.all([fetch(d).then(r => { if (!r.ok) throw new Error(d); return r.json(); }), new T.TextureLoader().loadAsync(f)]); foto.colorSpace = T.SRGBColorSpace; foto.generateMipmaps = true; foto.anisotropy = 2;
  const { nv } = r, P = bytes(r.pos, Uint16Array), N = bytes(r.nor, Int8Array), C = bytes(r.cor, Uint8Array), S = bytes(r.so, Uint8Array), pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), cor = new Float32Array(nv * 3), so = new Uint8Array(nv * 4);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { pos[i * 3 + k] = P[i * 3 + k] / 65535 * r.T + r.lo[k]; nor[i * 4 + k] = N[i * 3 + k]; cor[i * 3 + k] = (C[i * 3 + k] / 255) ** 2 * 1.5; so[i * 4 + k] = S[i * 3 + k]; }
  const A = { position: new T.BufferAttribute(pos, 3), normal: new T.BufferAttribute(nor, 4, true), color: new T.BufferAttribute(cor, 3), soBraco: new T.BufferAttribute(so, 4, true), skinIndex: new T.BufferAttribute(bytes(r.osso, Uint8Array), 4), skinWeight: new T.BufferAttribute(bytes(r.peso, Uint8Array), 4, true) };
  const g = i => { const n = new T.BufferGeometry(); for (const k in A) n.setAttribute(k, A[k]); n.setIndex(new T.BufferAttribute(bytes(i, Uint16Array), 1)); return n; }; return { cheia: g(r.idx), longe: g(r.longe), sombra: g(r.sombra), foto }; };
const pega = nome => { if (!prontas.has(nome)) { const p = busca(nome); prontas.set(nome, p); p.catch(() => prontas.delete(nome)); } return prontas.get(nome); };
pega('noob').catch(() => {}); // a de toda conta nova: já vem carregando junto com o jogo

// o material do boneco ganha o lugar do rosto. É o mesmo desenho com ou sem skin: trocar de roupa não trava o jogo
export const comRosto = m => { const antes = m.onBeforeCompile, foto = m.userData.rosto = { value: vazio }; m.onBeforeCompile = (s, r) => { antes.call(m, s, r); s.uniforms.rosto = foto; if (!s.vertexShader.includes('attribute vec4 soBraco')) s.vertexShader = 'attribute vec4 soBraco;\n' + s.vertexShader;
  s.vertexShader = 'varying vec4 vRosto;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRosto = vec4(position.x / .286 + .5, (position.y - 1.66) / .286 + .5, soBraco.y, soBraco.z * 1.5);');
  s.fragmentShader = 'uniform sampler2D rosto;\nvarying vec4 vRosto;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec4 t = texture2D(rosto, clamp(vRosto.xy, 0., 1.)); diffuseColor.rgb = mix(diffuseColor.rgb, t.rgb * vRosto.w, t.a * vRosto.z); }'); };
  const k = m.customProgramCacheKey(); m.customProgramCacheKey = () => 'rosto' + k; return m; };

// b: boneco; nome: a roupa, ou nada para o boneco liso. O corpo simples e o da sombra (inicio.js) ficam em b.malha.userData.partes
export const vestir = (b, nome) => { const u = b.malha.userData; u.liso ||= b.malha.geometry; if (u.roupa === (nome || '')) return; u.roupa = nome || '';
  if (!nome || !ROUPAS[nome]) { poe(b, null); return; } pega(nome).then(r => { if (u.roupa === nome) poe(b, r); }).catch(() => { if (u.roupa === nome) u.roupa = null; }); };
const poe = (b, r) => { const u = b.malha.userData; u.vestida = r; b.malha.geometry = r ? r.cheia : u.liso; const p = u.partes; if (p) { p.longe.geometry = r ? r.longe : p.lisoLonge; p.sombra.geometry = p.minimo.geometry = r ? r.sombra : p.lisoSombra; } const m = b.malha.material; if (m.userData.rosto) m.userData.rosto.value = r ? r.foto : vazio; u.aoVestir?.(!!r); };
export const partes = (b, longe, sombra, minimo) => { const u = b.malha.userData; u.partes = { longe, sombra, minimo, lisoLonge: longe.geometry, lisoSombra: sombra.geometry }; if (u.vestida) poe(b, u.vestida); };
