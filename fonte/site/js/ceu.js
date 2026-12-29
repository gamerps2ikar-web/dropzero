// O céu: uma foto HDRI de verdade (gerador/ceu.py), com o sol dela no mesmo lugar do sol do jogo. Dela saem o fundo, o reflexo na água e nos metais, e a luz ambiente.
// O brilho vai muito além do branco; na foto ele é guardado apertado, x = raiz(c / (c + 1)), e aqui volta ao que era. Até a foto chegar, fica o céu desenhado por conta.
import { aparelho } from './aparelho.js';
const T = window.THREE;
export const ceuU = { ceuT: { value: null }, ceuTem: { value: 0 }, ceuGiro: { value: 0 } };
// luz do céu e do chão, sem o sol (gerador/ceu.py mostra estes números)
const SH = [[1.1541, 1.1859, 1.3038], [0.1023, 0.3608, 0.8143], [-0.1531, -0.2044, -0.269], [-0.1909, -0.2636, -0.3628], [-0.1908, -0.262, -0.3698], [-0.1545, -0.2011, -0.2685], [-0.0096, -0.0167, -0.0386], [0.1125, 0.1471, 0.1988], [-0.0626, -0.0492, -0.0409]];
export const luzDoCeu = () => new T.LightProbe(new T.SphericalHarmonics3().set(SH.map(q => new T.Vector3(...q))), 1);
const espera = []; let pedi = false; export const quandoCeu = f => { if (ceuU.ceuTem.value) f(ceuU.ceuT.value); else espera.push(f); };
export const pedeCeu = DIR => { if (pedi) return; pedi = true; ceuU.ceuGiro.value = Math.atan2(DIR.x, -DIR.z);
  new T.TextureLoader().load(aparelho.fraco ? 'img/ceu_p.webp' : 'img/ceu.webp', t => { t.colorSpace = T.NoColorSpace; t.wrapS = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; ceuU.ceuT.value = t; ceuU.ceuTem.value = 1; for (const f of espera.splice(0)) f(t); }, undefined, () => { pedi = false; }); };
// ceuHdr: o brilho de verdade naquela direção (b: quanto borrar); ceuDe: já pronto para a tela
export const CEU = `uniform sampler2D ceuT;uniform float ceuTem,ceuGiro;
vec3 ceuHdr(vec3 q,float b){q=normalize(q);vec2 u=vec2((atan(q.x,-q.z)-ceuGiro)*.15915494+.5,clamp(asin(clamp(q.y,0.,1.))*.63661977,.004,.996));
#if __VERSION__ >= 300
vec3 x=textureLod(ceuT,u,b).rgb;
#else
vec3 x=texture2D(ceuT,u).rgb;
#endif
x*=x;return x/max(vec3(.02),1.-x);}
vec3 ceuDe(vec3 q,float b){if(ceuTem<.5)return mix(vec3(.74,.92,.97),vec3(.08,.40,.90),pow(min(1.,max(0.,q.y)*1.45),.60));vec3 c=ceuHdr(q,b)*1.55;return c*(1.+c*.14)/(1.+c*.52);}
`;
