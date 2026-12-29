// Palco cinza: chão infinito quadriculado, luz de estúdio e câmera em 3ª pessoa que gira com o dedo.
const T = window.THREE;
import { aparelho } from './aparelho.js';
import { clamp } from './corpo.js';
import { Mundo, criarPista } from './pista.js';
import { traduz } from './antigo.js';

// op.mundo: contas de pisar e bater; op.cenario(s, cam, r): desenha céu, luz e chão e devolve { passo(p, c) }
export function criarCena(canvas, op = {}) {
  const mundo = op.mundo || new Mundo();
  const r = new T.WebGLRenderer({ canvas, antialias: !aparelho.fraco, alpha: !op.cenario, powerPreference: 'high-performance' }); traduz(r);
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.setClearColor(0, 0);
  const s = new T.Scene(); s.matrixAutoUpdate = false; /* senão o three refaz a conta de tudo, até do que não mexeu */ const cam = new T.PerspectiveCamera(50, 1, .05, op.longe || 80), fora = op.cenario?.(s, cam, r);
  let sol, contra, chao, sombra; if (!fora) {
  s.add(new T.HemisphereLight('#ffffff', '#9a9ea4', 1.55));
  sol = new T.DirectionalLight('#ffffff', 2.5); contra = new T.DirectionalLight('#ffffff', 1.15);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 7, bottom: -5, near: .5, far: 24 }); sol.shadow.bias = -.0005; sol.shadow.normalBias = .014; sol.shadow.radius = 2.5;
  s.add(sol, sol.target, contra, contra.target, criarPista(T));
  // chão: linhas a cada meio metro, mais fortes a cada metro, sumindo ao longe
  chao = new T.Mesh(new T.PlaneGeometry(70, 70), new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { centro: { value: new T.Vector2() } },
    vertexShader: 'varying vec2 m;void main(){vec4 p=modelMatrix*vec4(position,1.);m=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'varying vec2 m;uniform vec2 centro;float g(vec2 p,float w){vec2 d=fwidth(p),a=abs(fract(p-.5)-.5);vec2 l=1.-smoothstep(d*(w-.5),d*(w+.8),a);l*=1.-smoothstep(.25,.6,d);return max(l.x,l.y);}void main(){float f=1.-smoothstep(3.,17.,distance(m,centro));float a=max(g(m*2.,.35)*.16,g(m,.7)*.38);gl_FragColor=vec4(.24,.26,.29,a*f);}',
  }));
  chao.rotation.x = -Math.PI / 2; chao.renderOrder = -2; s.add(chao);
  sombra = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ color: '#2a2f36', opacity: .34, depthWrite: false })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = .001; sombra.receiveShadow = true; sombra.renderOrder = -1; s.add(sombra); }

  const c = { r, s, cam, mundo, giroY: .72, giroX: .09, dist: 1, topo: 0, base: 0, alvo: new T.Vector3(0, .95, 0), pr: Math.min(devicePixelRatio || 1, op.pr || 2), w: 0, h: 0 };
  c.medir = () => { const w = innerWidth, h = innerHeight; if (w === c.w && h === c.h) return; c.w = w; c.h = h; r.setPixelRatio(c.pr * (window.deitado?.e || 1)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); c.aoMedir?.(); };
  // câmera ADM: voa livre, sem estar presa atrás dele (só acompanha se ele sair andando)
  c.livre = false; const voo = new T.Vector3(), base0 = new T.Vector3(), guarda = { x: 0, y: 0 };
  c.soltar = (sim, p) => { if (sim === c.livre) return; c.livre = sim; if (sim) { guarda.x = c.giroX; guarda.y = c.giroY; base0.copy(p); voo.copy(cam.position).sub(base0); } else { c.giroX = guarda.x; c.giroY = guarda.y; } };
  // olhadinha: a câmera gira em volta e o corpo continua virado para onde estava; soltou, ela volta
  const espia = { on: false, volta: false, x: 0, y: 0 }; c.espiando = false; c.espiar = (sim, ja) => { if (sim) { if (c.livre || c.p1 > .3 || c.perto > .3) return; if (!espia.on) { espia.on = true; espia.x = c.giroX; espia.y = c.giroY; } espia.volta = false; c.espiando = true; return; } c.espiando = false; if (!espia.on) return; if (ja) { c.giroX = espia.x; c.giroY = espia.y; espia.on = false; } else espia.volta = true; };
  const espiaPasso = dt => { if (!espia.on) return; if (c.livre || c.primeira) return c.espiar(false, true); if (!espia.volta) return; const d = Math.atan2(Math.sin(espia.y - c.giroY), Math.cos(espia.y - c.giroY)), k = 1 - Math.exp(-dt / .055); c.giroY += d * k; c.giroX += (espia.x - c.giroX) * k; if (Math.abs(d) < .012) { c.giroX = espia.x; c.giroY = espia.y; espia.on = false; } };
  c.olhaCorpo = () => (c.livre ? guarda.y : espia.on ? espia.y : c.giroY) + Math.PI;
  c.voar = (dir, frente, sobe, dt) => { const cx = Math.cos(c.giroX), sx = Math.sin(c.giroX), s = Math.sin(c.giroY), k = Math.cos(c.giroY); voo.x += (k * dir - s * cx * frente) * dt; voo.z += (-s * dir - k * cx * frente) * dt; voo.y += (sobe - sx * frente) * dt; const h = Math.hypot(voo.x, voo.z); const L = op.voo || 14; if (h > L) { voo.x *= L / h; voo.z *= L / h; } voo.y = clamp(voo.y, .12, op.voo ? 60 : 12); };
  c.girar = (dx, dy) => { if (c.livre) { c.giroY -= dx * .0055; c.giroX = clamp(c.giroX + dy * .0050, -1.5, 1.5); return; } const m = 1 - (c.luneta ? 1 - .75 / c.luneta : .5) * c.perto; c.giroY -= dx * .0075 * m; c.giroX = clamp(c.giroX + dy * .0055 * m, c.gxMin(), 1.25 - .40 * c.perto * (1 - c.p1)); };
  c.p1 = 0; c.primeira = false; c.olho1 = null; c.gxMin = () => c.primeira ? -1.2 : -.50; // p1: quanto a câmera já entrou nos olhos dele (primeira pessoa)
  c.zoom = f => { if (c.livre) return c.voar(0, Math.log(1 / f) * 3, 0, 1); }; // jogando a distância é travada: só a câmera ADM chega perto e se afasta
  c.olhos = .75; c.meio = 0; // o meio da mira passa por cima do ombro, acima da cabeça: ele fica embaixo e a frente fica livre
  c.ombro = 0; c.zoomMira = 0; c.mirado = new T.Vector3(); // ombro: a câmera vai para trás do ombro direito quando ele está armado
  // mira de perto: a câmera encosta atrás da mira da arma e aparecem a arma e os braços dele
  c.perto = 0; const FOV = 50, CABE = 2.75, visor = new T.Vector3(), frente = new T.Vector3(), olhoP = new T.Vector3(); let temAncora = false, recuo = .42, funda = 0;
  const olho = new T.Vector3(), mira = new T.Vector3(), rumo = new T.Vector3(), eixo = new T.Vector3(); const BAIXO = 1.95; let aberto = 9, teto = 9, baixo = 0, levanta = 0, lado = .46, espera = 0; // aberto: até onde a câmera pode recuar; teto: altura livre em cima dele
  c.luneta = 0; c.seguir = (p, alto, dt, arma) => { espiaPasso(dt); if (arma) c.luneta = arma.userData.luneta || 0; const e1 = c.livre ? 0 : c.p1 * c.p1 * (3 - 2 * c.p1); if (!c.primeira && !c.livre && c.giroX < -.5) c.giroX = Math.min(-.5, c.giroX + dt * 4); // quantas vezes aproxima
    { const k = 1 - Math.exp(-dt / (.042 - .017 * c.zoomMira)), dx = p.x - c.alvo.x, dz = p.z - c.alvo.z; if (dx * dx + dz * dz > 4) { c.alvo.x = p.x; c.alvo.z = p.z; } else { c.alvo.x += dx * k; c.alvo.z += dz * k; } } // folga: ele sai na frente e a câmera vai atrás
    c.alvo.y += (alto - c.alvo.y) * (1 - Math.exp(-dt / .08));
    const livre = Math.max(120, c.base - c.topo), longe = c.dist * Math.min(9, CABE * c.h / livre / (2 * Math.tan(FOV * Math.PI / 360))); { let k = -1; const sg = Math.sin(c.giroY), cg = Math.cos(c.giroY), y = c.alvo.y + c.olhos; if (baixo < .3) { let g = mundo.chao(p.x, p.z, p.y + .3, .2); for (let i = .2; i <= longe + .3; i += .4) { g = mundo.chao(p.x + sg * i, p.z + cg * i, g + .5, .2); if (i >= 1) k = Math.max(k, (g + .42 - y) / i); } } // só vale o que dá para subir andando: carro e caixa atrás não contam
      const q = k > 0 || p.y > .02 ? Math.max(0, Math.atan(k)) * clamp((c.giroX + .15) / .15) : 0; levanta += (q - levanta) * (1 - Math.exp(-dt / .16)); } // escada ou piso alto atrás dele: a câmera passa por cima
    const gx3 = Math.max(c.giroX > 0 ? c.giroX * (1 - .8 * baixo) : c.giroX, levanta > .01 ? levanta : -9), gx0 = gx3 + (c.giroX - gx3) * e1, cx = Math.cos(gx0), sx = Math.sin(gx0); let d = c.dist * (1 - .10 * c.zoomMira) * Math.min(9, CABE * c.h / livre / (2 * Math.tan(FOV * Math.PI / 360)));
    // teto e batente de porta não mexem mais no ângulo: entrando na casa a câmera só chega mais perto. Ela só abaixa onde ele não cabe em pé (túnel, vão de escada), e aí fica baixa até sair dali
    { let t = mundo.teto(p.x, p.z, p.y + .9, .24), b = t; if (t - p.y < BAIXO || baixo > .3) { const sg = Math.sin(c.giroY), cg = Math.cos(c.giroY); for (let i = .7; i < d + .4; i += .5) { const x = p.x + sg * i, z = p.z + cg * i; b = Math.min(b, mundo.teto(x, z, p.y + .9, .3)); if (mundo.chao(x, z, p.y + 2.2) > p.y + .5) break; } }
      baixo += ((b - p.y < BAIXO ? 1 : 0) - baixo) * (1 - Math.exp(-dt / .16)); const q = Math.min(t, c.alvo.y + c.olhos + .3); teto = teto > 8 && t < 90 ? q : teto + (q - teto) * (1 - Math.exp(-dt / .10)); }
    mira.copy(c.alvo); mira.y = Math.min(mira.y + c.olhos * c.ombro, teto - .22); eixo.set(Math.cos(c.giroY), 0, -Math.sin(c.giroY)); { const q = Math.min(.46, Math.max(0, mundo.raio(mira, eixo, .8, .14, true) - .02)); lado += (q - lado) * (1 - Math.exp(-dt / (q < lado ? .06 : .22))); mira.addScaledVector(eixo, (q < lado - .02 ? Math.min(lado, Math.max(0, mundo.raio(mira, eixo, .8, .05, true) - .02)) : lado) * c.ombro); } // passou rente ao batente: vai para o lado devagar, sem tranco
    // embaixo de coisa baixa a câmera abaixa junto
    c.meio = c.topo + livre * (.5 - .06 * c.ombro); c.meio += (c.h * (c.w < c.h ? .40 : .50) - c.meio) * c.perto; c.meio += (c.h * (c.w < c.h ? .40 : .47) - c.meio) * e1; if (sx < 0) d = Math.min(d, (mira.y - .14) / -sx);
    rumo.set(Math.sin(c.giroY) * cx, sx, Math.cos(c.giroY) * cx); { const q = mundo.raio(mira, rumo, d, .14, true); if (q < aberto) { aberto = q; espera = .22; } else if ((espera -= dt) < 0) aberto += (q - aberto) * (1 - Math.exp(-dt / .30)); /* chega perto na hora, afasta sem pressa: poste e batente não fazem ela ir e voltar */ d = Math.min(d, Math.max(.25, aberto)); } c.colada = d; // parede atrás: a câmera chega mais perto em vez de atravessar
    // olhando para cima a câmera chega mais perto em vez de entrar no chão
    olho.set(Math.sin(c.giroY) * cx * d, sx * d, Math.cos(c.giroY) * cx * d).add(mira); if (e1) { olho.lerp(c.olho1, e1); olhoP.set(-Math.sin(c.giroY) * cx, -sx, -Math.cos(c.giroY) * cx).multiplyScalar(40).add(c.olho1); mira.lerp(olhoP, e1 ** 3); d *= 1 - e1; } cam.position.copy(olho); cam.lookAt(mira);
    const k = c.livre ? 0 : c.perto * c.perto * (3 - 2 * c.perto), base = FOV + ((c.w < c.h ? 72 : 60) - FOV) * e1; let fov = base;
    if (k > .001 && arma) {
      const m = arma.userData.mira, s = Math.sin(c.giroY), q = Math.cos(c.giroY); arma.updateWorldMatrix(true, false); visor.set(0, m.y, m.z).applyMatrix4(arma.matrixWorld).sub(p);
      frente.set(-s * cx, -sx, -q * cx); recuo += (m.recuo - recuo) * (1 - Math.exp(-dt / .08));
      const fundo = visor.dot(frente); funda = temAncora ? funda + (fundo - funda) * (1 - Math.exp(-dt / .10)) : fundo; temAncora = true; // de lado e na altura a câmera fica presa na mira; só o tranco para trás aparece
      olhoP.copy(visor).addScaledVector(frente, funda - fundo - recuo).add(p);
      olho.lerp(olhoP, k); mira.lerp(olhoP.addScaledVector(frente, 40), k * k * k); cam.position.copy(olho); cam.lookAt(mira);
      const t = Math.tan(base * Math.PI / 360), t0 = Math.tan(FOV * Math.PI / 360); fov = 360 / Math.PI * Math.atan(t + ((c.luneta ? t0 / c.luneta : Math.max(.36, .30 / cam.aspect)) - t) * k);
    } else temAncora = false;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    if (c.livre) { base0.x = c.alvo.x; base0.z = c.alvo.z; olho.copy(voo).add(base0); const gx = Math.cos(c.giroX); cam.position.copy(olho); cam.lookAt(olho.x - Math.sin(c.giroY) * gx, olho.y - Math.sin(c.giroX), olho.z - Math.cos(c.giroY) * gx); c.mirado.set(p.x - Math.sin(guarda.y) * 20, 1.35, p.z - Math.cos(guarda.y) * 20); }
    else {
    c.mirado.subVectors(mira, olho).normalize(); const lon = c.mirado.y < -.01 && k < .5 ? Math.min(40, olho.y / -c.mirado.y) : 40; c.mirado.multiplyScalar(Math.max(d + 1.2, lon)).add(olho); } // onde a mira do meio da tela bate
    cam.setViewOffset(c.w, c.h, 0, c.h / 2 - c.meio, c.w, c.h); // boneco no meio do espaço livre entre os botões
    if (fora) { fora.passo(p, c, dt); return; }
    const luz = c.livre ? guarda.y : c.giroY, px = Math.round(p.x * 4) / 4, pz = Math.round(p.z * 4) / 4; // o sol fica parado no mundo; só a área com sombra acompanha ele
    sol.position.set(px - 5.2, p.y + 8.4, pz - 4.6); sol.target.position.set(px, p.y + .7, pz);
    contra.position.set(p.x + Math.sin(luz + 3.6) * 3, 2.6, p.z + Math.cos(luz + 3.6) * 3); contra.target.position.copy(sol.target.position);
    chao.position.set(p.x, 0, p.z); chao.material.uniforms.centro.value.set(p.x, p.z); sombra.position.x = p.x; sombra.position.z = p.z;
  };
  // se o celular ficar lento de verdade (uns segundos seguidos, não uma engasgada), baixa a definição sozinho, um degrau por vez; quando volta a rodar bem, ela sobe de novo. c.nivel conta quantos degraus está abaixo
  // se baixar não adiantar, o peso não está na definição: devolve ela e tenta o gráfico bem leve (aoTravar). Se nem isso ajudar (celular em economia de energia trava em 30), desfaz e para de tentar
  let F = [], descanso = 1.5, antesM = 0, antesPr = 0, parou = false, tentou = '', ruins = 0, bons = 0, folga = 7, subiu = 99, alvo = c.pr; c.nivel = 0; c.fps = 0; c.prMin = op.prMin || 1; c.prFim = 0; // prMin: até onde baixa; prFim: só se continuar abaixo de 30 e não tiver mais o que tirar
  const muda = pr => { c.pr = pr; c.w = 0; c.medir(); }, chao1 = q => Math.min(q, alvo * .8); // mede na hora: com largura zero a câmera ficava sem conta por um quadro e a tela piscava
  c.qualidade = pr => { alvo = Math.min(devicePixelRatio || 1, pr); muda(alvo); c.nivel = 0; folga = 7; c.remedir(); }; c.remedir = () => { antesM = 0; tentou = ''; parou = false; F = []; ruins = bons = 0; subiu = 99; descanso = 1.5; };
  document.addEventListener('visibilitychange', () => { F = []; ruins = 0; descanso = 2; }); // voltou de uma ligação ou de outro aplicativo: os primeiros quadros não contam
  c.medirFps = dt => { if ((descanso -= dt) > 0) return; F.push(dt); if (F.length < 40) return; const tudo = F.reduce((a, b) => a + b, 0); c.fps = 40 / tudo; const m = F.sort((a, b) => a - b).slice(0, 35).reduce((a, b) => a + b, 0) / 35; F = []; subiu += tudo; if (c.limite && c.limite < 50) return; // os 5 piores quadros são engasgo, não lentidão; e quem escolheu 30 fps não está lento
    if (antesM) { const ajudou = m < 1 / 48 || m < antesM * .92; if (!ajudou && tentou === 'definicao') { muda(antesPr); c.nivel = Math.max(0, c.nivel - 1); if (c.aoTravar?.()) { tentou = 'leve'; descanso = 1.2; } else { parou = true; antesM = 0; } return; } if (tentou === 'leve') { c.aoTentar?.(ajudou); if (!ajudou) { parou = true; antesM = 0; return; } } antesM = 0; }
    if (m < 1 / 48) { ruins = 0; if (m > 1 / 54) return; bons += tudo; if (c.pr < alvo - .01) { if (bons > folga) { bons = subiu = 0; parou = false; descanso = .4; c.nivel = Math.max(0, c.nivel - 1); c.aoAliviar?.(c.nivel); muda(Math.min(alvo, c.pr + .25)); } } else if (bons > 25 && c.aoVoltar?.()) bons = 0; return; }
    bons = 0; if (parou || ++ruins < 3) return; ruins = 0; descanso = .5; if (subiu < 15) folga = Math.min(150, folga * 3); // subiu e não aguentou: demora mais para tentar de novo
    const min = chao1(c.prMin), fim = chao1(c.prFim || c.prMin), baixa = ate => { c.nivel++; c.aoAliviar?.(c.nivel); antesM = m; antesPr = c.pr; tentou = 'definicao'; muda(Math.max(ate, c.pr - .25)); };
    if (c.pr > min + .01) baixa(min); else if (c.aoTravar?.()) { tentou = 'leve'; antesM = m; descanso = 1.2; } else if (m > 1 / 32 && c.pr > fim + .01) baixa(fim); };
  return c;
}
