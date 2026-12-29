// O "cérebro" do boneco: junta parado, andar, correr, agachar e puxar a arma numa pose só, a cada quadro.
import { GESTOS } from './gestos.js';
import { NM, V, Q, G, clamp, mix, suave, giro, novaPose, misturar, curva, Mola, Corpo } from './corpo.js';
import { MARCHAS, NOMES, ALT_QUADRIL, TORN, periodo, pePasso, rolar } from './marcha.js';
import { Mundo } from './pista.js';
import { maoNaArma, armaNaMao, giroCano, PEGA, PEGA_P } from './arma.js';
const { sin, cos, abs, min, max, sign, PI, hypot, atan2, sqrt } = Math, DOISPI = PI * 2, LADOS = ['E', 'D'];
const exp = (dt, t) => 1 - Math.exp(-dt / t), volta = a => { a = (a + PI) % DOISPI; if (a < 0) a += DOISPI; return a - PI; };

// ---------- arma nas costas e nas mãos (posições em relação ao peito) ----------
const COSTAS = { p: V(-.040, .110, -.136), dir: V(.44, -.895, -.03), rola: 90 }; COSTAS.q = giroCano(COSTAS.dir, COSTAS.rola);
const COSTAS2 = { p: V(.052, .118, -.176), q: giroCano(V(-.44, -.895, -.03), -90) };
// segurando a arma: [lado, altura, frente, vira p/ esquerda, sobe o cano, rola, cotovelo direito x y z, cotovelo esquerdo x y z]
export const SEGURA = {
  parado: [-.072, -.138, .213, 31.5, -25.6, 6.6, -.653, -.756, .054, .037, -.959, -.282],
  andar: [-.073, -.135, .214, 31, -23.9, 6.5, -.661, -.749, .048, .039, -.960, -.278],
  correr: [-.082, -.112, .222, 60, 31, 10, -.700, -.710, -.060, .200, -.960, -.190],
  agachado: [-.088, -.052, .250, 17, 9, 2, -.640, -.760, -.100, .160, -.960, -.230],
  andarAgachado: [-.077, -.096, .231, 26.3, 4.8, 2.8, -.502, -.841, -.202, .093, -.971, -.222],
  correrAgachado: [-.084, -.070, .240, 22, 14, 3, -.620, -.780, -.120, .150, -.960, -.220],
};
// pistola: com as duas mãos na frente do corpo; correndo ela vai só na mão direita, no balanço do braço
export const SEGURA_P = {
  parado: [-.017, -.150, .353, 4.9, -22.5, 1.4, -.493, -.846, -.206, .568, -.823, .005],
  andar: [-.017, -.140, .352, 2.7, -18.9, 1.8, -.440, -.861, -.254, .564, -.826, -.004],
  agachado: [-.020, -.040, .400, 8, 4, 0, -.458, -.856, -.239, .526, -.849, -.051],
  andarAgachado: [-.015, -.050, .390, 0, 20, 0, -.458, -.856, -.239, .526, -.849, -.051],
  correr: [-.017, -.140, .352, 2.7, -18.9, 1.8, -.440, -.861, -.254, .564, -.826, -.004],
  correrAgachado: [-.015, -.050, .390, 0, 20, 0, -.458, -.856, -.239, .526, -.849, -.051],
};
// coldre na coxa direita, em relação ao osso da coxa: cano para baixo, cabo para trás
// corpo a corpo (taco, faca…): parado na mão direita, com a lâmina para cima e para a frente; correndo vai no balanço do braço. Guardado atrás, com o cabo na nuca
export const SEGURA_F = { parado: [-.175, -.205, .205, 14, 4, 0, -.45, -.86, -.25, 0, -1, 0], agachado: [-.175, -.150, .235, 14, 8, 0, -.50, -.84, -.20, 0, -1, 0] }; for (const n of ['andar', 'correr']) { SEGURA_F[n] = SEGURA_F.parado; SEGURA_F[n + 'Agachado'] = SEGURA_F.agachado; }
const eixos = (y, z) => { const Y = V(...y).normalize(), X = V().crossVectors(Y, V(...z)).normalize(), Z = V().crossVectors(X, Y); return Q().setFromRotationMatrix(new window.THREE.Matrix4().makeBasis(X, Y, Z)); };
const COSTAS_F = { p: V(-.053, .198, -.160), q: eixos([.15, -.99, 0], [1, .15, 0]) }, PEGAR = { dur: .90, pega: .36 };
// o golpe: [parte do tempo, onde a mão vai, para onde aponta a lâmina, para onde apontam os dedos, quanto o peito vira, cotovelo]
export const GOLPE = [[0, null], [.24, V(-.330, .150, .020), eixos([-.45, .80, -.35], [.25, .45, .85]), -30, V(-.80, -.45, -.40)], [.42, V(-.130, .060, .440), eixos([-.10, .30, .95], [.90, -.25, .15]), 6, V(-.75, -.60, -.10)], [.58, V(.130, -.110, .360), eixos([.80, -.20, .55], [.55, -.35, -.75]), 30, V(-.60, -.75, .05)], [1, null]];
export const COLDRE = { p: V(-.119, -.112, .006), dir: V(-.03, -.995, .08), q: null }; { const d = COLDRE.dir.normalize(), x = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), y = V().crossVectors(d, x); COLDRE.q = Q().setFromRotationMatrix(new window.THREE.Matrix4().makeBasis(x, y, d)); }
export const SACAR = { dur: .84, pega: .28 };
// parede de gelo na mão, como uma granada: sai da cintura, fica na frente do peito e é arremessada
// cada linha: onde vai o pulso (em relação ao peito), para onde apontam os dedos, a palma e o cotovelo
export const LEVAR = { dur: .56, pega: .24, joga: .22, solta: .46 }; const ml = (p, d, n, c) => ({ p: V(...p), d: V(...d).normalize(), n: V(...n).normalize(), c: V(...c) });
const GELO_CINTO = ml([-.235, -.390, -.040], [.10, -.95, .25], [.92, .10, -.05], [-.55, .05, -.85]), GELO_SEGURA = ml([-.175, -.130, .285], [.30, .42, .86], [.42, .72, -.52], [-.55, -.82, -.10]), GELO_FECHA = [40, 46, 48, 52, 30];
// kit e inalador. Inalador: a direita tira da cintura, leva até a boca e aperta duas vezes, com a cabeça indo para trás. Kit: a esquerda segura a maleta aberta na frente da barriga e a direita enrola a faixa no braço dela
// BOCA e MALETA: onde cada coisa fica (a boca vem da cabeça dele; a maleta, do pulso) e como a mão pega nela
export const CURAR = { cinto: .15, boca: .34, sai: .88, aperta: [.44, .66], voltas: 5 };
const BOCA = ml([-.012, -.170, .070], [.42, .88, -.20], [.72, -.18, -.67], [-.50, -.95, -.05]), BOCA_FECHA = [34, 38, 42, 46, 26];
const MALETA = ml([.150, -.190, .250], [-.62, .02, .78], [.02, .98, -.10], [.72, -.66, -.22]), MALETA_FECHA = [12, 16, 18, 22, 6], NA_MALETA = V(-.030, .034, .072);
const GELO_JOGA = [[0, GELO_SEGURA, 0], [.26, ml([-.330, .190, -.030], [.10, .90, -.42], [.15, .40, .90], [-.88, -.20, -.42]), -27], [.46, ml([-.130, .100, .490], [.10, .42, .90], [.10, -.90, .42], [-.72, -.68, .05]), 14], [.68, ml([.030, -.230, .390], [.35, -.62, .70], [.45, -.62, -.64], [-.70, -.70, .10]), 24], [1, null, 0]];
const sacaCorpo = curva([[0, 0, 0, 0, 0, 0, 0, 0], [.15, 3, -4, 4, 6, -7, -3, -.012], [.28, 4, -6, 6, 9, -9, -5, -.020], [.50, 2, -3, 2, 4, -3, -1, -.008], [.84, 0, 0, 0, 0, 0, 0, 0]]);
const dirDe = (vira, sobe, o) => o.set(sin(vira * G) * cos(sobe * G), sin(sobe * G), cos(vira * G) * cos(sobe * G));

// ---------- puxar a arma por cima da cabeça ----------
// a mão direita sobe, acha o cabo atrás da nuca, puxa para cima, gira a arma por cima da cabeça e desce na frente do peito
export const PUXAR = { dur: 1.16, pega: .40 };
const P0 = [0, 1.29, -.018]; // posição do peito na pose A; os pontos abaixo estão em altura real para ficar fácil de imaginar
const pt = (t, x, y, z, ...r) => [t, x - P0[0], y - P0[1], z - P0[2], ...r];
// pulso direito antes de pegar: [tempo, x, y, z, cotovelo x, y, z]
const buscaMao = curva([pt(0.0, -.28, 1.00, .05, -.3, -.4, -.9), pt(0.106, -.31, 1.23, .20, -.55, -.70, -.45), pt(0.2, -.29, 1.52, .20, -.80, -.25, .35), pt(0.288, -.225, 1.715, .070, -.55, .40, .72), pt(0.353, -.135, 1.660, -.105, -.30, .86, .42), pt(0.4, -.090, 1.524, -.140, -.16, .95, .30)], 0, [0.0, 5]);
// para onde a mão aponta nesse caminho: [tempo, dedos x, y, z, palma x, y, z]
const buscaGiro = curva([[0.0, .05, -.95, .25, .95, .05, -.10], [0.106, .15, .30, .93, .92, .10, -.25], [0.2, .32, .76, .56, .82, -.48, .20], [0.288, .62, .30, -.72, .20, -.95, -.18], [0.353, .56, -.36, -.74, .24, -.78, .58], [0.4, .576, -.552, -.563, .27, -.534, .80]], 0, [0.0, 5]);
// pulso direito já com a arma: [tempo, x, y, z, cano x, y, z, rola, cotovelo x, y, z]
const puxaMao = curva([
  pt(0.4, -.090, 1.524, -.140, .44, -.895, -.03, 90, -.16, .95, .30), pt(0.47, -.112, 1.580, -.142, .43, -.90, -.06, 90, -.24, .90, .40),
  pt(0.58, -.205, 1.780, -.060, .30, -.86, -.42, 84, -.45, .55, .72), pt(0.66, -.205, 1.862, .050, .16, -.34, -.93, 66, -.58, .20, .80),
  pt(0.73, -.180, 1.835, .185, .08, .36, -.93, 44, -.62, -.10, .78), pt(0.8, -.165, 1.720, .300, .06, .93, -.36, 24, -.66, -.45, .55),
  pt(0.88, -.150, 1.530, .345, .14, .90, .42, 10, -.62, -.72, .20), pt(0.97, -.130, 1.330, .300, .34, .42, .84, 3, -.52, -.84, -.10), pt(1.16, -.120, 1.200, .240, .44, -.45, .77, 3, -.45, -.86, -.25),
], 0, [0]);
// corpo durante o gesto: [tempo, peito inclina, vira, tomba, cabeça inclina, vira, tomba, altura do quadril]
const puxaCorpo = curva([[0.0, 0, 0, 0, 0, 0, 0, 0], [0.188, -3, -7, -3, 3, 5, -4, -.010], [0.4, -7, -14, -7, 8, 12, -9, -.004], [0.56, -9, -9, -5, 9, 10, -8, .008], [0.7, -4, 2, -1, 6, 4, -4, .006], [0.84, 6, 8, 2, 4, 0, 0, -.022], [0.98, 5, 3, 1, 3, 0, 0, -.020], [1.16, 0, 0, 0, 0, 0, 0, 0]]);

// ---------- pulo ----------
// tempo do pulo: 0 a 1 = dobra e empurra o chão, 1 a 2 = no ar, 2 a 3 = amortece a queda
export const PULO = { v0: 4.45, g: 12.4 }; // sobe uns 80 cm e fica 0,72 s no ar
const puloBraco = curva([[0, 0, 9, 16, 16, 26, 4], [.50, -46, 17, 30, 14, 24, 10], [1, 34, 20, 46, 14, 24, 2], [1.25, 78, 30, 40, 14, 24, 0], [2, 34, 48, 34, 16, 30, 0], [2.22, -4, 34, 30, 16, 28, 6], [2.55, -14, 18, 26, 16, 28, 5], [3, 1, 9, 17, 16, 26, 4]]);
// [tempo, quadril inclina, peito inclina, cabeça inclina, peito vira contra o joelho que sobe, quadril vira a favor]: junta, estica até arquear, fecha no alto, abre para procurar o chão e amortece
const puloCorpo = curva([[0, 0, 0, 0, 0, 0], [.5, 17, 25, 3, 0, 0], [1, -5, -7, -9, 3, 1], [1.22, -2, 0, -5, 11, 7], [1.5, 7, 16, 4, 13, 8], [1.78, 2, 7, 9, 5, 3], [2, 5, 6, 10, 0, 0], [2.2, 14, 21, 6, -4, 0], [2.5, 6, 8, -2, -1, 0], [2.78, -1.500, -2.500, -1.500, 0, 0], [3, 0, 0, 0, 0, 0]]);
// a arma no pulo: [tempo, lado, altura, frente, vira, sobe o cano, tomba, cotovelos abrem]. Desce e recolhe para dar o impulso, é jogada para cima com o corpo, flutua na queda e bate para baixo quando ele pisa
const puloArma = curva([[0, 0, 0, 0, 0, 0, 0, 0], [.5, -.012, -.046, .012, 5, -20, -5, .2], [1, .004, .040, .026, -2, 12, 3, .15], [1.22, .012, .092, .034, -7, 25, 8, .5], [1.55, .004, .034, .004, -3, 8, 5, .6], [2, -.004, .066, .016, 3, 15, -4, .7], [2.2, -.006, -.040, .030, 6, -17, -8, .3], [2.5, 0, -.020, 0, 1, -5, 2, 0], [2.78, 0, .012, 0, 0, 3, 0, 0], [3, 0, 0, 0, 0, 0, 0, 0]]);
// braços abertos no ar, um para a frente e outro para o lado, como asas: [frente, abre, cotovelo, giro, punho, mão] parado e correndo
const ASA = { frente: [[82, 50, 16, 8, 18, 0], [46, 24, 48, 6, 10, 0]], tras: [[4, 80, 40, 12, 22, 0], [-24, 34, 52, 8, 14, 0]] };

// quantas vezes mais rápido que o gesto desenhado acima: o fuzil sai em 0,46 s e a pistola em 0,34 s; trocando de uma para a outra, guardar é mais rápido ainda
export const PRESSA = { fuzil: 2.5, pistola: 2.5, faca: 2.4, gelo: 6, troca: 1.5, gelo2: 5, cura: 2.4, volta: 1.6 }; // gelo2: guardar a arma para pegar o gelo; volta: puxar a arma depois de jogar. Tudo na pressa: é no meio do tiro
// cad: segundos entre um tiro e outro; tranco: quanto ele balança; sobe: quanto a câmera sobe a cada tiro
// soco: dura = da guarda até o braço voltar; bate = em que pedaço ele acerta
const SOCO = { dura: .40, bate: .26, guarda: 1.1 }, PUNHO = [84, 88, 90, 92, 46];
export const FICHA = { fuzil: { cad: .115, tranco: 52, sobe: .0035 }, pistola: { cad: .21, tranco: 74, sobe: .007 }, faca: { cad: .6, tranco: 0, sobe: 0 }, gelo: { cad: .4, tranco: 0, sobe: 0, classe: 'corpo' }, soco: { id: 'soco', cad: .30, tranco: 0, sobe: 0, classe: 'corpo', dano: 34, alcance: 1.45 } }; // soco: sem nada na mão

// quão solto ele se move
export const SOLTO = {
  arranca: 115, freia: 100,      // aceleração no chão (m/s²)
  ar: 0, arParado: .36,        // controle no pulo: com embalo nenhum (a direção só muda quando ele pisa no chão); quase parado, dá para ir para a frente e subir nas coisas
  giro: .030, giroMax: 28,     // tempo para o corpo virar para a visão (s) e velocidade máxima (rad/s)
  lado: 1, tras: .90,        // correndo de lado e de costas, em relação a correr para a frente
  mirando: 5.5, atirando: 6.8, deitado: 1.15, agachado: 3.4, // máximo com a mira fechada (botão de mirar), atirando com a mira aberta, e agachado (m/s)
};
const macio = s => s * (1 + s * (1 - s) * 1.1) * .45 + s * s * (3 - 2 * s) * .55; // sai rápido mas sem soco
const _cai = { E: { x: 0, z: 0 }, D: { x: 0, z: 0 } }, _pp = { x: 0, z: 0 }, _pn = { nx: 0, nz: 0 }, _fp = { x: 0, z: 0 };
const _bAnda = { E: [0, 0, 0, 0, 0, 0, 0], D: [0, 0, 0, 0, 0, 0, 0] }, _dAnda = [0, 0, 0, 0, 0]; // reaproveitados a cada quadro
// queda do Battle Royale: metros por segundo para baixo e para os lados, sem e com o paraquedas, e a que altura ele abre sozinho
export const CEU = { cai: 27, mergulha: 15, desce: 7.5, anda: 11, abre: 42 };
export class Boneco {
  constructor(b, arma, pistola, mundo = new Mundo([])) {
    this.mundo = mundo; this.solo = 0; this.resto = 0; this.ladeira = 0; this.parede = false; this.baixo = false; this.bate = { nx: 0, nz: 0 }; // solo: altura do chão embaixo dele
    this.b = b; this.pistola = pistola; this.raiz = b.raiz; this.corpo = new Corpo(b); this.arma = arma; this.outra = null; this.muda = null; this.ficha2 = null; this.pente2 = undefined; /* a arma longa que está nas costas (modelo, ficha e balas), e a troca que está esperando ele guardar a da mão */ this.faca = null; this.gelo = null; this.antes = 'fuzil'; this.jogou = 0; this.gTiros = 0; this.gMais = 0; /* toques guardados: quantos gelos jogar e quantos pegar de novo */ this.tGelo = 0; this.voltando = false; this.geloFica = null; this.ficha = { ...FICHA }; this.pega = PEGA; this.golpe = null; this.socos = { E: 9, D: 9 }; this.socoS = 'E'; this.socoK = 0; this.socoT = 9; /* mão que bateu por último, guarda levantada e há quanto tempo foi o último soco */ this.cura = null; this.curaK = 0; this.curaQ = ''; this.itens = null; this.criaItens = null; this.folgaF = 0; this.carga = {}; this.reserva = null; /* de onde sai a bala: reserva(arma, quantas) devolve quantas tinha; sem isto não acaba nunca */ this.recarga = null; this.rajada = 0; this.vazia = 0; this.primeira = null; this.olho = V(); this.encosta = 0; /* câmera em primeira pessoa */
    this.p = novaPose(); this.pa = novaPose(); this.pb = novaPose(); this.pc = novaPose(); this.pulo = null; this.puloFila = false;
    this.pos = V(); this.vel = V(); this.vira = 0; this.t = 0; this.fase = 0;
    this.agacha = 0; this.agachaV = new Mola(0, 6.6, .95); this.agachaL = 0; this.quer = { x: 0, z: 0, v: 0 }; this.marcha = 0; this.andando = false; this.rapidez = 0; this.rumo = 0; this.sentido = 1; this.eixo = 0; this.cruza = 0; /* tem que nascer com valor: pular antes do primeiro passo deixava a pose inválida e o corpo sumia */
    this.inclina = new Mola(0, 2.7, .48); this.tomba = new Mola(0, 2.8, .52); this.velL = { x: 0, z: 0 }; this.solta3 = { x: new Mola(0, 3.0, .42), y: new Mola(0, 3.3, .40), z: new Mola(0, 3.0, .45), g: new Mola(0, 2.6, .50) }; this.eF = this.eL = 0; /* inércia: velL é a velocidade de instantes atrás; a diferença joga o tronco, a cabeça e a arma */ this.baque = new Mola(0, 3.2, .62); this.gira = new Mola(0, 2, .8);
    this.pe = {}; for (const s of LADOS) this.pe[s] = { x: 0, z: 0, y: TORN, ang: 0, ponta: 0, vira: 0, g: 0, gx: 0, gz: 0, passo: null, chao: true, dx: 0, dz: 0, dv: 0, d0x: 0, d0z: 0, d0v: 0, px: 0, pz: 0, pv: 0 };
    this.atual = ''; this.alvo = ''; this.gesto = null; this.pesoArma = 0; this.solta = { E: { p: V(), r: Q(), polo: V() }, D: { p: V(), r: Q(), polo: V() } }; this.pegaA = { E: { p: V(), r: Q() }, D: { p: V(), r: Q() } };
    this.desvio = { E: V(), D: V() }; this.blocos = Array.from({ length: 9 }, () => ({ c: V(), r: V(), q: Q() }));
    this.mira = 0; this.miraS = 0; this.tiroT = 9; this.fila = false; this.coice = new Mola(0, 6.5, .55); this.miraV = 0; this.miraH = 0; this.tiros = 0; // mira e tiro
    this.armaP = V(); this.armaQ = Q(); this.sopro = 0;
    this.brucoQ = false; this.bruco = 0; this.rampa = 0; /* de bruços porque ele quis: rasteja e atira deitado */ this.danca = null; this.dancaK = 0; /* gesto (dança, aceno…) */ this.caidoQ = false; this.caido = 0; this.deitaQ = false; this.deita = 0; this.faseE = 0; this.sem = { fuzil: false, pistola: false, faca: false }; // caído de quatro esperando ajuda (caidoQ), e deitado de bruços se morrer assim (deitaQ); sem: armas que ele não está levando
    this._plantar(); this.som = null;
  }
  // ---- comandos simples ----
  // arma na mão: '' (nenhuma), 'fuzil', 'pistola' ou 'faca'. Se já tem outra na mão, ele guarda uma e depois pega a outra.
  // 'gelo' é a parede de gelo: depois de jogar ele volta sozinho para a arma que estava antes
  get semFuzil() { return this.sem.fuzil; } set semFuzil(v) { this.sem.fuzil = !!v; }
  _tem(q) { return this.sem[q] ? ['fuzil', 'pistola', 'faca'].find(k => !this.sem[k]) || '' : q; }
  // se curando: guarda a arma, usa o kit ou o inalador e, no fim ou se parar no meio, puxa a mesma arma de novo
  curar(tipo, dur) { if (this.danca) this.danca = null; else if (this.alvo !== 'gelo') this.antes = this.alvo; this.alvo = ''; this.recarga = null; this.fila = false; this.gTiros = 0; this.cura = { tipo, t: 0, dur, livre: -1, foi: 0 }; this.itens ||= this.criaItens?.() || null; }
  pararCura() { if (!this.cura) return; this.cura = null; if (!this.alvo && !this.remoto && this.antes) { this.alvo = this._tem(this.antes); this.voltando = true; } }
  // gestos: guarda a arma, faz a dança e puxa a mesma arma de novo; andar, atirar, mirar, pular ou agachar para na hora
  dancar(n) { if (!GESTOS[n] || this.pulo || this.ceu || this.caidoQ || this.cura || this.golpe || this.bruco > .1) return false; if (!this.danca) { if (this.alvo !== 'gelo') this.antes = this.alvo || this.antes; this.alvo = ''; this.recarga = null; this.fila = false; } this.danca = { n, t: 0 }; return true; }
  pararDanca() { if (!this.danca) return; this.danca = null; if (!this.alvo && !this.remoto && this.antes) { this.alvo = this._tem(this.antes); this.voltando = true; } }
  usar(qual) { qual = this._tem(qual); if (qual) this.cura = this.danca = null; if (qual === 'gelo' && this.alvo !== 'gelo') { this.antes = this.alvo || this._tem('fuzil'); this.fila = false; this.recarga = null; } this.alvo = qual; }
  alternar(qual) { if (this.sem[qual]) { if (qual === 'faca') this.usar(''); return; } /* sem arma branca, o lugar dela é o soco */ this.danca = null; this.alvo = this.alvo === qual ? '' : qual; }
  // principal e secundária: as duas são o 'fuzil' do boneco, uma na mão e a outra nas costas. Ele guarda a que está segurando, faz() troca uma pela outra e ele puxa
  trocarLonga(faz) {
    const g = this.gesto; this.cura = this.danca = null; this.recarga = null; this.rajada = 0; this.fila = false; if (this.atual === 'fuzil' || g?.qual === 'fuzil') { this.muda = faz; if (g?.tipo === 'puxar') this.gesto = { tipo: 'guardar', qual: 'fuzil', t: max(0, PUXAR.dur - g.t) * 1.05 }; } else { this.muda = faz; this._mudou(); }
    this.usar('fuzil');
  }
  _mudou() { const m = this.muda; if (!m) return; this.muda = null; const era = this.carga.fuzil, vem = this.pente2; m(); this.carga.fuzil = vem; this.pente2 = era; } // cada uma fica com as balas que tinha
  // munição: só vale para arma com pente na ficha (as outras atiram sem parar)
  recarregar() { const F = this.ficha[this.atual]; if (this.recarga || this.gesto || !F?.pente || this.alvo !== this.atual || !this.remoto && (this.carga[this.atual] ?? F.pente) >= F.pente) return false; if (this.reserva && !this.remoto && this.reserva(this.atual, 0) <= 0) { this.fila = false; this.aoFaltar?.(this.atual); return false; } this.recarga = { t: 0, dur: F.recarga, qual: this.atual }; this.rajada = 0; this.fila = false; this.aoRecarregar?.(0); return true; }
  encher() { this.carga = {}; this.pente2 = undefined; this.recarga = null; this.rajada = 0; this.vazia = 0; this.fila = false; }
  balas(qual) { if (qual === 'outra') return this.ficha2?.pente ? this.pente2 ?? this.ficha2.pente : null; const F = this.ficha[qual]; return F?.pente ? this.carga[qual] ?? F.pente : null; }
  comecarCom(qual) { qual = this._tem(qual); this.cura = this.danca = null; this.dancaK = 0; this.curaK = 0; this.recarga = null; this.rajada = 0; this._mudou(); this.atual = this.alvo = qual; this.gesto = null; this.pesoArma = qual === 'fuzil' ? 1 : 0; }
  pular() { if (this.baixo || this.bruco > .35) return; this.pararDanca(); const q = this.pulo; if (q?.janela) return; if ((!q || q.fase === 'cai') && this._janela(true)) return; if (!q || q.fase === 'cai' && q.t > .03) this.pulo = { fase: 'dobra', t: 0 }; else if (q.fase === 'ar' && q.u > .25 || q.fase === 'cai') this.puloFila = true; } // apertou ainda no ar: pula de novo assim que pisar
  get naJanela() { return !!this.pulo?.janela; }
  // tem janela (ou mureta fina) na frente? Então ele passa por ela em vez de só pular. firme: veio do botão, vale de mais longe
  _janela(firme, longe = 0) {
    const Q = this.quer, v = this.rapidez, anda = Q.v > .05; if (!this.mundo.S.length) return false; const x = anda ? Q.x : sin(this.vira), z = anda ? Q.z : cos(this.vira), l = hypot(x, z) || 1;
    const j = this.mundo.janela(this.pos.x, this.pos.z, x / l, z / l, this.pos.y, this.solo, (firme ? .80 + .07 * v : .46) + longe, !firme); if (!j) return false;
    const alto = j.topo - .12 - this.pos.y, q = this.pulo = { fase: 'ar', t: 0, janela: j, vy: 0, queda: true, corre: suave(1, 3.6, v), y0: this.pos.y, sobe: alto, p0: j.X ? this.pos.x : this.pos.z, q0: j.X ? this.pos.z : this.pos.x, fim: j.b + j.n * .32, dur: clamp(.33 + .15 * alto, .33, .54), v0: v, sai: anda ? clamp(v, 4.2, 6) : 2.4 };
    this.puloFila = false; this._decola(q); this.aoPisar?.('E', 1.5, 0); return true;
  }
  _passaTempo(q) { // sobe rápido até a altura do peitoril, atravessa e já começa a cair do outro lado
    const j = q.janela, u = q.u = clamp(q.t / q.dur), s = clamp(u / .50); this.pos.y = q.y0 + q.sobe * macio(s) - .10 * clamp((u - .78) / .22) ** 2;
    if (u >= 1) { this.solo = this.mundo.chao(this.pos.x, this.pos.z, this.pos.y + .1, .15); const n = this.pulo = { fase: 'ar', t: 0, vy: -1.9, queda: true, corre: suave(1, 3.6, q.sai) }; this._decola(n); this.vel.x = j.X ? j.n * q.sai : 0; this.vel.z = j.X ? 0 : j.n * q.sai; return 1; } return 1 + u * .5;
  }
  _passaAnda(q, dt) { // leva o corpo por um caminho certo; a velocidade sai desse caminho
    const j = q.janela, u = q.u || 0, D = q.fim - q.p0, d0 = abs(D), m0 = min(q.v0 * q.dur, 1.15 * d0) * j.n, m1 = min(q.sai * q.dur, 1.7 * d0) * j.n, u2 = u * u, u3 = u2 * u, s = q.p0 + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * D + (u3 - u2) * m1, l = mix(q.q0, j.u, suave(0, .38, u)); // entra com o embalo que tinha e sai com embalo
    this.vel.x = ((j.X ? s : l) - this.pos.x) / max(dt, 1e-4); this.vel.z = ((j.X ? l : s) - this.pos.z) / max(dt, 1e-4);
    const d = volta(atan2(j.X ? j.n : 0, j.X ? 0 : j.n) - this.vira); q.torto = d; if (this.p1 < .5) this.vira += clamp(d * exp(dt, .032), -30 * dt, 30 * dt); // (em primeira pessoa quem vê é ele: o corpo segue o olhar, só os outros o veem virar) sempre de frente para onde atravessa: se vinha de costas ou de lado, vira ligeiro enquanto sobe
  }
  get voando() { return this.pulo?.fase === 'ar'; }
  colocar(x, z, vira, y = 99) { this.caido = this.deita = this.bruco = this.rampa = 0; this.caidoQ = this.deitaQ = this.brucoQ = false; this.solo = this.mundo.chao(x, z, y); this.resto = 0; this.pulo = null; this.pos.set(x, this.solo, z); for (const s of LADOS) { const e = this.pe[s]; e.g = this.solo; e.fixo = false; e.gv = 0; } this.vira = vira; this.vel.set(0, 0, 0); this._plantar(); }

  recentrar(x, z) { this.pos.x -= x; this.pos.z -= z; for (const s of LADOS) { const p = this.pe[s]; p.x -= x; p.z -= z; p.px -= x; p.pz -= z; if (p.sx !== undefined) { p.sx -= x; p.sz -= z; } if (p.passo) { p.passo.x -= x; p.passo.z -= z; } } }

  repor() { this.corpo.resolver(this.p); this._arma(); } // refaz a mesma pose (pausado) com os ajustes dos pontos

  // casa = onde cada pé quer ficar com ele parado
  _casa(s, o) {
    const c = this.agacha, k = s === 'E' ? 1 : -1; const e = s === 'E';
    o.x = k * mix(.118, e ? .165 : .158, c); o.z = mix(e ? .050 : -.055, e ? .185 : -.222, c); o.vira = k * mix(9, e ? 12 : 26, c) * G; o.ang = mix(0, e ? 0 : -44, suave(.35, 1, c)); // agachado: base aberta, calcanhar de trás no alto; quase a mesma base de atirar em pé, então ele abaixa sem mexer os pés
    const m = this.miraS * (1 - c); if (m > 0) { const f = this.atual !== 'pistola'; o.x = mix(o.x, k * .155, m); o.z = mix(o.z, e ? (f ? .150 : .070) : (f ? -.170 : -.080), m); o.vira = mix(o.vira, k * (e ? 6 : f ? 34 : 14) * G, m); } return o; // base firme para atirar
  }
  _mundo(x, z, o) { const s = sin(this.vira), c = cos(this.vira); o.x = this.pos.x + x * c + z * s; o.z = this.pos.z - x * s + z * c; return o; }
  _local(x, z, o) { const s = sin(this.vira), c = cos(this.vira), a = x - this.pos.x, b = z - this.pos.z; o.x = a * c - b * s; o.z = a * s + b * c; return o; }
  _plantar() { for (const s of LADOS) { const p = this.pe[s]; this._casa(s, _h); this._mundo(_h.x, _h.z, p); p.y = TORN; p.ang = _h.ang; p.vira = this.vira + _h.vira; p.passo = null; } }

  // cmd: { x, z } direção no mundo com força 0..1 vezes velocidade desejada em cmd.v; agachado: bool
  atualizar(dt, cmd) {
    dt = min(dt, .05); this.t += dt; const Q = this.quer; Q.x = cmd.x; Q.z = cmd.z; Q.v = cmd.v; if (this.ceu) { this.brucoQ = false; this.bruco = 0; this.danca = null; return this._noCeu(dt, cmd); }
    if (this.danca) { if (!this.remoto && (cmd.v > .05 || cmd.agachado || cmd.mira || cmd.tiro || this.pulo || this.caidoQ)) this.pararDanca(); else cmd = { ...cmd, olha: undefined, olhaMira: undefined, alvo: undefined }; } // dançando o corpo não acompanha a câmera: dá para olhar ele de frente
    this.brucoQ = !!cmd.deitado && !this.pulo && !this.caidoQ && !this.deitaQ && !this.danca && this.alvo !== 'gelo'; this.bruco = clamp(this.bruco + (this.brucoQ ? dt / .34 : -dt / (this.caidoQ || this.pulo ? .12 : .30))); if (this.brucoQ && !cmd.agachado) cmd = { ...cmd, agachado: true };
    const J = this.Jt = this._puloTempo(dt), ar = this.voando, M = this.mundo, jan = this.naJanela; // J: tempo do pulo (0 a 3)
    this.baixo = M.teto(this.pos.x, this.pos.z, this.pos.y + .9) - this.pos.y < 1.84; if (this.baixo && !cmd.agachado) cmd = { ...cmd, agachado: true }; // embaixo de coisa baixa ele não consegue levantar
    // no ar a câmera não manda nele: girar a tela não faz curva. O analógico (que só vale quase parado) conta a partir de para onde ele olhava quando saiu do chão
    if (ar && !jan) { const q = this.pulo; q.olha0 ??= cmd.olha; if (cmd.olha !== undefined && q.olha0 !== undefined) { const a = volta(q.olha0 - cmd.olha); if (a) { const s = sin(a), k = cos(a); cmd = { ...cmd, x: cmd.x * k + cmd.z * s, z: cmd.z * k - cmd.x * s }; } } }
    const c = clamp(this.agachaV.passo(jan || cmd.agachado && !(this.pulo && this.pulo.fase !== 'cai') ? 1 : 0, dt), 0, 1); this.agacha = c; this.agachaL += ((cmd.agachado ? 1 : 0) - this.agachaL) * exp(dt, .11); // agachaL: bem mais lento, para a velocidade não dar soco na agachadinha
    this._gatilho(dt, cmd); const mirando = this.mira > .02 || this.querMira, olha = mirando ? cmd.olhaMira ?? cmd.olha : cmd.olha;
    // ---- velocidade e direção ----
    let freio = 1; // de lado e de costas ele é mais lento, como nos jogos
    if (olha !== undefined && cmd.v) { const co = cos(volta(atan2(cmd.x, cmd.z) - olha)), rapido = suave(1.6, 3, cmd.v), lado = mix(1, SOLTO.lado, rapido), tras = mix(.94, SOLTO.tras, rapido); freio = co > 0 ? mix(lado, 1, co) : mix(lado, tras, -co); }
    if (this.agachaL > .02) freio = min(freio, mix(max(cmd.v, SOLTO.agachado), SOLTO.agachado, suave(0, .9, this.agachaL)) / max(cmd.v, .01)); // agachado ele só anda, não corre
    if (this.bruco > .05) freio = min(freio, mix(SOLTO.agachado, SOLTO.deitado, this.bruco) / max(cmd.v, .01)); // de bruços ele rasteja
    if (mirando) freio = min(freio, (cmd.mira ? SOLTO.mirando : SOLTO.atirando) / max(cmd.v, .01)); // mirando ninguém corre no máximo
    if (cmd.v && !ar) { const sobe = M.S.length ? (this.gx || 0) * cmd.x + (this.gz || 0) * cmd.z : 0; freio *= 1 - clamp(sobe, 0, .7) * .14 - clamp(-sobe, 0, .7) * .05; } // ladeira e escada seguram um pouco
    const vx = cmd.x * cmd.v * freio, vz = cmd.z * cmd.v * freio, quer = hypot(vx, vz), v0 = hypot(this.vel.x, this.vel.z), ax0 = this.vel.x, az0 = this.vel.z;
    const lim = (quer > v0 + .1 ? SOLTO.arranca : SOLTO.freia) * (jan ? .15 : ar ? mix(quer > .05 ? SOLTO.arParado : .08, SOLTO.ar, suave(.6, 1.6, v0)) : 1) * dt, dx = vx - this.vel.x, dz = vz - this.vel.z, dl = hypot(dx, dz), f = dl > lim ? lim / dl : 1;
    this.vel.x += dx * f; this.vel.z += dz * f; if (jan) this._passaAnda(this.pulo, dt); const vv = hypot(this.vel.x, this.vel.z), v = jan ? this.rapidez + (clamp(vv, 0, 6) - this.rapidez) * exp(dt, .16) : vv; this.rapidez = v;
    let giroV = 0; this.noChao = ar ? 0 : (this.noChao ?? 1) + dt;
    if (ar) { // no ar ninguém gira, nem atirando: o corpo fica virado para onde pulou e só o tronco e os braços vão até onde dá para o tiro. Pisou, ele vira para a câmera
      this.vez = false;
    } else if (quer <= .05 && mirando && olha !== undefined) { // parado e mirando: os pés ficam, a cabeça e o tronco viram; passou do limite (ou ficou torto um tempo), ele ajeita os pés
      const d = volta(olha - this.vira), a = abs(d); this.torto = a > .21 ? (this.torto || 0) + dt : 0; if (a > .56 || this.torto > .9 || this.mira < .5 || this.p1) this.vez = true; if (this.vez && a < .04) this.vez = false;
      let pas = this.vez ? clamp(d * exp(dt, .13), -8 * dt, 8 * dt) : 0; const sobra = abs(d - pas) - .66; if (sobra > 0) pas += sign(d) * sobra; this.vira += pas; giroV = pas / dt; this.miraH = clamp(this.miraH - pas / G, -45, 45); this.olhaH = (this.olhaH || 0) - pas / G; // a cabeça e o cano não sentem o pé se ajeitar
    } else if (quer <= .05 && olha !== undefined && (this.socoT < .45 || this.golpe && !this.golpe.gelo)) { const pas = clamp(volta(olha - this.vira) * exp(dt, .045), -SOLTO.giroMax * dt, SOLTO.giroMax * dt); this.vira += pas; giroV = pas / dt;
    } else if (quer > .05 || (mirando && olha !== undefined)) { this.vez = false; const rum = quer > .05 ? atan2(vx, vz) : olha, re = olha === undefined ? 0 : volta(rum - olha), alvo = olha === undefined ? rum : olha + re * (1 - suave(.75, 1.45, abs(re))) * suave(2, 3.2, quer) * (1 - this.miraS), d = volta(alvo - this.vira), pas = clamp(d * exp(dt, SOLTO.giro + .014 * (1 - suave(0, .20, this.noChao))), -SOLTO.giroMax * dt, SOLTO.giroMax * dt); this.vira += pas; giroV = pas / dt; }
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this._chao(dt, c, ar);
    // fantasma: ninguém está vendo este corpo (inicio.js marca). Ele anda, atira e recarrega igual, mas não gasta conta com a pose
    if (this.fantasma && !ar && !this.pulo && !this.gesto && this.atual === this.alvo && !this.muda && !this.golpe && !this.cura && !this.danca && !this.caidoQ && !this.caido && !this.bruco && !this.deita) { this.raiz.position.copy(this.pos); this.raiz.rotation.y = this.vira; this.oculto = true; return; } if (this.oculto) { this.oculto = false; this._plantar(); }
    const sF = sin(this.vira), cF = cos(this.vira), L = this.velL, kL = exp(dt, .15); if (hypot(this.vel.x - L.x, this.vel.z - L.z) > 14) { L.x = this.vel.x; L.z = this.vel.z; } L.x += (this.vel.x - L.x) * kL; L.z += (this.vel.z - L.z) * kL; const ex = this.vel.x - L.x, ez = this.vel.z - L.z, eF = this.eF = ex * sF + ez * cF, eL = this.eL = ex * cF - ez * sF, firme = 1 - .6 * this.miraS;
    const inc = this.inclina.passo(ar ? 0 : clamp(eF * 2.7, -15, 16) * firme + this.ladeira * 13, dt), tom = this.tomba.passo(ar ? 0 : clamp(-eL * 2.4, -15, 15) * firme, dt), S3 = this.solta3;
    S3.x.passo(clamp(-eL * .0095, -.050, .050), dt); S3.z.passo(clamp(-eF * .0065, -.030, .030), dt); S3.y.passo(ar ? 0 : clamp(this.baque.v * .045 - this.agachaV.d * .0055, -.075, .055), dt); S3.g.passo(clamp(-giroV * 1.5, -13, 13), dt); // a arma e os braços chegam sempre um pouquinho depois do corpo
    // ---- para onde ele anda em relação a para onde ele olha: 0 = frente, + = para a esquerda dele ----
    if (vv > .25) this.rumo = volta(atan2(this.vel.x, this.vel.z) - this.vira);
    if (abs(this.rumo) > 1.92) this.sentido = -1; else if (abs(this.rumo) < 1.66) this.sentido = 1; // passou bem do lado: anda de costas
    const eixoA = this.sentido > 0 ? this.rumo : volta(this.rumo + PI); if (!this.andando) this.eixo = eixoA; else this.eixo += clamp(eixoA - this.eixo, -9 * dt, 9 * dt);
    this.tras = (this.tras || 0) + ((this.sentido < 0 ? 1 : 0) - (this.tras || 0)) * exp(dt, .10); const ae = abs(this.eixo); if (ae > 1.24) this.cruzado = true; else if (ae < 1.08) this.cruzado = false; // até uns 65° as pernas viram para o rumo; daí em diante ele cruza (nunca fica no meio, onde uma perna bateria na outra)
    this.cruzaV = (this.cruzaV || 0) + ((this.cruzado ? 1 : 0) - (this.cruzaV || 0)) * exp(dt, .055); this.cruza = suave(0, 1, this.cruzaV); this.perna = this.eixo * mix(.86, .06, this.cruza); this.cR = cos(this.rumo); this.sR = sin(this.rumo); this.ladoS = (this.ladoS || 0) + (sign(this.sR) - (this.ladoS || 0)) * exp(dt, .05); // pernas viram um pouco para o rumo, o peito continua olhando para a frente
    // ---- andar x parado ----
    const quero = quer > .05 && !(this.parede && v < .25 + 14 * dt) || v > .55;
    if (ar) this.andando = quero; // no ar os pés não pisam; quem manda neles é _pesNoAr
    else if (quero && !this.andando) { // sai com o pé que está atrás
      this.andando = true; const a = this._local(this.pe.E.x, this.pe.E.z, _a).z, b = this._local(this.pe.D.x, this.pe.D.z, _b).z; this.fase = a < b ? .60 : .10; this.saida = 0;
      for (const s of LADOS) { const p = this.pe[s]; p.sx = p.x; p.sz = p.z; p.sy = p.y; p.sa = p.ang; p.sv = p.vira; p.dx = p.dz = p.dv = p.d0x = p.d0z = p.d0v = 0; p.chao = false; }
    } else if (!quero && this.andando) { this.andando = false; for (const s of LADOS) { const p = this.pe[s]; p.passo = null; p.livre = p.y > TORN + .012 || p.ang < -6; } this.baque.empurra(-v * .10 - .10); this.assenta = 0; }
    this.marcha += ((this.andando ? 1 : 0) - this.marcha) * exp(dt, this.andando ? .055 : .09); const gm = this.marcha;
    // peso de cada marcha
    const w = { andar: 0, correr: 0, andarAgachado: 0, correrAgachado: 0 }, rE = suave(MARCHAS.andar.v * 1.02, MARCHAS.correr.v * .94, v), rA = suave(MARCHAS.andarAgachado.v * 1.02, MARCHAS.correrAgachado.v * .94, v);
    w.andar = (1 - c) * (1 - rE); w.correr = (1 - c) * rE; w.andarAgachado = c * (1 - rA); w.correrAgachado = c * rA; this.w = w;
    let freq = 0, apoio = 0; for (const n of NOMES) if (w[n] > 0) { freq += w[n] / periodo(MARCHAS[n], v); apoio += w[n] * MARCHAS[n].apoio; }
    freq *= (1 + .30 * this.tras) * (1 + .55 * this.cruza); if (ar) this._faseNoAr(apoio); else if (this.andando) this.fase = (this.fase + freq * dt * this.sentido + 1) % 1; this.noAr = freq / (1 - apoio); const trav = v * apoio / freq;
    // ---- corpo parado e corpo andando ----
    this._parado(this.pa, c, dt); this._andando(this.pb, w, trav); const p = misturar(this.pa, this.pb, gm, this.p);
    if (this.pulo) this._corpoNoPulo(p, J, v, c, dt); const golpe = this.baque.passo(0, dt, this.baqueF); p.quadP.y += golpe * .10 - (ar ? 0 : min(.075, hypot(eF, eL) * (this.andando ? .0075 : .0135))) * (1 - c); p.quadP.z += golpe * .022; { const K = this.quadL ||= { x: 0, z: 0 }, f = ar || this.andando ? 0 : .017 * (1 - .5 * c), k = exp(dt, .035); K.x += (clamp(eL * f, -.09, .09) - K.x) * k; K.z += (clamp(eF * f, -.12, .12) - K.z) * k; p.quadP.x += K.x; p.quadP.z += K.z; } const mexe = clamp(this.agachaV.d * .80, -7, 8) * (1 - this.p1); // arrancando ou freando ele abaixa um pouco; agachando, o tronco vai na frente
    // inclinação ao acelerar, frear e fazer curva
    p.quadR.premultiply(giro(inc * .7, 0, tom * .8, _q)); p.peitoR.premultiply(giro(inc * 1.05 - golpe * 10 + mexe, 0, tom, _q)); p.cabR.premultiply(giro(inc * .30 - golpe * 4.500 + mexe * .35, 0, tom * .45, _q)); for (const s of LADOS) { const m = p.mao[s].p, k = .9; m.x += S3.x.v * k; m.y += S3.y.v * k; m.z += S3.z.v * k * 1.6; } p.quadP.x += tom * -.0016; p.quadP.z += inc * -.0012;
    this._olhar(p, cmd, gm, ar, dt); if (this.primeira) this._olhos(c, gm, v); if (this.miraS > 0) this._mirar(p, c, gm); if (this.p1) this._peitoNoOlhar(p);
    if (ar) this._pesNoAr(p, w, trav, apoio, c, v, dt); else { this._pes(dt, p, w, trav, apoio, c, v); if (J > 0 && J < 1) this._empurra(p, J, dt); }
    if (this.bruco > 0 || this.rampa || this.caido > 0) this._deBrucos(p, v, dt);
    this._bracos(dt, p, w, gm, c); if (this.bruco > 0) this._cotovelos(p);
    { const alvo = this.danca && !this.atual && !this.gesto ? 1 : 0; this.dancaK = clamp(this.dancaK + clamp(alvo - this.dancaK, -dt / .16, dt / .22)); if (this.danca) { const D = this.danca, g = GESTOS[D.n]; if (alvo) D.t += dt; this.dancaQ = D; if (!this.remoto && D.t > g.dura) this.pararDanca(); } if (this.dancaK > 0 && this.dancaQ) { const q = this.pq ||= novaPose(); GESTOS[this.dancaQ.n].faz(q, this.dancaQ.t, this.corpo, this.passoD ||= {}); misturar(p, q, suave(0, 1, this.dancaK), p); } }
    this.caido += clamp((this.caidoQ ? 1 : 0) - this.caido, -dt / .50, dt / (this.deitaQ ? .14 : .22)); this.deita += clamp((this.deitaQ ? 1 : 0) - this.deita, -dt / .3, dt / .26); if (this.caido > 0) this._engatinha(p, v, dt);
    this.corpo.resolver(p); this.raiz.position.copy(this.pos); this.raiz.rotation.y = this.vira; if (this.raiz.rotation.x !== -this.rampa) { this.raiz.rotation.order = 'YXZ'; this.raiz.rotation.x = -this.rampa; }
    this._arma();
  }

  // ---------- no céu: cai de barriga para baixo e depois desce pendurado no paraquedas. ceu = { fase: 'cai' ou 'paraquedas', vy }; rede: a posição vem de outro celular ----------
  salta(x, y, z, vira) { this.pulo = null; this.golpe = null; this.comecarCom(''); this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.solo = y; this.resto = 0; this.vira = vira; this.agacha = this.caido = this.deita = 0; this.caidoQ = this.deitaQ = false; /* quem morreu caído não volta deitado */ this.ceu = { fase: 'cai', vy: -4, t: 0, k: 0 }; }
  _noCeu(dt, cmd) {
    const C = this.ceu, p = this.pos, M = this.mundo; let aberto = C.fase === 'paraquedas'; C.t += dt; this.mira = this.miraS = 0; this.querMira = false; this.recarga = null; this.andando = false; this.rapidez = 0;
    if (!C.rede) {
      const q = cmd.v > .3 ? aberto ? CEU.anda : CEU.mergulha : 0, k = exp(dt, .45); this.vel.x += (cmd.x * q - this.vel.x) * k; this.vel.z += (cmd.z * q - this.vel.z) * k; C.vy += ((aberto ? -CEU.desce : -CEU.cai) - C.vy) * exp(dt, aberto ? .30 : .55); p.x += this.vel.x * dt; p.z += this.vel.z * dt; p.y += C.vy * dt;
      let h = M.chao(p.x, p.z, p.y + .5, .25); if (p.y - h < 9) { M.bater(p, p.y + .35, p.y + 1.7, .30, this.bate); h = M.chao(p.x, p.z, p.y + .5, .25); } C.alto = p.y - h; if (!aberto && C.alto < CEU.abre) { C.fase = 'paraquedas'; aberto = true; this.aoAbrir?.(); }
      if (p.y <= h + .02) { p.y = h + .02; this.ceu = null; this.solo = h; this.resto = 0; this.vel.multiplyScalar(.45); this._plantar(); const q = this.pulo = { fase: 'ar', t: 0, vy: -4.5, queda: true, corre: suave(1, 3.6, hypot(this.vel.x, this.vel.z)) }; this._decola(q); this.aoPousar?.(); return this.atualizar(dt * .5, cmd); }
    }
    if (this.fantasma || this.noAviao) { this.solo = p.y; if (cmd.olha !== undefined) this.vira = cmd.olha; this.raiz.position.copy(p); this.raiz.rotation.y = this.vira; return; }
    this.solo = p.y; if (cmd.olha !== undefined) this.vira += clamp(volta(cmd.olha - this.vira) * exp(dt, .16), -5 * dt, 5 * dt); C.k += ((aberto ? 1 : 0) - C.k) * exp(dt, .17); const sF = sin(this.vira), cF = cos(this.vira), L = this.ceuL ||= { f: 0, l: 0 }, kl = exp(dt, .22), u = aberto ? CEU.anda : CEU.mergulha; L.f += ((this.vel.x * sF + this.vel.z * cF) / u - L.f) * kl; L.l += ((this.vel.x * cF - this.vel.z * sF) / u - L.l) * kl;
    const a = this.pq ||= novaPose(), b = this.pc ||= novaPose(), t = this.t, v1 = sin(t * 9) * .012, v2 = sin(t * 7.3 + 1) * .014, b1 = sin(t * 1.35), b2 = sin(t * 1.05 + .7);
    a.quadP.set(0, .95 + v1, -.10); giro(72 + 12 * L.f, 0, L.l * -16, a.quadR); giro(66 + 12 * L.f, 0, L.l * -20, a.peitoR); giro(30 + 8 * L.f, 0, L.l * -8, a.cabR);
    b.quadP.set(L.l * -.05 + b1 * .012, .93, L.f * -.06); giro(4 - 10 * L.f + b2 * 3, b1 * 3, L.l * 7 + b1 * 2, b.quadR); giro(-2 + 5 * L.f + b2 * 2, b1 * 2, L.l * 5, b.peitoR); giro(20, 0, 0, b.cabR);
    for (const s of LADOS) { const k = s === 'E' ? 1 : -1, A = a.mao[s], E = a.pe[s], H = b.mao[s], F = b.pe[s];
      A.p.set(k * (.60 + v2), .98 + k * L.l * .10 + v1 * 2, .52 - .55 * clamp(L.f)); A.polo.set(k, .35, -.5); this.corpo.maoGiro(s, _v.set(k * .55, .12, 1).normalize(), _w.set(0, -1, .1).normalize(), A.r); E.p.set(k * (.27 + v2 * .6), 1.12 + v1 * k * 2 - .10 * clamp(L.f), -.74 - .06 * clamp(L.f)); E.polo.set(k * .35, -1, .2); giro(122, k * 12, 0, E.r); E.ponta = -.3;
      H.p.set(k * (.25 + .03 * L.l * k), 1.80 + L.l * k * .08 - .05 * L.f + b2 * .01, .10 + .04 * L.f); H.polo.set(k, -.2, .25); this.corpo.maoGiro(s, _v.set(k * -.15, 1, .1).normalize(), _w.set(0, -.1, 1).normalize(), H.r); F.p.set(k * .105 + b1 * .02, .115 + (k > 0 ? .05 : 0), -.05 + L.f * -.14 + sin(t * 1.9 + k) * .06); F.polo.set(k * .12, .1, 1); giro(26, k * 8, 0, F.r); F.ponta = -.2;
      for (const [q, n] of [[a, 10], [b, 62]]) { q.ombro[s].sobe = q === b ? 14 : 0; q.ombro[s].frente = 0; const D = q.dedos[s]; for (let i = 0; i < 5; i++) D[i] = n; } }
    misturar(a, b, suave(0, 1, C.k), this.p); this.corpo.resolver(this.p); this.raiz.position.copy(p); this.raiz.rotation.y = this.vira; this._arma();
  }

  // ---------- de bruços: barriga no chão, peito levantado nos cotovelos, pernas para trás; rastejando, os joelhos abrem um de cada vez ----------
  _deBrucos(p, v, dt) {
    const K = suave(0, 1, this.bruco), q = this.pd ||= novaPose(), g = suave(.05, .5, v) * K, m = this.miraS, r = sin(this.t * 1.9), PASSO = .95; this.faseB = ((this.faseB || 0) + v * dt / PASSO * (cos(this.rumo) < -.2 ? -1 : 1) + 1) % 1;
    { const M = this.mundo, d = .95, x = this.pos.x - sin(this.vira) * d, z = this.pos.z - cos(this.vira) * d; let a = 0; const KR = max(K, this.caido); if (KR > .02 && !this.primeira?.k) { const h = M.chao(x, z, this.pos.y + .7, .12); a = clamp(atan2(this.pos.y - h, d), -.62, .62); if (abs(this.pos.y - h) > .75) a = 0; } this.rampa += (a * KR - this.rampa) * exp(dt, .09); if (abs(this.rampa) < .002 && !a) this.rampa = 0; } if (K <= 0) return; // no morro o corpo deita junto com o chão
    const b = sin(this.faseB * DOISPI) * g, h = this.miraH, sv = this.miraV;
    q.quadP.set(b * .030, .150 + abs(b) * .014, -.340); giro(83, b * 7, b * 5, q.quadR); giro(50 - sv * .30 + r * .5 - this.tranco * 1.5, h * .45 - 7 + b * -7, b * -5, q.peitoR); giro(8 - sv * .85, h * .92 * (.35 + .65 * m), 4 * m, q.cabR);
    for (const s of LADOS) { const k = s === 'E' ? 1 : -1, e = q.pe[s], f = (this.faseB + (k > 0 ? 0 : .5)) % 1, sobe = max(0, sin(f * DOISPI)) * g; // sobe: o joelho abre para o lado e puxa
      e.p.set(k * (.150 + .15 * sobe), .085 + .012 * sobe, -1.120 + .30 * sobe); e.polo.set(k * (.35 + 1.4 * sobe), -1, .15); giro(124, k * (16 + 30 * sobe), 0, e.r); e.ponta = -.15; q.ombro[s].sobe = 9; q.ombro[s].frente = 6; q.mao[s] = p.mao[s]; q.dedos[s] = p.dedos[s]; }
    const L = (a, x) => a.lerp(x, K); L(p.quadP, q.quadP); p.quadR.slerp(q.quadR, K); p.peitoR.slerp(q.peitoR, K); p.cabR.slerp(q.cabR, K); for (const s of LADOS) { const a = p.pe[s], x = q.pe[s]; L(a.p, x.p); L(a.polo, x.polo); a.r.slerp(x.r, K); a.ponta = mix(a.ponta || 0, x.ponta, K); p.ombro[s].sobe = mix(p.ombro[s].sobe, 9, K); p.ombro[s].frente = mix(p.ombro[s].frente, 6, K); }
  }
  // as mãos nunca entram no chão; a que está vazia apoia na frente
  _cotovelos(p) { const K = suave(0, 1, this.bruco), g = suave(.05, .5, this.rapidez), f = this.naMao || (this.gesto ? 'x' : ''); for (const s of LADOS) { const k = s === 'E' ? 1 : -1, m = p.mao[s], livre = !this.cura && !this.gesto && (f === '' || f === 'faca' && s === 'E'); if (livre) { const u = sin((this.faseB + (k > 0 ? .5 : 0)) * DOISPI) * g; m.p.lerp(_v.set(k * .150, .050 + max(0, u) * .05, .500 + u * .10), K); m.polo.normalize().lerp(_w.set(k * 1.1, -.5, -.3), K); this.corpo.maoGiro(s, _v.set(k * -.45, 0, 1).normalize(), _w.set(0, -1, 0), _q3); m.r.slerp(_q3, K); } if (m.p.y < .055) m.p.y = mix(m.p.y, .055, K); } }

  // ---------- caído: de quatro, engatinhando devagar; se morrer, deita de bruços ----------
  _engatinha(p, v, dt) {
    const q = this.pq ||= novaPose(), K = suave(0, 1, this.caido), d = suave(0, 1, this.deita), g = suave(.04, .30, v) * (1 - d), PASSO = .62, A = .19, fica = .62; this.faseE = (this.faseE + v * dt / PASSO * (cos(this.rumo) < -.2 ? -1 : 1) + 1) % 1;
    const anda = f => { f -= Math.floor(f); if (f < fica) return [mix(A, -A, f / fica), 0]; const u = (f - fica) / (1 - fica); return [mix(-A, A, suave(0, 1, u)), sin(PI * u)]; }, ar = sin(this.t * 2.6), bal = sin(this.faseE * 2 * PI) * g;
    q.quadP.set(bal * .018, mix(.470 + ar * .004, .150, d), mix(-.04, -.10, d)); giro(mix(74, 88, d), bal * 5, bal * 4, q.quadR); giro(mix(80 + ar * 1.2, 90, d), bal * -6, bal * -4, q.peitoR); giro(mix(46 + ar * 2, 84, d), mix(bal * -3, 38, d), mix(0, 24, d), q.cabR);
    for (const s of LADOS) {
      const k = s === 'E' ? 1 : -1, [mz, my] = anda(this.faseE + (k > 0 ? 0 : .5)), [jz, jy] = anda(this.faseE + (k > 0 ? .5 : 0) + .06), m = q.mao[s], e = q.pe[s];
      m.p.set(k * mix(.20, .36, d), mix(.075 + my * .06 * g, .055, d), mix(.44 + mz * g, k > 0 ? .62 : .42, d)); m.polo.set(k * mix(.55, 1, d), mix(.1, .25, d), mix(-.8, -.2, d)); this.corpo.maoGiro(s, _v.set(k * mix(-.12, -.45, d), -.10, 1).normalize(), _w.set(0, -1, -.1).normalize(), m.r); q.ombro[s].sobe = 0; q.ombro[s].frente = 6; const D = q.dedos[s]; for (let i = 0; i < 5; i++) D[i] = 10;
      e.p.set(k * mix(.115, .150, d), mix(.085 + jy * .035 * g, .100, d), mix(-.44 + jz * g, -.90 - (k > 0 ? 0 : .02), d)); e.polo.set(k * mix(.10, .5, d), -1, mix(1, .15, d)); giro(mix(142, 128, d), k * mix(0, 14, d), 0, e.r); e.ponta = mix(-.35, 0, d);
    }
    misturar(p, q, K, p);
  }

  // ---------- pulo: dobra, empurra, voa e amortece ----------
  _puloTempo(dt) {
    let q = this.pulo; if (this.baqueT > 0 && (this.baqueT -= dt) <= 0) this.baqueF = undefined; if (!q) return 0; q.t += dt;
    if (q.fase === 'dobra') {
      if (q.desce === undefined) { q.corre = suave(1, 3.6, this.rapidez); q.fundo = mix(.085, .046, q.corre) * (1 - .6 * this.agacha) * (1 - .65 * this.cruza); q.desce = mix(.032, .022, q.corre); q.sobe = 2 * (q.fundo + .03) / PULO.v0; } // a subida do quadril termina na mesma velocidade com que ele sai do chão
      if (q.t < q.desce + q.sobe) { const a = q.t < q.desce; q.quad = a ? -q.fundo * suave(0, 1, q.t / q.desce) : -q.fundo + (q.fundo + .03) * ((q.t - q.desce) / q.sobe) ** 2; return a ? .5 * q.t / q.desce : .5 + .5 * (q.t - q.desce) / q.sobe; }
      q.t -= q.desce + q.sobe; q.vy = PULO.v0; this._decola(q); dt = q.t;
    }
    if (q.janela) return this._passaTempo(q);
    if (q.fase === 'ar' && !q.queda && q.vy < 2.9 && this.quer.v > 1 && this._janela(false)) return 1; // pulou antes da hora e chegou na janela pelo ar: passa também
    if (q.fase === 'ar') return this._voa(q, dt);
    if (this.puloFila && q.t > .012) { this.puloFila = false; this.pulo = { fase: 'dobra', t: 0, corre: suave(1, 3.6, this.rapidez), lider: q.lider }; return 0; }
    if (q.t > .55) { this.pulo = null; return 0; } return 2 + q.t / .55;
  }
  _decola(q) { q.fase = 'ar'; q.u = 0; q.f0 = this.fase; q.F = undefined; for (const s of LADOS) { const e = this.pe[s]; q[s] = { x: e.x, y: e.y, g: e.g, y0: this.pos.y, z: e.z, ang: e.ang, ponta: e.ponta, vira: e.vira, preso: this.andando ? e.chao : true }; e.passo = null; e.livre = false; if (this.andando && (!e.chao || this.cruza > .4)) { const l = this._local(e.x, e.z, _b); q[s].lx = l.x; q[s].lz = l.z; } }
  }
  _voa(q, dt) { // sobe e cai de verdade; o gesto se ajusta à altura de onde ele vai pisar
    const M = this.mundo, p = this.pos, g = PULO.g; p.y += q.vy * dt - .5 * g * dt * dt; q.vy -= g * dt; const vinha = p.y - q.vy * dt, alto = q.vy > 0 ? 1.80 : 1.70;
    if (q.vy > 0) { const t = M.teto(p.x, p.z, p.y + .9); if (p.y + alto > t) { p.y = t - alto; q.vy = 0; } } // cabeça no teto
    const h = M.chao(p.x, p.z, p.y + .14, .20);
    if (q.vy <= 0 && p.y <= h) { this.solo = h; const sobra = vinha >= h ? clamp((h - p.y) / max(.5, -q.vy), 0, dt) : 0; if (vinha >= h) p.y = h; this.resto = p.y - h; q.cai = -q.vy; q.t = sobra; q.fase = 'cai'; q.quad = 0; this._pousa(q); return 2 + q.t / .55; }
    let falta = 0, gp = h; const topo = p.y + max(0, q.vy) ** 2 / (2 * g) + .10; for (let i = 0; i < 3; i++) { falta = (q.vy + sqrt(max(0, q.vy * q.vy + 2 * g * (p.y - gp)))) / g; gp = min(M.chao(p.x + this.vel.x * falta, p.z + this.vel.z * falta, topo, .15), topo); }
    q.u = clamp(q.t / max(.001, q.t + falta), q.u, min(1, q.u + dt * 6)); q.quad = q.queda ? 0 : .03 * (1 - suave(0, .3, q.u)); return 1 + q.u;
  }
  // chão embaixo dele: sobe e desce rampa e escada, bate em parede e cai quando acaba o piso
  _chao(dt, c, ar) {
    const M = this.mundo, p = this.pos, b = this.bate; this.parede = false; if (!M.S.length) return; if (this.naJanela) { this.ladeira *= Math.exp(-dt / .1); this.gx = this.gz = 0; return; } const y = ar ? p.y : this.solo;
    if (M.bater(p, y + (ar ? .14 : .30), p.y + mix(1.74, 1.42, c), .27, b)) { this.parede = true; if (ar) this.pulo.bateu = true; const vn = this.vel.x * b.nx + this.vel.z * b.nz; if (vn < 0) { const k = vn > -.8 ? 1 : exp(dt, .05); this.vel.x -= b.nx * vn * k; this.vel.z -= b.nz * vn * k; } }
    if (ar) { this.gx = this.gz = 0; this.ladeira *= Math.exp(-dt / .1); return; }
    if (this.bruco > .15) { const l = 1.22 * this.bruco, sx = sin(this.vira), sz = cos(this.vira), g = clamp(this.gx * sx + this.gz * sz, -.6, .6); _pp.x = p.x; _pp.y = p.y + .42; _pp.z = p.z; const t = M.raio(_pp, _d.set(-sx, -g, -sz).normalize(), l, .12); if (t < l) { const k = min(l - t, 3.2 * dt); p.x += sx * k; p.z += sz * k; M.bater(p, y + .30, p.y + .95, .27, b); } } // deitou de costas para a parede: vai um pouco para a frente e as pernas não entram nela
    const h = M.chao(p.x, p.z, this.solo + .30, .20); this.gx = M.gx; this.gz = M.gz;
    if (h < this.solo - .30) { if (this.pulo?.fase === 'dobra') return; const q = this.pulo = { fase: 'ar', t: 0, vy: min(0, this.ladeiraV || 0), queda: true, corre: suave(1, 3.6, this.rapidez) }; this._decola(q); return; }
    const salto = h - this.solo - (this.gx * this.vel.x + this.gz * this.vel.z) * dt; if (abs(salto) > .008) this.resto -= salto; this.solo = h; this.resto *= Math.exp(-dt / .075); p.y = h + this.resto;
    this.ladeira += (this.gx * sin(this.vira) + this.gz * cos(this.vira) - this.ladeira) * exp(dt, .10);
  }
  // altura e inclinação do piso embaixo de cada pé
  _piso(e, dt, firme) {
    const M = this.mundo; if (!M.S.length) { e.g = this.pos.y; return; } const s = sin(e.vira), c = cos(e.vira); let g = -9, gx = 0, gz = 0;
    const ve = (x, z) => { let h = M.chao(x, z, this.solo + .32, 0, true, this.solo + .75), a = M.gx, b = M.gz; if (h < this.solo - .75) { h = this.solo; a = b = 0; } if (h > g) { g = h; gx = a; gz = b; } };
    const pisa = (x, z) => { ve(x + s * .11, z + c * .11); ve(x - s * .04, z - c * .04); if (gz || gx) g = max(g - .11 * abs(gz * c + gx * s), M.chao(x, z, this.solo + .32, 0, true, this.solo + .75)); }; // na rampa vale o meio do pé
    const fx = firme || e.ox === undefined ? 0 : clamp((e.x - e.ox) / dt * .055, -.22, .22), fz = firme || e.ox === undefined ? 0 : clamp((e.z - e.oz) / dt * .055, -.22, .22); e.ox = e.x; e.oz = e.z;
    pisa(e.x, e.z); if (fx || fz) ve(e.x + s * .11 + fx, e.z + c * .11 + fz); if (firme) e.gs = e.g; else if (e.cai) { const g0 = g, a = gx, b = gz, k = suave(.12, .82, e.u); g = -9; pisa(e.cai.x, e.cai.z); e.sobeG = g - (e.gs ?? g0); const alvo = mix(e.gs ?? g0, g, k); if (alvo < g0) { g = g0; gx = a; gz = b; } else g = alvo; } // no ar vai do degrau de onde saiu para o degrau onde vai pisar, sem entrar nos do meio
    if (firme) { if (!e.fixo) { e.fixo = true; e.gf = g; e.fx = gx; e.fz = gz; } g = e.gf; gx = e.fx; gz = e.fz; } else e.fixo = false; // pisou, fica naquela altura até levantar
    const w = firme ? 46 : g > e.g ? 40 : 26, n = max(1, Math.ceil(dt * 90)), h = dt / n; e.gv = e.gv || 0; for (let i = 0; i < n; i++) { e.gv += ((g - e.g) * w * w - 2 * w * e.gv) * h; e.gv = clamp(e.gv, -9, 9); e.g += e.gv * h; }
    const k = exp(dt, .04); e.gx += (gx - e.gx) * k; e.gz += (gz - e.gz) * k;
  }
  _foraDaParede(o, y0, y1) { _pp.x = o.x; _pp.z = o.z; if (this.mundo.S.length && this.mundo.bater(_pp, y0, y1, .115, _pn, .35)) { o.x = _pp.x; o.z = _pp.z; } return o; }
  _inclinaPe(e, P) { // o pé deita na rampa
    if (abs(e.gx) + abs(e.gz) < .004) return; const s = sin(this.vira), c = cos(this.vira), gx = e.gx * c - e.gz * s, gz = e.gx * s + e.gz * c; _v.set(-gx, 1, -gz).normalize(); _q.setFromUnitVectors(_w.set(0, 1, 0), _v); P.r.premultiply(_q); P.p.x += _v.x * TORN; P.p.z += _v.z * TORN;
  }
  _faseNoAr(apoio) { // a passada continua devagar no ar e chega ao chão na hora de um pé pisar
    const q = this.pulo, d = this.sentido; if (q.F === undefined || q.d !== d) { q.d = d; q.f0 = this.fase; q.u0 = q.u; const a = d > 0 ? 0 : apoio; let m = 9; for (const h of [0, .5]) { let D = ((a + h - q.f0) * d % 1 + 1) % 1; if (D < .14) D += 1; if (this.cruza > .5 && (h ? 'D' : 'E') !== (this.ladoS > 0 ? 'E' : 'D')) continue; if (D < m) { m = D; q.F = (a + h) % 1; q.lider = h ? 'D' : 'E'; } } q.anda = m * d; }
    this.fase = ((q.f0 + q.anda * suave(-.35, 1, mix(0, 1, (q.u - q.u0) / max(.01, 1 - q.u0))) * 1 - q.anda * suave(-.35, 1, 0) * (1 - (q.u - q.u0) / max(.01, 1 - q.u0))) % 1 + 1) % 1;
  }
  _corpoNoPulo(p, J, v, c, dt) {
    if (this.pulo.janela) return this._corpoNaJanela(p, this.pulo); const q = this.pulo, cor = q.corre || 0, k = mix(1, .60, cor), lad = q.lider === 'D' ? -1 : 1, M = this.puloM = this.puloM || new Array(11).fill(0), z = [...puloBraco(J), ...puloCorpo(J)], eu = exp(dt, J < .1 && M[0] === 0 ? .001 : .022); for (let i = 0; i < 11; i++) M[i] += (z[i] - M[i]) * eu; const o = M.slice(6); // amaciado: dois pulos seguidos emendam sem tranco
    p.quadP.y += q.quad || 0; p.quadP.z -= (J < 1 ? sin(PI * J) * .085 : 0) * (1 - cor);
    const voa = suave(1.02, 1.32, J) * (1 - suave(1.66, 2.05, J)) * (q.queda ? .5 : 1) * (1 - this.p1), plana = voa * cor * max(0, this.cR) * (1 - this.miraS) * (1 - this.p1); // plana: correndo, o corpo deita para a frente
    { const f = (1 - this.p1) * (1 - this.cruza); p.quadR.premultiply(giro(o[0] * k - 5 * plana, -lad * o[4] * f, 0, _q)); p.peitoR.premultiply(giro(o[1] * k - 5 * plana, lad * o[3] * f * (1 - .7 * this.miraS), lad * -.25 * o[3] * f, _q)); p.cabR.premultiply(giro(o[2] * k + 1 * plana, 0, 0, _q)); }
    const b = M.slice(0, 6), pe0 = suave(0, .3, J) * (1 - suave(2.3, 3, J)) * (1 - c), peso = this.puloP = (this.puloP || 0) + (pe0 - (this.puloP || 0)) * exp(dt, .020), no = suave(1.0, 1.4, J) * (1 - suave(1.8, 2.3, J));
    for (const s of LADOS) { // um braço vai para a frente e o outro abre para o lado; correndo, o chão só empresta o balanço da passada
      const frente = s !== (q.lider || 'E'), A = ASA[frente ? 'frente' : 'tras'], d = b.map((x, i) => mix(x, mix(A[0][i], A[1][i], cor), voa)); this._solto(s, d, this.pc);
      const m = p.mao[s], n = this.pc.mao[s], w = mix(peso, voa, cor); m.p.lerp(n.p, w); m.r.slerp(n.r, w); m.polo.lerp(n.polo, w); p.ombro[s].sobe += voa * 7;
    }
  }
  // passando a janela: tronco para a frente e tombado para a mão que apoia, pernas recolhidas
  _corpoNaJanela(p, q) { const a = sin(PI * clamp((q.u || 0) * 1.05)) ** .8; p.quadR.premultiply(giro(10 * a, 0, -15 * a, _q)); p.peitoR.premultiply(giro(25 * a, -10 * a, -13 * a, _q)); p.cabR.premultiply(giro(-6 * a, 0, 6 * a, _q)); p.quadP.y += .05 * a; }
  _pesNaJanela(p, q) { // a direita passa primeiro, esticando para a frente; a esquerda vem dobrada atrás
    const j = q.janela, u = q.u || 0, H = j.topo - this.pos.y, meio = (j.a + j.b) / 2, esp = abs(j.b - j.a) / 2;
    for (const s of LADOS) {
      const e = this.pe[s], o = q[s], P = p.pe[s], k = s === 'E' ? 1 : -1, D = s === 'D'; let x, y, z; if (o.lx === undefined) { this._local(o.x, o.z, _h); x = _h.x; z = _h.z; y = o.y + o.g - this.pos.y; } else { x = o.lx; z = o.lz; y = o.y + o.g - o.y0; }
      const a = suave(0, D ? .30 : .42, u), f = suave(D ? .30 : .52, D ? .72 : 1, u), an = mix(o.ang, mix(D ? -30 : -66, D ? 8 : -34, f), a), vi = mix(volta(o.vira - this.vira), k * .12, a), pt = mix(o.ponta, 6, a);
      x = mix(x, k * (D ? .10 : .13), a); y = mix(y, mix(D ? .30 : .26, D ? .20 : .24, f), a); z = mix(z, mix(D ? -.02 : -.26, D ? .40 : .16, f), a);
      this._mundo(x, z, _h); const perto = 1 - suave(esp + .12, esp + .34, abs((j.X ? _h.x : _h.z) - meio)), sobre = H + .115 + .10 * sin(clamp(-an, 0, 80) * G); if (sobre > y) y = mix(y, sobre, perto); y = min(y, p.quadP.y + .02); // em cima do peitoril o pé sempre passa por cima
      P.p.set(x, y, z); giro(0, vi / G, 0, P.r).multiply(giro(-an, 0, 0, _q)); P.ponta = -pt * G; P.polo.set(k * .28, 0, 1);
      e.x = _h.x; e.z = _h.z; e.y = y; e.g = this.pos.y; e.gv = 0; e.gx *= .8; e.gz *= .8; e.fixo = false; e.ang = an; e.ponta = pt; e.vira = this.vira + vi; e.chao = false; e.solto = false;
    }
  }
  _maoNoPeitoril(p, q) { // a mão esquerda apoia no peitoril e empurra
    const j = q.janela, u = q.u || 0, k = suave(.04, .26, u) * (1 - suave(.62, .92, u)) * (1 - this.p1 * .4) * (this.p1 > 0 ? 1 - suave(.7, 1.2, abs(q.torto || 0)) : 1); if (k <= 0) return; const m = p.mao.E, lat = j.u + (j.X ? -j.n : j.n) * .30, meio = (j.a + j.b) / 2;
    this._local(j.X ? meio : lat, j.X ? lat : meio, _h); const iq = _q3.copy(p.peitoR).invert(); _v.set(_h.x, j.topo + .045 - this.pos.y, _h.z - .03).sub(this.peitoP); const l = _v.length(); if (l > .60) _v.multiplyScalar(.60 / l); m.p.lerp(_v.applyQuaternion(iq), k);
    this.corpo.maoGiro('E', _v.set(.25, -.12, .95), _w.set(.05, -.98, -.12), _q4); m.r.slerp(_q4.premultiply(iq), k); m.polo.normalize().lerp(_v.set(.80, .10, -.60).applyQuaternion(iq), k); _dedos(p.dedos.E, ABERTA, k);
  }
  _empurra(p, J, dt) { // último instante no chão: o calcanhar sobe e ele empurra com a ponta do pé
    const u = suave(mix(.48, .62, this.cruza), 1, J); if (u <= 0) return; for (const s of LADOS) { const e = this.pe[s], P = p.pe[s]; const pisa = this.andando ? e.chao : !e.passo; if (e.empJ !== this.pulo) { e.empJ = this.pulo; e.emp = 0; } if (!pisa && !e.emp) continue; if (!e.emp) { e.bx = e.x; e.bz = e.z; e.ba = e.ang; } if (!this.andando) { e.x = e.bx; e.z = e.bz; e.ang = e.ba; } e.emp = min(u, e.emp + dt / .055); const a = min(e.ang, mix(e.ang, mix(-54, -42, this.cruza), e.emp)); rolar(e.ang, _r); const d0 = _r.dz; rolar(a, _r); const vi = volta(e.vira - this.vira), dz = _r.dz - d0; e.ang = a; e.y = _r.y; e.ponta = _r.ponta; e.x += sin(e.vira) * dz; e.z += cos(e.vira) * dz; this._local(e.x, e.z, _h); P.p.set(_h.x, e.y + e.g - this.pos.y, _h.z); giro(0, vi / G, 0, P.r).multiply(giro(-a, 0, 0, _q)); this._inclinaPe(e, P); P.ponta = -e.ponta * G; }
  }
  _pesNoAr(p, w, trav, apoio, c, v, dt) {
    if (this.pulo.janela) return this._pesNaJanela(p, this.pulo); const q = this.pulo, u = q.u, cor = q.corre * suave(.8, 3, v) * max(0, this.cR), lid = q.lider || 'E', b = mix(suave(.50, .97, u), suave(.54, 1, u), cor), ladeado = this.cruza, solto = clamp((u - .25) / .4), gm = this.marcha;
    if (q.E.z0 === undefined) { const e = this._local(q.E.x, q.E.z, {}).z > this._local(q.D.x, q.D.z, {}).z; q.E.z0 = e; q.D.z0 = !e; } // qual pé está na frente (de lado, eles descruzam com espaço entre um e outro)
    for (const s of LADOS) {
      const e = this.pe[s], k = s === 'E' ? 1 : -1, P = p.pe[s], o = q[s]; if (o.fr === undefined) o.fr = this.cruza > .4 ? 1 : 0; const fr = o.fr ? o.z0 : s === lid, a = mix(q.queda ? suave(0, .34, u) : fr ? suave(0, mix(.27, .20, cor), u) : suave(.05, .44, u), suave(0, .34, u), ladeado), sobeJ = fr && !q.queda ? cor * (1 - suave(.12, .46, u)) : 0; let x, y, z, /* a perna que puxa sobe já na saída; a que empurrou fica esticada para trás e só depois recolhe */ an, vi = volta(o.vira - this.vira), pt = o.ponta;
      if (o.lx === undefined) { this._local(o.x, o.z, _h); x = _h.x; z = _h.z; y = o.y + o.g - this.pos.y; } else { x = o.lx; z = o.lz; y = o.y + o.g - o.y0; } an = o.ang; // de onde ele saiu: o pé que estava no chão fica lá até a perna esticar
      const tx = k * mix(fr ? .105 : .120, .095, cor), ty = sobeJ * .13 + (q.queda ? .55 : 1) * mix(mix(fr ? .500 : .215, fr ? .300 : .235, ladeado), fr ? .270 : .170 + .03 * solto, cor), tz = mix(mix(fr ? .285 : -.130, fr ? .035 : -.150, ladeado), fr ? .010 + .05 * solto : -.400 + .05 * solto, cor) + sobeJ * .22, ta = mix(fr ? -20 : -52, fr ? -34 : -62, cor) + sobeJ * 16; // parado: um joelho lá em cima e a outra perna solta; correndo: as duas vão para trás; correndo de lado: mais baixo, para uma não cruzar a outra
      this._casa(s, _c); const cx = _c.x, cz = _c.z, cv = _c.vira, ca = -20; rolar(ca, _r); const cy = _r.y; const i = this._ideal(s, this.fase, w, trav, apoio, c, v), lx = mix(cx, i.X + i.rz * i.sq, gm), lz = mix(cz, i.Z + i.rz * i.cq, gm), ly = mix(cy, i.y, gm), la = mix(ca, i.a, gm), lv = mix(cv, i.vi, gm); // onde ele vai pisar
      const cz2 = this.cruza, az = mix(a, suave(.20, .58, u), cz2), sep = cz2 * sin(PI * clamp(u / .55)) * (o.z0 ? .11 : -.17); x = mix(mix(x, tx, mix(a, suave(0, .34, u), cz2)), lx, b); y = mix(mix(y, ty, a), ly, b); z = mix(mix(z, tz, az), lz, b) + sep; an = mix(mix(an, ta, a), la, b); vi = mix(mix(vi, k * 6 * G, a), lv, b); pt = mix(mix(pt, 8, a), mix(_r.ponta, i.pt, gm), b);
      if (this.mundo.S.length) { this._mundo(x, z, _h); this._foraDaParede(_h, this.pos.y + max(.34, y - TORN), this.pos.y + .9); this._local(_h.x, _h.z, _a); x = _a.x; z = _a.z; const h = max(this.mundo.chao(_h.x, _h.z, this.pos.y + .34, .05, true), this.mundo.chao(_h.x + this.vel.x * .09, _h.z + this.vel.z * .09, this.pos.y + .34, .05, true)), sobe = max(0, h - this.pos.y + TORN * .9 - y); if (o.sobe === undefined) o.sobe = 0; o.sobe += (sobe - o.sobe) * exp(dt, sobe > o.sobe ? .030 : .055); y += o.sobe; e.gx *= .9; e.gz *= .9; } // passando por cima, o pé não entra no bloco
      P.p.set(x, y, z); giro(0, vi / G, 0, P.r).multiply(giro(-an, 0, 0, _q)); P.ponta = -pt * G; P.polo.set(sin(vi * .8) + k * .10, 0, 1);
      this._mundo(x, z, _h); e.x = _h.x; e.z = _h.z; e.y = y; e.g = this.pos.y; e.gv = 0; e.fixo = false; e.ang = an; e.ponta = pt; e.vira = this.vira + vi; e.chao = false; e.solto = false;
    }
    if (this.desce > .04) { this.desce *= Math.exp(-dt / .05); p.quadP.y -= this.desce; } else this.desce = 0; // saiu da beirada com o quadril baixo: volta aos poucos
  }
  _pousa(q) {
    const and = this.andando, reto = and && this.marcha > .8 && q.u > .9, forca = clamp((q.cai ?? PULO.v0) / PULO.v0, .3, 1.7); this.saida = reto ? 1 : 0; this.assenta = 0; q.reto = reto; if (reto) q.acerta = true; if (!reto && !and) this.marcha *= .5;
    for (const s of LADOS) { const e = this.pe[s]; e.passo = null; e.livre = false; e.solto = false; e.prog = 1; e.g = this.pos.y; e.fixo = false; e.dx = e.dz = e.dv = e.d0x = e.d0z = e.d0v = 0; e.chao = false; e.sx = e.x; e.sz = e.z; e.sy = e.y; e.sa = e.ang; e.sv = e.vira; }
    this.baque.empurra(-PULO.v0 * forca * mix(13.5, 7.5, q.corre * (and ? 1 : .3))); this.baqueF = mix(2.3, 3.2, and ? q.corre : 0); this.baqueT = .9; for (const s of LADOS) this.aoPisar?.(s, 3, 0);
  }

  // ---------- soco: com as mãos vazias o botão de atirar bate, um braço de cada vez ----------
  _soca(dt, cmd) {
    const S = this.socos, F = this.ficha.soco, pode = !this.alvo && !this.atual && !this.gesto && !this.cura && !this.danca && !this.naJanela && !this.ceu && !this.caidoQ && !this.deitaQ && this.bruco < .3; this.socoT += dt;
    for (const s of LADOS) if (S[s] < 1) { const a = S[s]; S[s] += dt / SOCO.dura; if (a < SOCO.bate && S[s] >= SOCO.bate) this.aoAtirar?.('soco'); if (!pode) S[s] = max(S[s], .5); }
    if (pode && (cmd.tiro || this.fila) && this.socoT >= F.cad) { const s = this.socoS = this.socoT > .9 || this.socoS === 'D' ? 'E' : 'D'; this.fila = false; this.socoT = 0; S[s] = 0; this.tiros++; }
    this.socoK = clamp(this.socoK + (pode && this.socoT < SOCO.guarda ? dt / .07 : -dt / (pode ? .30 : .12)));
  }
  _corpoSoco(p) { let vira = 0, vai = 0; for (const s of LADOS) { const e = forcaSoco(this.socos[s]); vira += (s === 'D' ? 30 : -22) * e; vai += e; } const k = suave(0, 1, this.socoK); this.socoV = vira; p.peitoR.multiply(giro(7 * k + 5 * vai, vira, 0, _q)); p.cabR.multiply(giro(-5 * k - 2 * vai, -vira * .72, 0, _q)); p.quadP.z += .025 * vai; return k; }
  _maosSoco(p, k) { // guarda na altura do queixo; quem bate estica o braço para a frente dele, sem importar para onde o peito virou
    const { corpo } = this, iq = _q4.copy(p.peitoR).invert(), sobe = clamp(this.miraV || 0, -30, 30) * G;
    for (const s of LADOS) { const m = p.mao[s], l = s === 'E' ? 1 : -1, e = forcaSoco(this.socos[s]);
      _y.set(l * OMBRO.x, OMBRO.y, OMBRO.z).applyQuaternion(p.peitoR); _y.x = _y.x * .22; _y.y += .055 + sin(sobe) * .45; _y.z += .520 * cos(sobe); _y.applyQuaternion(iq); // onde o soco chega
      _x.set(l * .105, .175 + .035 * this.p1, .235 + .05 * this.p1); _x.lerp(_y, e); m.p.lerp(_x, k); // guarda
      _v.set(-l * .30, .82, .46).lerp(_z.set(0, sin(sobe), cos(sobe)).applyQuaternion(iq), e).normalize(); _w.set(-l * .92, 0, -.30).lerp(_z.set(-l * .25, -1, 0), e); corpo.maoGiro(s, _v, _w.normalize(), _q3); m.r.slerp(_q3, k);
      m.polo.normalize().lerp(_v.set(l * mix(.55, .95, e), mix(-1, -.55, e), mix(-.05, -.25, e)), k); _dedos(p.dedos[s], PUNHO, k); p.ombro[s].frente += 14 * e * k; p.ombro[s].sobe += (3 + 5 * e) * k; }
  }
  // ---------- mira e tiro ----------
  // cmd.mira: botão de mirar ligado; cmd.tiro: dedo no gatilho; cmd.alvo: ponto do mundo no meio da mira; cmd.olhaMira: para onde a câmera olha
  _gatilho(dt, cmd) {
    if (this.alvo !== 'gelo') this.gTiros = this.gMais = 0; if (cmd.tiro && !this.dedo) { if (this.alvo === 'gelo' && !this.remoto) this.gTiros = min(4, this.gTiros + 1); else { this.fila = true; if (!this.alvo && (this.cura || this.danca)) this.usar(this.antes || 'fuzil'); } } this.dedo = !!cmd.tiro; this._soca(dt, cmd); if (!this.alvo) this.fila = false;
    const pode = !!this.atual && !this.gesto && this.alvo === this.atual && !this.naJanela, corta = this.atual === 'faca', gelo = this.atual === 'gelo', F = this.ficha[this.atual]; this.tiroT += dt; if (this.jogou > 0) this.jogou -= dt;
    if (this.recarga) { const r = this.recarga, a = r.t; if (!pode || r.qual !== this.atual) this.recarga = null; else { r.t += dt / r.dur; this.fila = false; if (a < .28 && r.t >= .28) this.aoRecarregar?.(1); if (a < .76 && r.t >= .76) { this.aoRecarregar?.(2); { const tem = this.carga[r.qual] ?? F.pente; this.carga[r.qual] = this.reserva && !this.remoto ? tem + this.reserva(r.qual, F.pente - tem) : F.pente; } } if (r.t >= 1) this.recarga = null; } }
    const tem = !F?.pente || this.remoto || (this.carga[this.atual] ?? F.pente) > 0; if (pode && !tem && !this.recarga && !this.recMao && ((this.vazia += dt) > .28 || this.fila)) { this.vazia = 0; this.recarregar(); } if (tem) this.vazia = 0;
    this.querMira = pode && !corta && !gelo && !this.recarga && !!(cmd.mira || cmd.tiro || this.fila || this.rajada > 0 || this.tiroT < .75);
    this.mira = clamp(this.mira + (this.querMira ? dt / .12 : -dt / (pode ? .30 : .14))); this.miraS = suave(0, 1, this.mira);
    if (cmd.alvo) { // para onde o cano aponta, visto do peito
      const y = this.pos.y + mix(mix(1.44, .98, this.agacha), .38, this.bruco), dx = cmd.alvo.x - this.pos.x, dz = cmd.alvo.z - this.pos.z, sobe = clamp(atan2(cmd.alvo.y - y, hypot(dx, dz)) / G, -52, 52), lado = clamp(volta(atan2(dx, dz) - this.vira) / G, -45, 45), k = this.mira < .05 ? 1 : exp(dt, .025); this.miraV += (sobe - this.miraV) * k; this.miraH += (lado - this.miraH) * k; }
    // jeito de atirar: 'um' = um tiro por toque; 'tres' = três seguidos e uma pausa; o resto é automático
    const um = F?.modo === 'um', tres = F?.modo === 'tres'; if (tres && this.rajada <= 0 && (cmd.tiro || this.fila) && this.tiroT >= F.pausa) { this.rajada = 3; this.fila = false; } if (!pode) this.rajada = 0;
    if (this.querMira && tem && this.mira > .96 && (tres ? this.rajada > 0 : um ? this.fila : cmd.tiro || this.fila) && this.tiroT >= F.cad) { this.tiroT = this.tiroT - F.cad < dt ? this.tiroT - F.cad : 0; /* o que sobrou conta para o próximo: a mesma rapidez em tela de 60 ou de 240 Hz */ this.fila = false; this.tiros++; if (tres) this.rajada--; if (F.pente && !this.remoto) this.carga[this.atual] = (this.carga[this.atual] ?? F.pente) - 1; this.coice.empurra(F.tranco); this.aoAtirar?.(this.atual); }
    if (pode && corta && (cmd.tiro || this.fila) && this.tiroT >= F.cad) { this.tiroT = 0; this.fila = false; this.tiros++; this.golpe = { t: 0, dur: min(.55, F.cad * .92), foi: false }; }
    if (pode && gelo && (this.fila || this.gTiros) && !this.golpe && !this.remoto && this.naoDa?.()) { this.fila = false; this.gTiros = 0; } // longe demais: continua na mão
    if (pode && gelo && (this.fila || this.gTiros) && !this.golpe) { this.tiroT = 0; this.fila = false; this.gTiros = max(0, this.gTiros - 1); this.tiros++; this.golpe = { t: 0, dur: LEVAR.joga, foi: false, gelo: true }; } // um toque no atirar joga
    if (this.golpe?.gelo) { const g = this.golpe; g.t += dt / g.dur; if (!g.foi && g.t > LEVAR.solta) { g.foi = true; this.tGelo = performance.now(); this.aoAtirar?.('gelo'); } if (g.t >= 1) { this.golpe = null; this.atual = ''; if (this.remoto) this.jogou = .14; if (this.alvo === 'gelo') { const mais = !this.remoto && (this.geloFica?.() || this.gMais > 0 && this.temGelo?.() && this.gMais--); this.alvo = this.remoto ? '' : mais ? 'gelo' : this.antes; if (!mais) { this.voltando = true; if (this.gTiros) this.fila = true; } } } } // geloFica(): continua com outro gelo na mão em vez de voltar para a arma // mão vazia: já puxa a arma
    else if (this.golpe) { const g = this.golpe; g.t += dt / g.dur; if (!g.foi && g.t > .38) { g.foi = true; if (corta) this.aoAtirar?.('faca'); } if (g.t >= 1 || !corta || this.gesto) this.golpe = null; } // acerta no meio do movimento, não quando aperta
    this.tranco = clamp(this.coice.passo(0, dt), -.5, 1.7);
  }
  // parado, a cabeça vira para onde ele está olhando (e o peito ajuda um pouco); se é atrás dele, ela volta para a frente
  _olhar(p, cmd, gm, ar, dt) {
    const q = cmd.olha === undefined ? 0 : volta(cmd.olha - this.vira) / G, k = (ar ? 0 : 1 - gm) * (this.gesto ? 0 : 1) * (1 - suave(105, 145, abs(q))), e = exp(dt, .075);
    this.olhaH = (this.olhaH || 0) + (clamp(q, -66, 66) * k - (this.olhaH || 0)) * e; this.olhaV = (this.olhaV || 0) + ((cmd.alvo ? clamp(this.miraV * .85, -32, 32) : 0) * k - (this.olhaV || 0)) * e;
    if (abs(this.olhaH) + abs(this.olhaV) < .05) return; p.peitoR.premultiply(giro(-this.olhaV * .12, this.olhaH * .24, 0, _q)); p.cabR.premultiply(giro(0, this.olhaH, 0, _q)).multiply(giro(-this.olhaV, 0, 0, _q));
  }
  // corpo virado de lado para o fuzil (coronha no ombro) ou de frente para a pistola; o tronco divide a subida da mira com os braços
  _mirar(p, c, gm) {
    const m = this.miraS, f = this.atual !== 'pistola', t = this.tranco, v = this.miraV, h = this.miraH;
    giro(mix(f ? 12 : 6, 15, c) - v * .52 - t * (f ? 2.4 : 2.0), (f ? -37 : -4) + h * .8 - t * (f ? 2.2 : .4), 0, _q); p.peitoR.slerp(_q, m * .88);
    p.quadR.multiply(giro(-v * .10 * m - t * .5, ((f ? -15 : 0) * (1 - gm) + h * .3) * m, 0, _q)); p.quadP.y -= m * (1 - c) * .022; p.quadP.z += m * .012 - t * .005;
    p.cabR.slerp(giro(-v * .88 + (f ? 15 : 6) - t * 1.6, h + (f ? -3 : 0), f ? 11 : 0, _q), m * .95);
    for (const s of LADOS) { p.ombro[s].sobe += m * (f ? (s === 'D' ? 5 : 2) : 3); p.ombro[s].frente += m * (f ? (s === 'D' ? -4 : 12) : 10); }
  }
  // primeira pessoa: this.primeira = { k: quanto já entrou (0 a 1), giroX, giroY: para onde a câmera olha, perto: mira fechada }
  get p1() { return this.primeira?.k || 0; }
  _olhos(c, gm, v) { // de onde ele vê: não balança com a cabeça de verdade, senão enjoa; só um passinho leve
    const q = this.primeira, an = q.giroY + PI, passo = q.calmo ? 0 : cos(DOISPI * 2 * (this.fase - .16)) * .009 * gm * min(1, v / 4) * (1 - q.perto);
    this.olho.set(this.pos.x + sin(an) * .10, this.pos.y + mix(mix(1.62, 1.10, c), .46, this.bruco) + passo, this.pos.z + cos(an) * .10);
  }
  _girarOlhar() { const q = this.primeira; dirDe(volta(q.giroY + PI - this.vira) / G, -q.giroX / G, _d2); return giroCano(_d2, 0, _qo); }
  // o tronco (que nem aparece) acompanha os olhos inteiro, para baixo e para cima; senão o ombro cortado entra na tela
  _peitoNoOlhar(p) { const f = this.atual === 'fuzil', c = this.atual === 'faca'; p.peitoR.slerp(giro(f ? 12 : 6, f ? -37 : c ? 0 : -4, 0, _q).premultiply(this._girarOlhar()), this.p1); }
  _ombrosNoOlhar(p) { this._peito(p); _w.copy(this.olho).sub(this.pos).applyAxisAngle(_cima, -this.vira).add(_v.set(0, -.315, -.075).applyQuaternion(this._girarOlhar())).sub(this.peitoP); p.quadP.addScaledVector(_w, this.p1); }
  _armaDoOlho(p, qual, cor, g) { // a arma fica presa no olhar, embaixo e à direita; com a mira fechada ela vai para o meio
    const q = this.primeira, k = q.k, u = this[qual === 'fuzil' ? 'arma' : qual].userData.mira || {}, F = VISTA[qual], t = max(0, this.tranco), a = q.perto * q.perto * (3 - 2 * q.perto), solta = (1 - max(this.miraS, a)), corre = cor * solta, s1 = sin(DOISPI * (this.fase - .02)), c2 = cos(DOISPI * 2 * (this.fase - .16)), bal = q.calmo ? 0 : corre;
    const r = this.recarga && !g ? suave(0, .14, this.recarga.t) * (1 - suave(.84, 1, this.recarga.t)) : 0, bate = this.recarga ? sin(PI * clamp((this.recarga.t - .70) / .12)) : 0, an = q.giroY + PI, cx = cos(q.giroX);
    _w.set(sin(an) * cx, -sin(q.giroX), cos(an) * cx); const livre = this.mundo.raio(this.olho, _w, .9, .01, true); this.encosta += (min(.26, max(0, .86 - livre)) - this.encosta) * .25; // perto da parede ele recolhe a arma
    const x = mix(F[0] * (q.lado || 1) - .012 * s1 * bal - .02 * r, 0, a), y = mix(F[1] - .030 * corre + .010 * c2 * bal + .035 * r + .015 * bate, -(u.y || 0), a), z = mix(F[2] - .03 * corre, (u.recuo || .42) - (u.z || 0), a) - .030 * t - this.encosta * (1 - a);
    const iq = _q3.copy(p.peitoR).invert(), yaw = volta(an - this.vira) / G; dirDe(yaw + (F[3] + 20 * corre) * (1 - a) + 7 * r, -q.giroX / G + (F[4] - 9 * corre) * (1 - a) + t * F[6] + 9 * r + 3 * bate, _d2); giroCano(_d2, F[5] * (1 - a) - 22 * r, _q4);
    this._girarOlhar(); _v.set(-x, y, z).applyQuaternion(_qo); _w.copy(this.olho).sub(this.pos).applyAxisAngle(_cima, -this.vira); _v.add(_w).sub(this.peitoP).applyQuaternion(iq); _q4.premultiply(iq);
    _ap.lerp(_v, k); _aq.slerp(_q4, k); const e = qual === 'pistola' ? MIRA.P : MIRA.F; _pd.normalize().lerp(_v.copy(qual === 'faca' ? COTOVELO : e.D).applyQuaternion(_qo).applyQuaternion(iq), k); _pe.normalize().lerp(_v.copy(e.E).applyQuaternion(_qo).applyQuaternion(iq), k);
  }
  _armaMirando(p, m) { // leva a arma do jeito de segurar para a linha da mira (tudo em relação ao peito)
    const f = this.atual !== 'pistola', t = this.tranco, iq = _q3.copy(p.peitoR).invert(); dirDe(this.miraH, this.miraV + t * (f ? 1.5 : 8.5), _d2); giroCano(_d2, 0, _q4).premultiply(iq); _d2.applyQuaternion(iq);
    if (f) _v.set(0, .004, -.290).applyQuaternion(_q4).negate().add(MIRA.coronha).addScaledVector(_d2, -.020 * t); else _v.set(0, .110, 0).applyQuaternion(_q4).add(MIRA.pist).addScaledVector(_d2, MIRA.dist - .030 * t);
    _ap.lerp(_v, m); _aq.slerp(_q4, m); const a = f ? MIRA.F : MIRA.P; _pd.normalize().lerp(_v.copy(a.D).applyQuaternion(iq), m); _pe.normalize().lerp(_v.copy(a.E).applyQuaternion(iq), m);
  }

  // ---------- parado: respira, balança o peso e olha em volta ----------
  _parado(p, c, dt) {
    const t = this.t, r = sin(t * DOISPI / 3.7), r2 = sin(t * DOISPI / 3.7 - .7), l = sin(t * DOISPI / 8.3), arm = this.pesoArma;
    const a = suave(0, 1, c), y = mix(-.017, -.470, a);
    p.quadP.set(mix(-.010 + l * .011, .012 + l * .004, a), ALT_QUADRIL + y + r * mix(.0022, .0015, a), mix(-.004, -.062, a));
    giro(mix(1.5, 17, a), mix(-3 - arm * 7, -12 - arm * 5, a) + l * 1.2, mix(l * 1.3 - .6, -2, a), p.quadR);
    giro(mix(2.5, 29, a) + r * -1.0 + arm * 1.5, mix(-2 - arm * 12, -7 - arm * 13, a) + l * -.8, mix(l * -.9, 1, a), p.peitoR);
    const olha = sin(t * .41) * sin(t * .23 + 1) * 7; giro(mix(1, 3, a) + r2 * .6 + arm * 2, olha * (1 - arm * .5), l * -.7, p.cabR);
    p.ombro.E.sobe = p.ombro.D.sobe = r * 1.3; p.ombro.E.frente = p.ombro.D.frente = 0;
    this.br = this.br || { E: {}, D: {} };
    // braços soltos: [frente, lado, cotovelo, gira p/ dentro, vira a palma, punho]
    const e = [mix(3, 46, a) + r * .8, mix(8, 13, a), mix(15, 58, a) + r2 * 1.2, mix(16, 34, a), mix(26, 58, a), mix(4, -6, a)], d = [mix(-1, 34, a) + r * .7, mix(9, 22, a), mix(18, 44, a) + r2 * 1.2, mix(17, 22, a), mix(28, 60, a), mix(5, -4, a)];
    this._solto('E', e, p); this._solto('D', d, p);
    if (a > .4) { // agachado: antebraço esquerdo descansa na coxa, mão por cima do joelho
      const k = suave(.4, 1, a) * (1 - arm); this._peito(p); const m = p.mao.E, iq = _q3.copy(p.peitoR).invert();
      this.corpo.maoGiro('E', _v.set(-.22, -.42, .88), _w.set(-.10, -.90, -.42), _q4); m.r.slerp(_q4.premultiply(iq), k);
      m.p.lerp(_v.set(.172, .588 + r * .002, .300).sub(this.peitoP).applyQuaternion(iq), k); m.polo.lerp(_v.set(.75, -.35, -.55).applyQuaternion(iq), k);
    }
    const F = [22, 28, 34, 38, 14]; for (const s of LADOS) for (let i = 0; i < 5; i++) p.dedos[s][i] = F[i] + r * 1.5;
  }

  // ---------- andando ----------
  _andando(p, w, trav) {
    let y = 0, x = 0, qi = 0, qv = 0, qt = 0, pi = 0, pv = 0, ptb = 0, ci = 0, pende = 0, zq = 0; const f = this.fase, pv0 = this.perna / G * gmLado(this.perna), b = _bAnda, D = _dAnda; b.E.fill(0); b.D.fill(0); D.fill(0);
    for (const n of NOMES) {
      const k = w[n]; if (k <= .0001) continue; const m = MARCHAS[n], q = m.quad(f), r = min(1, trav / m.passada), meio = m.quad(m.apoio * .5)[0], P = m.peito, B = m.braco;
      const c1 = cos(DOISPI * (f - P.atraso)), c2 = cos(DOISPI * 2 * (f - m.apoio * .45)); const base = n === 'andar' ? -.018 : n === 'correr' ? -.045 : m.quad(.31)[0];
      y += k * mix(base, q[0], r); x += k * q[1] * r; qv += k * q[2] * r; qt += k * q[3] * r; qi += k * (q[4] - P.pende * .55 * (1 - this.cR)); pi += k * (P.inc - P.pende * (1 - this.cR) + P.osc * c2 * r); pende += k * P.pende * this.sR; zq += k * ((P.avanca || 0) * this.cR + (P.surto || 0) * sin(DOISPI * 2 * (f - .02))) * r; pv += k * P.vira * c1 * r; ptb -= k * P.tomba * sin(DOISPI * (f - .03)) * r; ci += k * m.cab.inc;
      for (const s of LADOS) { const co = cos(DOISPI * (f - B.atraso - (s === 'E' ? .5 : 0))), co2 = cos(DOISPI * (f - B.atraso - .07 - (s === 'E' ? .5 : 0))), o = b[s]; o[0] += k * (B.a + B.A * co * r * (1 - .6 * this.cruza)); o[1] += k * (B.b + 5 * this.cruza + (co < 0 ? -co * 2.5 : 0) * r); o[2] += k * (B.e + B.E * co2 * r); o[3] += k * (B.r + (B.R || 7) * co * r); o[4] += k * B.pr; o[5] += k * (3 + 5 * co2 * r); o[6] += k * P.ombro * co * r; }
      for (let i = 0; i < 5; i++) D[i] += k * m.dedos[i];
    }
    const arm = this.pesoArma; pv *= 1 - arm * .25;
    { const z = this.cruza; y -= z * (.040 * (w.andar + w.correr) + .02 * w.correr); x *= 1 - .8 * z; qt *= 1 - .7 * z; qv *= 1 - .6 * z; } // de lado: joelhos mais dobrados e quadril mais quieto
    p.quadP.set(x, ALT_QUADRIL + y, zq); 
    { // de lado, na hora de cruzar, o quadril gira e leva a perna de trás para trás: uma nunca passa por dentro da outra
      let ap = 0; for (const n of NOMES) ap += w[n] * MARCHAS[n].apoio; const fT = f + (this.ladoS > 0 ? .5 : 0) - (this.sentido > 0 ? 0 : ap), alvo = -this.ladoS * this.cruza * cruzaDe('q', this.agacha, this.rapidez) * (.42 + .58 * cos(DOISPI * fT)); this.giraQ = this.giraQ === undefined ? alvo : this.giraQ + (alvo - this.giraQ) * .30; qv += this.giraQ; }
    qv += pv0; pv += pv0 * .16; giro(qi, qv, qt - pende * .35, p.quadR); giro(pi, pv - arm * 9 * (1 - w.correr - w.correrAgachado), ptb - pende * .6, p.peitoR); giro(ci - (qi - 9) * .15 * (w.correr + w.correrAgachado), pv * .12, ptb * .3, p.cabR);
    for (const s of LADOS) { p.ombro[s].sobe = (w.correr + w.correrAgachado) * 2; p.ombro[s].frente = b[s][6] * (1 - arm * .8); this._solto(s, b[s], p); for (let i = 0; i < 5; i++) p.dedos[s][i] = D[i]; }
  }

  // braço livre por ângulos, em relação ao peito
  _solto(s, [a, b, e, r, pr, pu], p) {
    const k = s === 'E' ? 1 : -1, A = a * G, B = b * G, E = e * G, R = r * G, sa = sin(A), ca = cos(A), sb = sin(B), cb = cos(B), { L1, L2 } = this.corpo.braco[s], m = p.mao[s];
    const u = _u.set(sb, -cb * ca, cb * sa), q0 = _v.set(0, sa, ca), md = _w.crossVectors(u, q0), q = _x.copy(q0).multiplyScalar(cos(R)).addScaledVector(md, sin(R)), n = _y.copy(md).multiplyScalar(cos(R)).addScaledVector(q0, -sin(R));
    const f = _z.copy(u).multiplyScalar(cos(E)).addScaledVector(q, sin(E)); n.applyAxisAngle(f, pr * G);
    m.p.copy(OMBRO).addScaledVector(u, L1).addScaledVector(f, L2); m.polo.copy(q).negate();
    const d = _d.copy(f).multiplyScalar(cos(pu * G)).addScaledVector(n, sin(pu * G)); n.multiplyScalar(cos(pu * G)).addScaledVector(f, -sin(pu * G));
    if (k < 0) { m.p.x *= -1; m.polo.x *= -1; d.x *= -1; n.x *= -1; }
    this.corpo.maoGiro(s, d, n, m.r); // guardado em relação ao peito; vira espaço do boneco em _bracos
  }

  // onde o pé deveria estar neste ponto da passada
  _ideal(s, fase, w, trav, apoio, c, v) {
      const k = s === 'E' ? 1 : -1;
      const f = (fase + (s === 'E' ? 0 : .5)) % 1, chao = f < apoio, t = chao ? f / apoio : (f - apoio) / (1 - apoio); let z = 0, y = 0, a = 0, pt = 0, lg = 0, fo = 0;
      for (const n of NOMES) if (w[n] > .0001) { const m = MARCHAS[n]; pePasso(m, chao, t, trav, _p, (1 - .25 * this.tras) * (1 - .45 * this.cruza), .05 * this.tras * min(1, trav / .4) * (1 - this.cruza) + this.cruza * (trav * .5 - m.f0 * clamp(trav / m.passada, 0, 1.25))); z += w[n] * _p.z; y += w[n] * _p.y; a += w[n] * _p.ang; pt += w[n] * _p.ponta; lg += w[n] * m.larg; fo += w[n] * m.fora; }
      const pr = this.perna, sq = sin(pr), cq = cos(pr), se = sin(this.eixo), ce = cos(this.eixo), rz = _rz(a), an = z - rz, cz = this.cruza, lx = k * mix(lg, cruzaDe('l', c, v), cz), sobra = .55 * trav * abs(ce), cf = cruzaDe('f', c, v) + sobra * .5, ct = cruzaDe('t', c, v) + sobra, abre = cz * ((cf - ct) / 2 + k * this.ladoS * (cf + ct) / 2),
        X = lx * cq + an * se, Z = -lx * sq + an * ce + abre; // de lado as pernas cruzam: o pé do rumo abre pela frente e o outro passa por trás dele
      return { X: X + 0, Z, y, a, pt, chao, rz, sq, cq, pr, fo, vi: pr + k * fo * G };
  }

  // ---------- pés: travam no chão enquanto apoiam ----------
  _pes(dt, p, w, trav, apoio, c, v) {
    if (this.andando) this.freou = false; if (this.andando) this.saida = min(1, (this.saida ?? 1) + dt / .20); else this.assenta = (this.assenta ?? 1) + dt;
    for (const s of LADOS) {
      const e = this.pe[s], k = s === 'E' ? 1 : -1, P = p.pe[s];
      if (this.andando) {
        const { X, Z, y: y0, a: a0, pt, chao, rz, sq, cq, pr, fo } = this._ideal(s, this.fase, w, trav, apoio, c, v); let y = y0, a = a0;
        this._mundo(X + rz * sq, Z + rz * cq, _h); const hv = this.vira + pr + k * fo * G;
        e.cai = null; if (!chao && this.mundo.S.length) { const f = (this.fase + (s === 'E' ? 0 : .5)) % 1, u = (f - apoio) / (1 - apoio), falta = (1 - (e.u = this.sentido > 0 ? u : 1 - u)) / max(.1, this.noAr), i = this._ideal(s, (this.sentido > 0 ? 0 : apoio - 1e-4) + (s === 'E' ? 0 : .5), w, trav, apoio, c, v); e.cai = _cai[s]; this._mundo(i.X, i.Z, e.cai); e.cai.x += this.vel.x * falta; e.cai.z += this.vel.z * falta; const cv = cos(this.vira + i.vi), sv = sin(this.vira + i.vi); e.ax = e.az = 0; if (e.u < .3) e.meta = null; else { if (e.meta == null) e.meta = this.mundo.degrau(e.cai.x + sv * .035, e.cai.z + cv * .035, this.solo) || null; const m = e.meta; if (m && abs(m.x ? sv : cv) > .7) { if (m.x) e.ax = clamp(m.m - sv * .035 - e.cai.x, -.16, .16); else e.az = clamp(m.m - cv * .035 - e.cai.z, -.16, .16); } } e.cai.x += e.ax; e.cai.z += e.az; } // onde este pé vai pisar
        if (chao && !e.solto) { // o desvio entre o passo ideal e onde o pé pisou de verdade fica congelado no chão
          this._mundo(X, Z, _a); if (!e.chao) { e.chao = true; e.px = _a.x + e.dx; e.pz = _a.z + e.dz; e.pv = hv + e.dv; this.aoPisar?.(s, v, c); }
          e.dx = e.px - _a.x; e.dz = e.pz - _a.z; e.dv = volta(e.pv - hv); if (hypot(e.dx, e.dz) > .18 || abs(e.dv) > .75 || this.corpo.P[NM[s].coxa].distanceTo(_d.set(this._local(e.px, e.pz, _b).x, .09 + e.g - this.pos.y, _b.z)) > this.corpo.pernaMax * 1.10) { e.solto = true; e.chao = false; }
          e.d0x = e.dx; e.d0z = e.dz; e.d0v = e.dv; e.salto = 0;
        } else if (chao) { // ficou longe demais (curva fechada): em vez de arrastar, levanta e pisa de novo no lugar certo
          const q = Math.exp(-dt / .050); e.dx *= q; e.dz *= q; e.dv *= q; const l = hypot(e.dx, e.dz); e.salto += (min(.075, l * .55) - e.salto) * exp(dt, .025); y += e.salto; a = mix(a, min(a, -14), min(1, l / .1)); if (l < .012 && abs(e.dv) < .08) e.solto = false; e.d0x = e.dx; e.d0z = e.dz; e.d0v = e.dv;
        } else { if (e.chao || e.prog === undefined) e.prog = 0; e.chao = false; e.solto = false; e.prog += dt * this.noAr; const q = 1 - suave(0, .62, e.prog); const ajeita = e.cai ? suave(.3, .92, e.u) : 0; e.dx = e.d0x * q + ajeita * (e.ax || 0); e.dz = e.d0z * q + ajeita * (e.az || 0); e.dv = e.d0v * q; }
        const q = suave(0, 1, this.saida); if (q < 1) { const lv2 = sin(q * PI) * .02; _h.x = mix(e.sx, _h.x + e.dx, q); _h.z = mix(e.sz, _h.z + e.dz, q); y = mix(e.sy, y, q) + (chao ? 0 : lv2); a = mix(e.sa, a, q); e.x = _h.x; e.z = _h.z; e.vira = e.sv + volta(hv + e.dv - e.sv) * q; }
        else { e.x = _h.x + e.dx; e.z = _h.z + e.dz; e.vira = hv + e.dv; }
        e.y = y; e.ang = a; e.ponta = pt;
      } else { // parado: pé plantado; se ficou longe de casa, dá um passinho
        const o = this.pe[s === 'E' ? 'D' : 'E'], casa = this._casa(s, _c); this._mundo(casa.x, casa.z, _h); const cv = this.vira + casa.vira, d = hypot(_h.x - e.x, _h.z - e.z), dv = abs(volta(cv - e.vira));
        if (!e.passo && (e.livre || ((d > .055 || dv > .42) && !o.passo && !o.livre))) { e.passo = { t: 0, dur: e.livre ? .20 : .27, x: e.x, z: e.z, y: e.y, a: e.ang, pt: e.ponta, v: e.vira, alto: min(.09, .03 + d * .16), ox: 0, oz: 0 }; const L = this.velL, fx = L.x - this.vel.x, fz = L.z - this.vel.z, fl = hypot(fx, fz); if (e.livre && fl > 1.5 && !this.freou) { this.freou = true; const f = min(.24, (fl - 1) * .046) / fl; e.passo.ox = fx * f; e.passo.oz = fz * f; e.passo.dur = .15; e.passo.alto = .035; } e.livre = false; } // freando: o primeiro pé finca lá na frente para segurar o corpo, depois ele se ajeita
        if (e.passo) {
          const q = e.passo; q.t += dt; _h.x += q.ox; _h.z += q.oz; const u = clamp(q.t / q.dur), m = suave(0, 1, u), arco = sin(PI * u) * q.alto; e.x = mix(q.x, _h.x, m); e.z = mix(q.z, _h.z, m); e.vira = q.v + volta(cv - q.v) * m; rolar(casa.ang, _r);
          e.y = mix(q.y, _r.y, m) + arco; e.ang = mix(q.a, casa.ang, m) - sin(PI * u) * 13; e.ponta = mix(q.pt, _r.ponta, m); if (u >= 1) { e.passo = null; e.ang = casa.ang; this.aoPisar?.(s, .6, c); }
        } else { e.ang += (casa.ang - e.ang) * exp(dt, .07); rolar(e.ang, _r); e.y += (_r.y - e.y) * exp(dt, .05); e.ponta = _r.ponta; }
      }
      if (!this.andando) { e.cai = e.passo ? _cai[s] : null; if (e.passo) { this._casa(s, _c); this._mundo(_c.x, _c.z, e.cai); e.u = e.passo.t / e.passo.dur; } } this._piso(e, dt, this.andando ? e.chao : !e.passo); _fp.x = e.x; _fp.z = e.z; this._foraDaParede(_fp, e.g + max(.05, e.y - TORN), e.g + .5); this._local(_fp.x, _fp.z, _h); P.p.set(_h.x, e.y + e.g - this.pos.y, _h.z); if (this.mundo.S.length && P.p.y > .3) { const t = p.quadP.y - .37, f = P.p.y - t + .08; if (f > 0) P.p.y = t - .08 + .08 * (1 - Math.exp(-f / .08)); } const vi = volta(e.vira - this.vira);
      giro(0, vi / G, 0, P.r).multiply(giro(-e.ang, 0, 0, _q)); this._inclinaPe(e, P); P.ponta = -e.ponta * G;
      const ag = c * (1 - this.marcha), ab = mix(mix(.10, .20, c), s === 'E' ? .34 : .46, ag); P.polo.set(sin(vi * .8) + k * ab, 0, 1); // joelho segue a ponta do pé
    }
    // nenhuma perna apoiada pode ficar esticada demais: se precisar, o quadril desce
    let desce = 0; for (const s of LADOS) { const k = s === 'E' ? 1 : -1, q = p.pe[s].p, e = this.pe[s]; if (this.andando ? !e.chao : e.passo) continue; _a.set(.090 * k, -.045, -.002).applyQuaternion(p.quadR).add(p.quadP); const hz = hypot(q.x - _a.x, q.z - _a.z), L = this.corpo.pernaMax * .990, alto = sqrt(max(.01, L * L - hz * hz)); desce = max(desce, _a.y - q.y - alto); }
    this.desce = this.desce || 0; this.desce += (min(desce, this.mundo.S.length ? .36 : .20) - this.desce) * exp(dt, desce > this.desce ? .022 : .11); p.quadP.y -= this.desce;
  }

  // ---------- braços: soltos, segurando a arma ou puxando ela das costas ----------
  _bracos(dt, p, w, gm, c) {
    const { corpo } = this; if (!this.gesto && (this.atual !== this.alvo || this.muda && this.atual === 'fuzil') && !this.golpe?.gelo) /* o arremesso termina antes de trocar */ this.gesto = this.atual ? { tipo: 'guardar', qual: this.atual, t: 0 } : { tipo: 'puxar', qual: this.alvo, t: 0 };
    const g = this.gesto, qual = g ? g.qual : this.atual, fuzil = qual === 'fuzil', corta = qual === 'faca', gelo = qual === 'gelo', M = fuzil ? PUXAR : corta ? PEGAR : gelo ? LEVAR : SACAR; let gt = 0, naMao = !!qual;
    if (g) {
      g.t += dt * PRESSA[qual] * (g.tipo === 'guardar' && this.cura ? PRESSA.cura : g.tipo === 'guardar' && this.alvo ? this.alvo === 'gelo' ? PRESSA.gelo2 : PRESSA.troca : this.voltando && qual !== 'gelo' ? PRESSA.volta : 1); const u = clamp(g.t / (M.dur * (g.tipo === 'puxar' ? 1 : 1.05))); gt = (g.tipo === 'puxar' ? u : 1 - u) * M.dur; naMao = gt > M.pega;
      const o = corta ? puxaCorpo(gt * PUXAR.dur / PEGAR.dur) : (fuzil ? puxaCorpo : sacaCorpo)(gelo ? gt * SACAR.dur / LEVAR.dur : gt), forca = corta ? .6 : fuzil ? .80 - .25 * gm : .85 + .4 * gm; // mais rápido, o corpo balança um pouco menos
      p.peitoR.multiply(giro(o[0] * forca, o[1] * forca, o[2] * forca, _q)); p.cabR.multiply(giro(o[3], o[4], o[5], _q)); p.quadP.y += o[6];
      if (u >= 1) { this.atual = g.tipo === 'puxar' ? qual : ''; this.gesto = null; if (this.atual) this.voltando = false; else if (fuzil) this._mudou(); }
    }
    this.pesoArma += ((fuzil && (!g || g.tipo === 'puxar') ? 1 : 0) - this.pesoArma) * exp(dt, .16); this.naMao = naMao ? qual : '';
    const golpe = corta && !g && this.golpe ? this.golpe.t : -1; if (golpe >= 0) { const q = entreGolpe(golpe); p.peitoR.multiply(giro(4 * q.k, q.vira, 0, _q)); p.cabR.multiply(giro(0, -q.vira * .55, 0, _q)); }
    const joga = gelo && this.golpe?.gelo ? this.golpe.t : -1; if (joga > LEVAR.solta) this.naMao = ''; if (joga >= 0) { const q = entreJoga(joga); p.peitoR.multiply(giro(q.vira > 0 ? q.vira * .45 : q.vira * .18, q.vira, 0, _q)); p.cabR.multiply(giro(0, -q.vira * .7, 0, _q)); }
    const cura = this.cura || this.curaK > .001 ? this._corpoCura(p, dt, qual) : 0; const soco = this.socoK > .001 ? this._corpoSoco(p) : 0; this.folgaF += ((this.naMao === 'fuzil' ? 0 : 1) - this.folgaF) * exp(dt, .06); if (this.p1) this._ombrosNoOlhar(p); this._peito(p); this._desviar(dt, p); // base para levar as mãos do "espaço do peito" para o espaço do boneco
    if (qual) {
      // jeito de segurar agora
      const h = _hold, S = fuzil ? SEGURA : corta ? SEGURA_F : SEGURA_P, F = this.fase, jeito = (n, k) => { const q = S[n]; for (let i = 0; i < 12; i++) h[i] += q[i] * k; }; h.fill(0);
      jeito('parado', (1 - gm) * (1 - c)); jeito('agachado', (1 - gm) * c); for (const n of NOMES) jeito(n, gm * w[n]);
      const cor = gm * (w.correr + w.correrAgachado * .8), and = gm * (w.andar + w.andarAgachado * .6), s1 = sin(DOISPI * (F - .02)), c1 = cos(DOISPI * (F - .05)), c2 = cos(DOISPI * 2 * (F - .16)), rs = sin(this.t * DOISPI / 3.7 - .4);
      h[0] += s1 * .014 * and; h[1] += c2 * -.012 * and + rs * .0025; h[3] += c1 * 5 * and; h[4] += c2 * 3.6 * and + rs * .7; h[5] += s1 * 3 * and; { const S3 = this.solta3, k = 1 - .75 * this.miraS; h[0] += S3.x.v * k; h[1] += S3.y.v * k; h[2] += S3.z.v * k; h[3] += S3.g.v * k; h[4] += (S3.y.v * 170 + S3.z.v * 130) * k; h[5] += S3.x.v * -210 * k; const A = this.armaJ = this.armaJ || new Array(7).fill(0), J = this.pulo && !this.pulo.janela ? this.Jt : 0; if (J > 0 || abs(A[1]) + abs(A[4]) > .001) { const z = puloArma(J), eu = exp(dt, .020), f = (corta || gelo ? .6 : 1) * (1 - .8 * this.miraS) * (g ? .3 : 1), cr = 1 - .65 * (this.pulo?.corre || 0); for (let i = 0; i < 7; i++) A[i] += (z[i] - A[i]) * eu; for (let i = 0; i < 6; i++) h[i] += A[i] * f * cr; h[6] -= A[6] * .5 * f; h[7] += A[6] * .35 * f; h[9] += A[6] * .6 * f; h[10] += A[6] * .35 * f; } } if (fuzil) { h[0] += c1 * .046 * cor; h[1] += c2 * -.032 * cor; h[2] += c1 * .012 * cor; h[3] += c1 * 14 * cor; h[4] += (c1 * -9 + c2 * 5) * cor; h[5] += c1 * 9 * cor; }
      if (this.recarga && !corta) { const k = suave(0, .14, this.recarga.t) * (1 - suave(.84, 1, this.recarga.t)), bate = sin(PI * clamp((this.recarga.t - .70) / .12)); h[1] += (fuzil ? .055 : .040) * k + bate * .022; h[3] -= (fuzil ? 6 : 0) * k; h[4] += ((fuzil ? 16 : 12) - h[4]) * k + bate * 4; h[5] += (fuzil ? -20 : -14) * k; } // recarregando: sobe a arma e vira ela um pouco para ver o pente
      dirDe(h[3], h[4], _d2); giroCano(_d2, h[5], _aq); _ap.set(h[0], h[1], h[2]); _pd.set(h[6], h[7], h[8]); _pe.set(h[9], h[10], h[11]);
      { const m = max(this.miraS, (fuzil || !corta && !gelo) && !g && !this.recarga ? suave(.2, 1, this.bruco) : 0); if (m > 0) this._armaMirando(p, m); } if (this.p1) this._armaDoOlho(p, qual, gm * (w.correr + w.correrAgachado), g);
      if (gelo) this._maosGelo(p, g ? gt : M.dur, (1 - this.p1) * gm * (.35 * (w.andar + w.andarAgachado) + w.correr + w.correrAgachado), joga); else if (corta) this._maosFaca(p, g ? gt : M.dur, (1 - this.p1) * gm * (.35 * (w.andar + w.andarAgachado) + w.correr + w.correrAgachado), golpe); else (fuzil ? this._maosFuzil : this._maosPistola).call(this, p, g ? gt : M.dur, gm * (w.correr + w.correrAgachado) * (1 - max(this.miraS, this.p1)) * (this.recarga ? 1 - suave(0, .10, this.recarga.t) * (1 - suave(.90, 1, this.recarga.t)) : 1)); if (this.recarga && !corta && !gelo && !g) this._maoNoPente(p, fuzil, this.recarga.t);
    }
    if (cura) this._maosCura(p, cura); if (soco) this._maosSoco(p, soco); if (this.pulo?.janela) this._maoNoPeitoril(p, this.pulo);
    for (const s of LADOS) { const m = p.mao[s]; m.p.applyQuaternion(p.peitoR).add(this.peitoP); m.r.premultiply(p.peitoR); m.polo.applyQuaternion(p.peitoR); }
  }
  // o braço solto sente o corpo: se a mão ou o antebraço forem entrar no quadril, na coxa, no coldre ou no peito, desviam por fora
  _desviar(dt, p) {
    const { corpo } = this, { W, P } = corpo, iq = _q3.copy(p.peitoR).invert(), B = this.blocos, loc = (o, v) => o.copy(v).sub(this.peitoP).applyQuaternion(iq);
    P.quadril.copy(p.quadP); W.quadril.copy(p.quadR); let n = 0; const bola = (o, q, x, y, z, a, b, c) => { const k = B[n++]; k.r.set(a, b, c); k.c.set(x, y, z).applyQuaternion(q).add(o); loc(k.c, k.c); k.q.copy(iq).multiply(q); };
    bola(p.quadP, p.quadR, 0, .018, -.004, .152, .104, .110); bola(p.quadP, p.quadR, 0, -.040, -.040, .148, .086, .088); // quadril
    bola(this.peitoP, p.peitoR, 0, .035, .004, .158, .170, .112); bola(this.peitoP, p.peitoR, 0, -.150, .010, .122, .150, .092); // peito e cintura
    for (const s of LADOS) {
      const k = s === 'E' ? 1 : -1, c = corpo._filho(NM[s].coxa); corpo._dois(corpo.perna[s], c, p.pe[s].p, p.pe[s].polo, W[NM[s].coxa], W[NM[s].canela], P[NM[s].canela]); const q = W[NM[s].coxa];
      bola(c, q, .004 * k, -.150, .004, .080, .235, .086); bola(c, q, .010 * k, -.400, .012, .057, .110, .062);
      if (k < 0) bola(c, q, -.126, -.150, .004, .049, .130, .078); // coldre com a pistola
    }
    for (const s of LADOS) {
      const k = s === 'E' ? 1 : -1, m = p.mao[s], b = this.corpo.maoBind[s], D = _x.copy(b.D).applyQuaternion(m.r), N = _y.copy(b.N).applyQuaternion(m.r), f = p.dedos[s][1] / 90, e = this.desvio[s], alvo = _z.set(0, 0, 0);
      for (let volta = 0; volta < 5; volta++) {
        let ex = 0, ey = 0, ez = 0, pior = 0;
        const sente = (x, y, z, raio, peso) => { for (let i = 0; i < n; i++) { // distância até cada bloco do corpo
          const o = B[i], v = _v.set(x, y, z).sub(o.c).applyQuaternion(_q4.copy(o.q).invert()), g = _w.set(v.x / o.r.x, v.y / o.r.y, v.z / o.r.z), h = g.length() || 1e-3; g.set(g.x / o.r.x, g.y / o.r.y, g.z / o.r.z); const gl = g.length() || 1e-3, d = h * (h - 1) / gl - raio, falta = .028 - d; if (falta <= 0) continue;
          const f2 = (falta < .036 ? falta * falta / .072 : falta - .018) * peso; g.multiplyScalar(1 / gl).applyQuaternion(o.q); if (f2 > pior) pior = f2; ex += g.x * f2; ey += g.y * f2; ez += g.z * f2; } };
        const X = m.p.x + alvo.x, Y = m.p.y + alvo.y, Zz = m.p.z + alvo.z;
        sente(X, Y, Zz, .026, 1); sente(X + D.x * .075 + N.x * .008, Y + D.y * .075 + N.y * .008, Zz + D.z * .075 + N.z * .008, .034, 1);
        const a = .165 - .075 * f, c = .010 + .050 * f; sente(X + D.x * a + N.x * c, Y + D.y * a + N.y * c, Zz + D.z * a + N.z * c, .026, .9);
        if (pior < .0006) break; _d.set(ex, ey, ez); const l = _d.length() || 1; _d.x *= mix(.3, 1, suave(-.4, .4, _d.x * k / l + max(0, _d.z / l))); alvo.addScaledVector(_d, min(1, pior * 1.15 / l)); // nunca empurra para dentro do corpo
      }
      e.lerp(alvo, exp(dt, .030)); m.p.add(e); if (e.lengthSq() > 1e-7) m.polo.normalize().add(_v.set(k * 2.2 * abs(e.x), 0, 0));
    }
  }
  _maosFuzil(p, t) {
    const { corpo } = this, mD = p.mao.D, mE = p.mao.E;
    if (t <= PUXAR.pega) { // mão direita vai buscar o cabo
      const q = buscaMao(t), k = suave(0, .12, t); maoNaArma(corpo, 'D', COSTAS.p, COSTAS.q, _m1); const fim = suave(.27, PUXAR.pega, t);
      _v.set(q[0], q[1], q[2]).addScaledVector(_w.subVectors(_m1.p, PEGA_FIM), suave(.12, PUXAR.pega, t)); mD.p.lerp(_v, k); mD.polo.lerp(_v.set(q[3], q[4], q[5]), k);
      const o = buscaGiro(t); corpo.maoGiro('D', _v.set(o[0], o[1], o[2]), _w.set(o[3], o[4], o[5]), _q3); mD.r.slerp(_q3, suave(.01, .10, t)).slerp(_m1.r, fim); _dedos(p.dedos.D, ABERTA, suave(.05, .2, t)); _dedos(p.dedos.D, PEGA.D.fecha, suave(PUXAR.pega - .06, PUXAR.pega, t));
    } else {
      const q = puxaMao(t), k = suave(.90, PUXAR.dur, t); giroCano(_v.set(q[3], q[4], q[5]), q[6], _q3); _m1.p.set(q[0], q[1], q[2]); if (t < .50) { maoNaArma(corpo, 'D', COSTAS.p, COSTAS.q, _m2); _m1.p.lerp(_m2.p, 1 - suave(PUXAR.pega, .50, t)); }
      // arma presa na mão: calcula a arma pela mão e mistura com o jeito de segurar
      const D = _v.copy(PEGA.D.dedos).applyQuaternion(_q3), N = _w.copy(PEGA.D.palma).applyQuaternion(_q3); corpo.maoGiro('D', D, N, _m1.r); armaNaMao(corpo, _m1.p, _m1.r, _v, _q4); _ap.lerpVectors(_v, _ap, k); _aq.slerp(_q4, 1 - k);
      maoNaArma(corpo, 'D', _ap, _aq, mD); mD.polo.set(q[7], q[8], q[9]).lerp(_pd, k); _dedos(p.dedos.D, PEGA.D.fecha, 1);
    }
    // mão esquerda espera na frente do peito e recebe a arma
    const sobe = suave(.30, .72, t), recebe = suave(.85, 1.03, t); mE.p.lerp(_v.set(.120, -.040, .225), sobe); { const h = sin(PI * sobe) * (this.pulo ? 1 : 0); mE.p.x += .075 * h; mE.p.y += .070 * h; } // no pulo a coxa está alta: a mão sobe por fora dela
    corpo.maoGiro('E', _v.set(-.45, .42, .78), _w.set(-.66, .68, -.30), _q3); mE.r.slerp(_q3, sobe); mE.polo.lerp(_pe, sobe); _dedos(p.dedos.E, ESPERA, sobe);
    maoNaArma(corpo, 'E', _ap, _aq, _m2, this.pega); mE.p.lerp(_m2.p, recebe); mE.r.slerp(_m2.r, recebe); _dedos(p.dedos.E, PEGA.E.fecha, suave(.96, 1.05, t));
  }
  // recarregar: a mão esquerda solta a arma, puxa o pente, busca outro na cintura, encaixa e volta
  _maoNoPente(p, fuzil, t) {
    const { corpo } = this, m = p.mao.E, F = this.ficha[this.atual], c = F.boca || (fuzil ? [0, -.115, .085] : [.004, -.125, -.040]), G0 = (fuzil ? this.pega : PEGA_P).E; _pente.E.palma = PALMA; _pente.E.dedos = DEDOS; _pente.E.c.set(c[0], c[1], c[2]); if (t < .16 || t > .84) _pente.E.fecha = G0.fecha;
    maoNaArma(corpo, 'E', _ap, _aq, _m2, _pente); const noPente = suave(.02, .15, t) * (1 - suave(.84, .98, t)), cinto = suave(.22, .42, t) * (1 - suave(.48, .69, t));
    m.p.lerp(_m2.p, noPente); m.r.slerp(_m2.r, noPente); m.p.lerp(_v.set(.205, -.330, .120), cinto); m.p.x += sin(PI * cinto) * .045; m.p.z += sin(PI * cinto) * .03; corpo.maoGiro('E', _v.set(.05, -.80, .60), _w.set(-.95, -.20, .10), _q3); m.r.slerp(_q3, cinto * .8); m.polo.normalize().lerp(_v.set(.80, -.45, -.40), max(cinto, noPente * .5));
    _dedos(p.dedos.E, ABERTA, sin(PI * clamp(noPente)) * .7);
  }
  _maosFaca(p, t, corre, golpe) { // só a mão direita; a esquerda fica solta
    const { corpo } = this, mD = p.mao.D, uma = corre * .6; // correndo, meio no balanço do braço, para a lâmina não passar na frente do rosto
    maoNaArma(corpo, 'D', _ap, _aq, _m1); _pd.normalize(); if (this.pulo || uma > 0) { const k = this.voando ? .6 : uma; _m1.p.lerp(mD.p, k); _m1.r.slerp(mD.r, k); _pd.lerp(mD.polo, k); }
    if (corre > 0) { _m1.r.premultiply(giro(26 * corre, 0, 36 * corre, _q3)); _m1.p.x -= .035 * corre; } // correndo, a lâmina (ou a frigideira) aponta para fora e para a frente, longe do rosto
    if (t < PEGAR.dur) { // vai buscar o cabo atrás da nuca e traz por cima do ombro
      _cp.copy(COSTAS_F.p); _cp.z -= .045 * this.folgaF; maoNaArma(corpo, 'D', _cp, COSTAS_F.q, _m2); const vai = t <= PEGAR.pega, k = vai ? suave(0, PEGAR.pega, t) : 1 - suave(PEGAR.pega + .02, PEGAR.dur, t), a = sin(PI * k);
      if (!vai) { mD.p.copy(_m1.p); mD.r.copy(_m1.r); mD.polo.copy(_pd); } mD.p.lerp(_m2.p, k); mD.p.x -= a * .13; mD.p.y += a * .13; mD.p.z += a * .12; mD.r.slerp(_m2.r, suave(.15, .95, k)); mD.polo.normalize().lerp(_v.set(-.80, .35, .30), suave(0, .8, k)); _dedos(p.dedos.D, ABERTA, vai ? suave(0, .5, k) * (1 - suave(.8, 1, k)) : 0); _dedos(p.dedos.D, PEGA.D.fecha, vai ? suave(.85, 1, k) : 1); return;
    }
    mD.p.copy(_m1.p); mD.r.copy(_m1.r); mD.polo.copy(_pd); _dedos(p.dedos.D, PEGA.D.fecha, 1); if (golpe < 0) return;
    const q = entreGolpe(golpe), poe = (K, w) => { if (!K[1]) { _m2.p.copy(_m1.p); _m2.r.copy(_m1.r); _v.copy(_pd); } else { maoNaArma(corpo, 'D', K[1], K[2], _m2); _v.copy(K[4]); _m2.p.y += .17 * this.p1; _m2.p.z += .07 * this.p1; } if (w >= 1) { mD.p.copy(_m2.p); mD.r.copy(_m2.r); mD.polo.copy(_v); } else { mD.p.lerp(_m2.p, w); mD.r.slerp(_m2.r, w); mD.polo.lerp(_v, w); } };
    poe(q.a, 1); poe(q.b, q.u);
  }
  // a direita busca o gelo na cintura, segura na frente e arremessa por cima do ombro; a esquerda ajuda no equilíbrio
  _maosGelo(p, t, corre, joga) {
    const { corpo } = this, mD = p.mao.D, mE = p.mao.E, uma = this.voando ? .35 : corre * .45, poe = (K, o) => { o.p.copy(K.p); corpo.maoGiro('D', _v.copy(K.d), _w.copy(K.n), o.r); return o; };
    _m3.p.copy(mD.p); _m3.r.copy(mD.r); _m3.polo.copy(mD.polo).normalize(); // braço solto, no balanço
    poe(GELO_SEGURA, _m1); if (this.p1) _m1.p.lerp(_ap, this.p1); _m1.p.y += sin(this.t * DOISPI / 3.7) * .003; _m1.p.lerp(_m3.p, uma); _m1.r.slerp(_m3.r, uma * .5); _pd.copy(GELO_SEGURA.c).lerp(_m3.polo, uma);
    if (joga >= 0) {
      const q = entreJoga(joga), bota = (K, k) => { if (K === GELO_SEGURA) { _m2.p.copy(_m1.p); _m2.r.copy(_m1.r); _d2.copy(_pd); } else if (!K) { _m2.p.copy(_m3.p); _m2.r.copy(_m3.r); _d2.copy(_m3.polo); } else { poe(K, _m2); _m2.p.y += .10 * this.p1; _m2.p.z += .05 * this.p1; _d2.copy(K.c); } if (k >= 1) { mD.p.copy(_m2.p); mD.r.copy(_m2.r); mD.polo.copy(_d2); } else { mD.p.lerp(_m2.p, k); mD.r.slerp(_m2.r, k); mD.polo.lerp(_d2, k); } };
      bota(q.a, 1); bota(q.b, q.u); _dedos(p.dedos.D, GELO_FECHA, 1 - suave(LEVAR.solta - .06, LEVAR.solta + .06, joga)); _dedos(p.dedos.D, ABERTA, suave(LEVAR.solta - .06, LEVAR.solta + .06, joga) * (1 - suave(.75, 1, joga)));
      const e = suave(0, .24, joga) * (1 - suave(.40, .85, joga)) * (1 - this.p1); mE.p.lerp(_v.set(.170, .010, .330), e * .85); corpo.maoGiro('E', _v.set(-.10, .45, .88), _w.set(-.45, -.80, .30), _q3); mE.r.slerp(_q3, e * .8); mE.polo.normalize().lerp(_v.set(.70, -.70, 0), e); return;
    }
    const vai = t <= LEVAR.pega, k = vai ? suave(0, LEVAR.pega, t) : 1 - suave(LEVAR.pega, LEVAR.dur, t); poe(GELO_CINTO, _m2); if (!vai) { mD.p.copy(_m1.p); mD.r.copy(_m1.r); mD.polo.copy(_pd); }
    mD.p.lerp(_m2.p, k); mD.p.x -= sin(PI * k) * .060; mD.p.z += sin(PI * k) * (vai ? .02 : .05); mD.r.slerp(_m2.r, k); mD.polo.normalize().lerp(GELO_CINTO.c, k); _dedos(p.dedos.D, GELO_FECHA, vai ? suave(.7, 1, k) : 1);
  }
  // quanto da cura já foi (0 a 1, contando de quando a mão ficou livre), a cabeça e o peito dele; devolve a força do gesto
  _corpoCura(p, dt, qual) {
    const c = this.cura; if (c) { c.t += dt; if (!qual && c.livre < 0) c.livre = c.t; if (c.livre >= 0) c.u = clamp((c.t - c.livre) / max(.2, c.dur - c.livre)); this.curaQ = c.tipo; this.curaU = c.u || 0; }
    const alvo = c && c.livre >= 0 ? 1 : 0; this.curaK += clamp(alvo - this.curaK, -dt / .10, dt / .09); const k = suave(0, 1, this.curaK), u = this.curaU; if (k <= 0) return 0;
    if (this.curaQ === 'inala') { let e = 0; for (const a of CURAR.aperta) e = max(e, suave(a - .02, a + .06, u) * (1 - suave(a + .10, a + .20, u))); const b = suave(CURAR.cinto, CURAR.boca, u) * (1 - suave(CURAR.sai, 1, u)); this.inspira = e; p.cabR.multiply(giro((-5 - 9 * e) * b * k, 0, 0, _q)); p.peitoR.multiply(giro(-4 * e * b * k, 0, 0, _q)); const n = CURAR.aperta.filter(a => u > a + .03).length; if (c && n > c.foi) { c.foi = n; this.aoInalar?.(this); } }
    else { const b = suave(.03, .12, u) * (1 - suave(.92, 1, u)); p.cabR.multiply(giro(17 * b * k, -9 * b * k, 0, _q)); p.peitoR.multiply(giro(5 * b * k, 0, 0, _q)); }
    return k;
  }
  _maosCura(p, k) {
    const { corpo } = this, mD = p.mao.D, mE = p.mao.E, u = this.curaU, p1 = this.p1, vai = (m, L, o, w) => { corpo.maoGiro(m === mD ? 'D' : 'E', _v.copy(L.d), _w.copy(L.n), _q3); m.p.lerp(o, w); m.r.slerp(_q3, w); m.polo.normalize().lerp(_v.copy(L.c), w); };
    if (this.curaQ === 'inala') {
      const cinto = suave(0, CURAR.cinto, u) * k, boca = suave(CURAR.cinto + .01, CURAR.boca, u) * (1 - suave(CURAR.sai, 1, u)) * k, e = this.inspira || 0; vai(mD, GELO_CINTO, GELO_CINTO.p, cinto * (1 - suave(CURAR.boca, CURAR.boca + .02, u)));
      // onde está a boca agora, com a cabeça do jeito que ela está
      const iq = _q4.copy(p.peitoR).invert(); _aq.slerpQuaternions(p.peitoR, p.cabR, .42).premultiply(iq); _x.copy(corpo.off.cabeca).applyQuaternion(_aq).add(corpo.off.pescoco); _aq.copy(p.cabR).premultiply(iq); _y.copy(BOCA.p).add(_z.set(0, .045 - .006 * e, .085)).applyQuaternion(_aq).add(_x); if (p1) _y.lerp(_z.set(-.055, .115 - .010 * e, .370), p1); /* em primeira pessoa fica onde ele enxerga */
      vai(mD, BOCA, _y, boca); mD.p.z += sin(PI * boca) * .035 * (boca < 1 ? 1 : 0); _dedos(p.dedos.D, BOCA_FECHA, max(cinto, boca)); if (e > 0) { p.dedos.D[0] += 14 * e * boca; p.dedos.D[1] += 8 * e * boca; } return;
    }
    const tem = suave(.01, .10, u) * (1 - suave(.93, 1, u)) * k, F = CURAR.voltas * 2 * PI * suave(.26, .82, u), enrola = suave(.20, .27, u) * (1 - suave(.80, .86, u)), bate = max(0, sin(PI * 3 * clamp((u - .84) / .09))) * suave(.84, .85, u);
    _y.copy(MALETA.p); _y.y += .330 * p1 + sin(this.t * 1.7) * .003; _y.z += .200 * p1; vai(mE, MALETA, _y, tem); _dedos(p.dedos.E, MALETA_FECHA, tem);
    // a direita: pega a faixa na maleta, dá as voltas no braço e aperta no fim
    const D = _x.copy(MALETA.d), meio = _z.copy(_y).addScaledVector(D, -.105), pega = suave(.10, .17, u) * (1 - suave(.20, .27, u)); _y.addScaledVector(D, .085); _y.y += .130; _y.x -= .085; _y.z -= .03; // em cima da maleta
    _ap.copy(meio); _ap.x += -.112 + cos(F) * .040; _ap.y += .050 + sin(F) * .058 - bate * .022; _ap.z += -.010 + .030 * suave(.26, .82, u); // em volta do braço
    _ap.lerp(_y, pega); vai(mD, FAIXA, _ap, tem * suave(.07, .15, u)); mD.r.multiply(giro(0, 0, sin(F) * 16 * enrola, _q)); _dedos(p.dedos.D, BOCA_FECHA, tem * suave(.07, .15, u));
  }
  _maosPistola(p, t, corre) {
    const { corpo } = this, mD = p.mao.D, mE = p.mao.E, uma = suave(.25, .85, corre), F = _m3;
    // jeito final da mão direita: duas mãos na frente ou, correndo, o balanço do próprio braço
    maoNaArma(corpo, 'D', _ap, _aq, _m1, PEGA_P); maoNaArma(corpo, 'E', _ap, _aq, _m2, PEGA_P); F.p.copy(_m1.p).lerp(mD.p, uma); F.r.copy(_m1.r).slerp(mD.r, uma); F.polo.copy(_pd).normalize().lerp(mD.polo, uma);
    if (t < SACAR.dur) {
      // onde está o coldre agora: a coxa se mexe com a passada, então resolve as pernas antes
      const aj = corpo.aj; corpo.aj = null; corpo.resolver(p); corpo.aj = aj; const { W, P } = corpo, iq = _q3.copy(p.peitoR).invert(), cp = _x.copy(COLDRE.p).applyQuaternion(W.coxaD).add(P.coxaD).sub(this.peitoP).applyQuaternion(iq), cq = _q4.copy(iq).multiply(W.coxaD).multiply(COLDRE.q);
      if (t <= SACAR.pega) { // desce por fora e fecha a mão no cabo
        maoNaArma(corpo, 'D', cp, cq, _m1, PEGA_P); const k = suave(0, .25, t), arco = sin(PI * k); mD.p.lerp(_m1.p, k); mD.p.x -= arco * .055; mD.p.y += arco * .045; mD.p.z -= arco * .02; mD.r.slerp(_m1.r, suave(.03, .22, t)); mD.polo.normalize().lerp(_v.set(-.42, .05, -.90), k); _dedos(p.dedos.D, ABERTA, suave(.02, .14, t)); _dedos(p.dedos.D, PEGA_P.D.fecha, suave(SACAR.pega - .07, SACAR.pega, t));
      } else { // tira reto para cima e só então vira para a frente
        armaNaMao(corpo, F.p, F.r, _ap, _aq, PEGA_P); const sai = suave(SACAR.pega, .47, t), w = suave(.38, SACAR.dur, t); _v.set(0, 0, -1).applyQuaternion(cq); cp.addScaledVector(_v, .165 * sai); cp.x -= .02 * sai; _ap.lerpVectors(cp, _ap, w); _ap.z += sin(PI * w) * .035; _ap.x -= sin(PI * w) * .045 * corre; { const h = this.agacha * sin(PI * w ** .6); _ap.y += h * .085; _ap.z += h * .02; } /* correndo ou agachado a coxa está alta: sai mais por fora ou por cima */ _aq.slerp(cq, 1 - suave(.40, .76, t));
        maoNaArma(corpo, 'D', _ap, _aq, mD, PEGA_P); mD.polo.set(-.42, .05, -.90).lerp(F.polo, suave(.32, .78, t)); _dedos(p.dedos.D, PEGA_P.D.fecha, 1);
      }
      const e = suave(.34, .80, t) * (1 - uma); mE.p.lerp(_m2.p, e); mE.p.x += sin(PI * e) * .03; mE.r.slerp(_m2.r, e); mE.polo.normalize().lerp(_pe.normalize(), e); _dedos(p.dedos.E, ESPERA, e); _dedos(p.dedos.E, PEGA_P.E.fecha, suave(.72, .82, t) * (1 - uma)); return;
    }
    mD.p.copy(F.p); mD.r.copy(F.r); mD.polo.copy(F.polo); _dedos(p.dedos.D, PEGA_P.D.fecha, 1);
    mE.p.lerp(_m2.p, 1 - uma); mE.r.slerp(_m2.r, 1 - uma); mE.polo.normalize().lerp(_pe.normalize(), 1 - uma); _dedos(p.dedos.E, PEGA_P.E.fecha, 1 - uma);
  }
  _peito(p) { // posição do peito com esta coluna
    const o = this.corpo.off, a = _q3.slerpQuaternions(p.quadR, p.peitoR, .30), b = _q4.slerpQuaternions(p.quadR, p.peitoR, .66);
    this.peitoP = (this.peitoP || V()).copy(o.coluna1).applyQuaternion(p.quadR).add(p.quadP).add(_v.copy(o.coluna2).applyQuaternion(a)).add(_v.copy(o.peito).applyQuaternion(b));
  }
  // coloca cada arma na mão direita ou no lugar de guardar, já com os ossos no lugar final
  _arma() {
    const { W, P } = this.corpo, guarda = (a, o, C) => { a.position.copy(C.p).applyQuaternion(W[o]).add(P[o]); a.quaternion.copy(W[o]).multiply(C.q); };
    if (this.arma) this.naMao === 'fuzil' ? armaNaMao(this.corpo, P.maoD, W.maoD, this.arma.position, this.arma.quaternion) : guarda(this.arma, 'peito', COSTAS);
    if (this.outra?.visible) guarda(this.outra, 'peito', COSTAS2); // a outra arma longa, cruzada nas costas
    if (this.pistola) this.naMao === 'pistola' ? armaNaMao(this.corpo, P.maoD, W.maoD, this.pistola.position, this.pistola.quaternion, PEGA_P) : guarda(this.pistola, 'coxaD', COLDRE);
    if (this.faca) { if (this.naMao === 'faca') armaNaMao(this.corpo, P.maoD, W.maoD, this.faca.position, this.faca.quaternion); else { _cg.p.copy(COSTAS_F.p); _cg.p.z -= .045 * this.folgaF; guarda(this.faca, 'peito', _cg); } }
    const I = this.itens; if (I) { const u = this.curaU, s = this.curaK > .5, na = (m, q, s, P0, L) => { L.q ||= this.corpo.maoGiro(s, L.d, L.n, Q()).invert(); m.quaternion.copy(W[q]).multiply(L.q); m.position.copy(P0).applyQuaternion(m.quaternion).add(P[q]); };
      const i = s && this.curaQ === 'inala' && u > CURAR.cinto * .8 && u < .97, k = s && this.curaQ === 'kit' && u > .04 && u < .96, f = k && u > .27; if (I.inala.visible !== i) I.inala.visible = i; if (I.kit.visible !== k) I.kit.visible = k; if (I.faixa.visible !== f) I.faixa.visible = f;
      if (i) na(I.inala, 'maoD', 'D', NO_PUNHO, BOCA); if (k) na(I.kit, 'maoE', 'E', NA_MALETA, MALETA); if (f) { const a = P.anteE, b = P.maoE; I.faixa.position.lerpVectors(a, b, .56); I.faixa.quaternion.setFromUnitVectors(_cima, _v.subVectors(b, a).normalize()); I.faixa.scale.set(1, .25 + 1.35 * suave(.27, .82, u), 1); } }
    if (this.gelo && (this.gelo.visible = this.naMao === 'gelo')) { const m = this.corpo.maoBind.D; this.gelo.quaternion.copy(W.maoD); this.gelo.position.copy(m.D).multiplyScalar(.092).addScaledVector(m.N, .062).applyQuaternion(W.maoD).add(P.maoD); } // na palma
  }
}
// primeira pessoa: onde a arma fica no olhar [direita, altura, frente, vira, sobe, tomba, quanto o tranco levanta]
export const VISTA = { fuzil: [.105, -.165, .330, 1.5, 0, 0, 1.6], pistola: [.085, -.135, .440, 1.5, 1, 0, 7], faca: [.190, -.200, .430, 22, 58, -10, 0], gelo: [.150, -.215, .370, 0, 0, 0, 0] };
const entreJoga = t => { let i = 0; while (i < GELO_JOGA.length - 2 && t > GELO_JOGA[i + 1][0]) i++; const a = GELO_JOGA[i], b = GELO_JOGA[i + 1], x = clamp((t - a[0]) / (b[0] - a[0])), u = i === 1 ? x * x * (2 - x) : i === 2 ? x * (2 - x) : suave(0, 1, x); return { a: a[1], b: b[1], u, vira: mix(a[2], b[2], u) }; };
const NO_PUNHO = V(.030, .088, -.012), FAIXA = ml([0, 0, 0], [.90, .10, .42], [-.18, -.92, .20], [-.72, -.60, -.10]); // o inalador em relação ao pulso; a mão que enrola a faixa
const COTOVELO = V(-.55, -.80, -.10), _qo = Q(), _cima = V(0, 1, 0);
const _pente = { E: { c: V(), palma: null, dedos: null, fecha: null } }, PALMA = V(-.35, .94, 0).normalize(), DEDOS = V(-.93, -.34, .12).normalize();
const _cp = V(), _cg = { p: V(), q: COSTAS_F.q };
// em que parte do golpe ele está: entre qual posição e qual, e quanto o peito vira
const entreGolpe = t => { let i = 0; while (i < GOLPE.length - 2 && t > GOLPE[i + 1][0]) i++; const a = GOLPE[i], b = GOLPE[i + 1], x = clamp((t - a[0]) / (b[0] - a[0])), u = i === 1 ? x * x * (2 - x) : i === 2 ? x * (2 - x) : suave(0, 1, x); return { a, b, u, vira: mix(a[3] || 0, b[3] || 0, u), k: a[1] && b[1] ? 1 : a[1] ? 1 - u : u }; };
// passada de lado: quanto o pé do rumo vai para a frente, quanto o outro passa por trás, meia largura dos pés e quanto o quadril gira para abrir espaço
export const CRUZA = { emPe: { f: .10, t: .17, l: .085, q: 16 }, agachado: { f: .17, t: .30, l: .125, q: 20 }, correndo: { f: .15, t: .25, l: .100, q: 24 } };
const cruzaDe = (n, c, v) => mix(mix(CRUZA.emPe[n], CRUZA.correndo[n], suave(1.3, 2.5, v)), CRUZA.agachado[n], c);
const gmLado = () => .70; // o quadril acompanha as pernas em parte; o resto fica na virilha
const _rz = a => { rolar(a, _r); return _r.dz; };
export const MIRA = { coronha: V(-.122, .182, .118), pist: V(.002, .090, .026), dist: .580, F: { D: V(-.79, -.61, 0), E: V(-.35, -.86, .30) }, P: { D: V(.374, -.659, .653), E: V(.248, -.827, .505) } }; // onde a coronha encosta, de onde a pistola sai e para onde vão os cotovelos (achado por teste/pegada-mira.mjs)
const OMBRO = V(.192, .124, -.006), PEGA_FIM = V(-.090 - P0[0], 1.524 - P0[1], -.140 - P0[2]), ABERTA = [10, 12, 14, 16, 2], ESPERA = [18, 24, 28, 32, 8];
const forcaSoco = t => t >= 1 ? 0 : t < SOCO.bate ? 1 - (1 - t / SOCO.bate) ** 2.4 : 1 - suave(SOCO.bate + .10, 1, t); // sai rápido, segura um instante e volta
const _dedos = (d, alvo, k) => { for (let i = 0; i < 5; i++) d[i] = mix(d[i], alvo[i], k); };
const _q = Q(), _q3 = Q(), _q4 = Q(), _aq = Q(), _ap = V(), _u = V(), _v = V(), _w = V(), _x = V(), _y = V(), _z = V(), _d = V(), _d2 = V(), _pd = V(), _pe = V(), _a = V(), _b = {}, _c = {}, _h = {}, _p = {}, _r = {}, _hold = new Array(12);
const _m1 = { p: V(), r: Q() }, _m2 = { p: V(), r: Q() }, _m3 = { p: V(), r: Q(), polo: V() };
