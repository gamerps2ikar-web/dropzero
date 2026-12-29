// Oclusão ambiental: canto, vão e embaixo das coisas recebem menos luz do céu. Em vez de calcular na tela inteira a cada quadro (caro no celular), o mapa vira um volume 3D pequeno, feito uma vez:
// cada quadradinho guarda o quanto está ocupado, e o ponto pintado olha para a frente dele em três distâncias (a placa já borra as mais longes). Três leituras por ponto, sem chiado.
import { Mundo } from './pista.js';
const T = window.THREE, { min, max, floor, ceil, log2 } = Math, M = Mundo.prototype, FUNDO = 2; // camadas de chão embaixo do zero
export const oclusaoU = { ocT: { value: null }, ocO: { value: new T.Vector3() }, ocE: { value: new T.Vector3() }, ocV: { value: .25 }, ocF: { value: 0 } };
// caixa: { x0, z0, lado, alto, v (tamanho do quadradinho) }
export const criarOclusao = (solidos, { x0, z0, lado, alto, v }) => {
  const n = ceil(lado / v / 4) * 4, h = ceil(alto / v / 4) * 4 + 4, y0 = -FUNDO * v, D = new Uint8Array(n * n * h); D.fill(255, 0, n * n * FUNDO);
  const parte = (a, b, i, o) => min(b, o + (i + 1) * v) - max(a, o + i * v); // quanto da caixa cai neste quadradinho
  for (const s of solidos) { if (s.morro) continue; const reto = !s.pedra && s.de === undefined && !s.giro; // o morro é chão, não parede
    for (let k = max(0, floor((s.z0 - z0) / v)); k < min(n, ceil((s.z1 - z0) / v)); k++) { const pz = parte(s.z0, s.z1, k, z0) / v; if (pz <= 0) continue; const z = min(s.z1, max(s.z0, z0 + (k + .5) * v));
      for (let i = max(0, floor((s.x0 - x0) / v)); i < min(n, ceil((s.x1 - x0) / v)); i++) { const px = parte(s.x0, s.x1, i, x0) / v; if (px <= 0) continue; const x = min(s.x1, max(s.x0, x0 + (i + .5) * v)), a = reto ? s.y0 : M.fundo(s, x, z), b = reto ? s.y1 : M.topo(s, x, z);
        for (let j = max(0, floor((a - y0) / v)); j < min(h, ceil((b - y0) / v)); j++) { const q = parte(a, b, j, y0) / v * px * pz; if (q <= 0) continue; const o = (j * n + k) * n + i; D[o] = min(255, D[o] + q * 255); } } } }
  const t = new T.Data3DTexture(D, n, n, h); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.unpackAlignment = 1; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; // já está na placa: devolve a memória
  return { t, o: new T.Vector3(x0, y0, z0), e: new T.Vector3(1 / (n * v), 1 / (h * v), 1 / (n * v)), v }; };
// cheia: três leituras (médio e pesado); senão uma só, no meio do caminho entre o canto e o vão
export const usaOclusao = (q, cheia) => { oclusaoU.ocF.value = q ? cheia ? 2 : 1 : 0; if (!q) return; oclusaoU.ocT.value = q.t; oclusaoU.ocO.value.copy(q.o); oclusaoU.ocE.value.copy(q.e); oclusaoU.ocV.value = q.v; };
// p: lugar no mundo, n: para onde a face olha. O volume é [x, z, y]
export const OCLUSAO = `
#if __VERSION__ >= 300
precision highp sampler3D;uniform sampler3D ocT;uniform vec3 ocO,ocE;uniform float ocV,ocF;
float oclusao(vec3 p,vec3 n){if(ocF<.5)return 1.;vec3 a=(p-ocO)*ocE,b=n*ocE*ocV;if(any(lessThan(a,vec3(0.)))||any(greaterThan(a,vec3(1.))))return 1.;
if(ocF<1.5)return 1.-.78*smoothstep(.03,.86,textureLod(ocT,(a+b*2.6).xzy,1.).r);
float x=textureLod(ocT,(a+b*1.1).xzy,0.).r,y=textureLod(ocT,(a+b*2.5).xzy,1.).r,z=textureLod(ocT,(a+b*5.2).xzy,2.).r;return (1.-.55*smoothstep(.03,.85,x))*(1.-.60*smoothstep(.03,.80,y))*(1.-.55*smoothstep(.04,.75,z));}
#else
float oclusao(vec3 p,vec3 n){return 1.;}
#endif
`;
