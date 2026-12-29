// Aparelho sem WebGL2 (celular e computador antigos, iPhone até o iOS 14): traduz para o WebGL1 o que o jogo usa de novo. Nos outros não mexe em nada.
const T = window.THREE;
export const traduz = r => { if (r.capabilities.isWebGL2) return; const g = r.getContext(), cru = g.shaderSource.bind(g), dif = g.getExtension('OES_standard_derivatives');
  g.shaderSource = (s, x) => { let a = '';
    if (/\b(dFdx|dFdy|fwidth)\b/.test(x)) a += dif ? '#extension GL_OES_standard_derivatives : enable\n' : '#define dFdx(x) ((x)*0.)\n#define dFdy(x) ((x)*0.)\n#define fwidth(x) ((x)*0.+.02)\n';
    if (/\btextureLod\b/.test(x)) a += '#define textureLod(t,u,b) texture2D(t,u)\n'; cru(s, a + x); };
  // ossos: a foto com as posições tem sempre 16 pontos de lado (cabem 64 ossos), porque aqui o desenho não consegue perguntar o tamanho dela
  T.ShaderChunk.skinning_pars_vertex = `#ifdef USE_SKINNING
uniform mat4 bindMatrix;uniform mat4 bindMatrixInverse;uniform highp sampler2D boneTexture;
mat4 getBoneMatrix(const in float i){float j=i*4.,y=floor(j/16.),x=j-y*16.;y=(y+.5)/16.;return mat4(texture2D(boneTexture,vec2((x+.5)/16.,y)),texture2D(boneTexture,vec2((x+1.5)/16.,y)),texture2D(boneTexture,vec2((x+2.5)/16.,y)),texture2D(boneTexture,vec2((x+3.5)/16.,y)));}
#endif`;
  T.Skeleton.prototype.computeBoneTexture = function () { const m = new Float32Array(1024); m.set(this.boneMatrices); this.boneMatrices = m; this.boneTexture = new T.DataTexture(m, 16, 16, T.RGBAFormat, T.FloatType); this.boneTexture.needsUpdate = true; return this; };
};
