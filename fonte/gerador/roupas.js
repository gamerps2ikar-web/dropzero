// Peças das skins (cabeças, roupas, calças, calçados), esculpidas em volta do corpo do boneco. Cada peça sai num arquivo de skins/dados/p/.
// g = de qual skin é (só para a sombra de contato), c = nome da cor, que é escolhida em skins/js/lista.js
import { esf, elip, cone, caixa, cil, toro, plano, curva, tubo, une, tira, corta, incha, par, casca, giro, baseDir, soma, sub, esc, suave, mix, smax, smin, onda } from './sdf.js';
import { ombro, cotovelo, pulso, dBraco, dAnte, naMao, palma, polegarLado, coxa, joelho, tornozelo, dedos, pesos } from './esqueleto.js';
import { formas as F } from './manequim.js';
const { abs, max, min, sqrt, hypot, sin, cos, atan2, PI } = Math, fixo = pesos.fixo, LADOS = { espelha: true };
export const pecas = [];
let g = ''; const peca = (nome, c, f, peso, o = {}) => pecas.push({ nome: g + '_' + nome, g, c, f, peso, h: .0050, erro: .0009, espelha: false, borda: .30, ...o });
const { tronco, braco, ante, perna, pernaB, pernaC, cintB, peForma, maoF, pescoco: pescocoTodo, corpoTodo, tA, tB } = F;
// o pescoço das peças para antes do ombro: debaixo da roupa ele não mexe junto com o braço e a pele aparecia por cima do pano
const pescoco = corta(.010, pescocoTodo, (x, y, z) => hypot(x, z + .022) - .090 - .30 * max(0, y - 1.485));

// ---------- ferramentas ----------
const noBraco = (x, y) => -.085 - ((x - ombro[0]) + (y - ombro[1])) * .7071; // negativo = é braço, não é tronco
const s0 = (x, y, z) => { const a = tA(x, y, z); return a > 0 ? .282 + a : min(.282, tB(x, y, z)); }; // distância do ombro andando pelo braço (cotovelo em .282, pulso em .532)
const ateBraco = (f, s) => tira(.006, f, (x, y, z) => { const X = abs(x); return smax(s - s0(X, y, z), noBraco(X, y), .004); });
const noTrecho = (f, a, b, k = .006) => corta(k, f, (x, y, z) => { const X = abs(x), s = s0(X, y, z); return max(a - s, s - b, noBraco(X, y)); });
const tronquinho = (f, a, b, k = .005) => corta(k, f, (x, y) => max(a - y, y - b, -noBraco(abs(x), y) - .0)); // só no tronco, sem pegar os braços
const acima = (f, y0, k = .006) => corta(k, f, (x, y) => y0 - y), abaixo = (f, y1, k = .006) => corta(k, f, (x, y) => y - y1), entre = (f, a, b, k = .006) => corta(k, f, (x, y) => max(a - y, y - b));
const dobra = (f, amp, fr = 26, s = 0) => (x, y, z) => { const d = f(x, y, z); return d > .05 ? d : d - amp * (onda(x, y * 1.4, z, fr, s) + .5 * onda(z, x, y, fr * 1.9, s + 2)); };
const gola = (r = .074, y = 1.512, h = .070) => elip([0, y, .004], [r, h, r * 1.06]);
const vestidoLongo = p => p[1] < .99 ? pesos.perna(p) : pesos.vestido(p);
const mangas = (r1, r2, r3, r4) => par(une(.03, cone(ombro, cotovelo, r1, r2), cone(cotovelo, pulso, r3, r4)));
const bracoTodo = une(.02, corpoTodo, par(ante));
const floorDiv = (a, b) => Math.floor(a / b);
const cresce = (f, c, s) => (x, y, z) => f(c[0] + (x - c[0]) / s, c[1] + (y - c[1]) / s, c[2] + (z - c[2]) / s) * s;
const chapa = (f, reg, e = .008, q = .004) => casca(f, -.004, .004 + e, reg, q);

// ---------- pele: serve para todas ----------
g = 'pele';
const soBracos = f => corta(.004, f, (x, y, z) => { const X = abs(x); return max(.085 - s0(X, y, z), noBraco(X, y)); }), soPeito = f => corta(.006, f, (x, y, z) => max(1.20 - y, abs(x) - .092, -.02 - z)); // embaixo da roupa só fica o que aparece
peca('bracos', 'pele', soBracos(bracoTodo), pesos.vestido, { h: .0054 }); peca('peito', 'pele', soPeito(tronco), pesos.vestido, { h: .0054 });
peca('pernas', 'pele', entre(par(perna), .055, .66), pesos.perna, { h: .0054, erro: .0011 });
peca('mao', 'mao', maoF, pesos.mao, { h: .0034, erro: .0005, ...LADOS });
dedos.forEach((d, k) => peca('dedo_' + d.nome, 'mao', une(.003, ...d.p.slice(0, 3).map((p, i) => cone(p, d.p[i + 1], d.r[i], d.r[i + 1]))), pesos.dedo(k), { h: .0030, erro: .0007, borda: .2, ...LADOS }));
const fino = m => (x, y, z) => { const k = 1 + m * suave(1.445, 1.525, y); return pescoco(x * k, y, (z + .012) * k - .012) / k; }, pesc = entre(incha(fino(.32), .001), 1.430, 1.62), pescM = entre(incha(fino(.50), .001), 1.430, 1.62);
// cabeça de gente, no estilo desenho: maçã do rosto, maxilar, queixo, nariz com asa, lábio de leve, arcada do olho e orelha de verdade.
// crua = só o volume grande (a luz do rosto segue ele, para não sujar a pele com sombrinha); gente = com os detalhes, sem orelha (cabelo e chapéu nascem dela)
const orelha = par(une(.004, tira(.004, elip([.0900, 1.660, -.012], [.0085, .0270, .0180], giro(0, 24, -8)), elip([.1005, 1.662, -.006], [.0080, .0170, .0105], giro(0, 24, -8))), elip([.0890, 1.638, -.005], [.0062, .0080, .0080])));
const molde = m => { // m = rosto de moça. Estilo anime: bochecha cheia, queixo fino em V, nariz pequeno, rosto liso (o resto é pintado)
  const forma = une(.050, une(.040, elip([0, 1.712, -.016], [.0880, .0940, .1010]), elip([0, 1.656, .010], [m ? .0765 : .0770, .0660, .0770])), par(cone([m ? .0440 : .0500, 1.6240, .0000], [m ? .0080 : .0130, m ? 1.5840 : 1.5830, .0400], m ? .0140 : .0175, m ? .0130 : .0170), .01));
  const crua = elip([0, 1.592, -.022], [.0800, .1900, .1000]); // ovo comprido e liso: só para a luz, assim o rosto fica claro por igual como em desenho
  const gente = une(.010, tira(.026, forma, par(elip([.0400, 1.6580, .1060], [.0270, .0200, .0160]))), cone([0, 1.6420, .0820], [0, 1.6285, m ? .0862 : .0878], .0028, m ? .0038 : .0046));
  return [crua, gente]; };
const [crua, gente] = molde(0), [cruaM, genteM] = molde(1);

// acima dos olhos a cabeça é encolhida um pouco (testa menor), junto com cabelo e chapéu
const testa = f => (x, Y, z) => { const u = Y - 1.655, w = .035, q = .19; return f(x, u <= 0 ? Y : Y + q * (u < w ? u * u / (2 * w) : u - w / 2), z) * (u > 0 ? .86 : 1); };
const H = f => cresce(testa(f), [0, 1.600, -.008], 1.10), semOrelha = f => tira(.007, f, incha(orelha, .0015)), cabeca = une(.014, H(une(.004, gente, orelha)), pesc), cabecaLisa = une(.014, H(gente), pesc), cabecaM = une(.014, H(une(.004, genteM, orelha)), pescM);
const tufos = l => l.map(([a, b, r, q = .003]) => { const m = soma(esc(soma(a, b), .5), [0, .010, 0]); return une(.008, cone(a, m, r, r * .65), cone(m, b, r * .65, q)); });
// ---------- 1. Raio: lutador de cabelo elétrico ----------
g = 'raio';
peca('cabeca', 'rosto', cabeca, pesos.cabeca, { h: .0034, erro: .00028, borda: 0, ao: .16, crua: H(crua) });
{ const cap = casca(gente, -.004, .020, (x, y, z) => { const linha = 1.728 + .030 * suave(.0, .06, abs(x)) - 1.35 * suave(.03, -.07, z) * .12 - (abs(x) > .06 && z > -.02 && z < .035 ? .035 : 0); return linha - y; }, .010);
  const P = [ // [base, ponta, raio]: tudo soprado para trás e para a esquerda, como um raio
    [[-.040, 1.775, .055], [-.085, 1.842, .150], .030], [[.020, 1.785, .055], [.030, 1.880, .150], .034], [[.060, 1.765, .045], [.135, 1.800, .125], .028],
    [[-.060, 1.780, .010], [-.120, 1.905, .040], .036], [[.000, 1.795, .010], [-.020, 1.985, .030], .042], [[.055, 1.785, .000], [.105, 1.945, .020], .038],
    [[-.070, 1.750, -.050], [-.165, 1.850, -.075], .036], [[.000, 1.785, -.050], [.030, 1.950, -.110], .042], [[.075, 1.745, -.040], [.185, 1.840, -.060], .036],
    [[-.045, 1.730, -.090], [-.095, 1.800, -.205], .038], [[.045, 1.730, -.090], [.100, 1.815, -.210], .038], [[.000, 1.690, -.095], [.010, 1.690, -.215], .036], [[-.060, 1.670, -.070], [-.125, 1.655, -.155], .028], [[.060, 1.670, -.070], [.125, 1.660, -.155], .028]];
  const pontas = P.map(([a, b, r]) => { const m = soma(esc(soma(a, b), .5), [0, .012, 0]); return une(.010, cone(a, m, r, r * .62), cone(m, b, r * .62, .0025)); });
  peca('cabelo', 'cabelo', H(une(.014, cap, une(.008, ...tufos([[[-.052, 1.772, .078], [-.066, 1.692, .092], .0170], [[-.018, 1.778, .092], [-.030, 1.700, .112], .0165], [[.018, 1.778, .092], [.006, 1.714, .116], .0150], [[.050, 1.772, .080], [.040, 1.704, .106], .0160], [[.068, 1.760, .060], [.078, 1.680, .072], .0160]])), ...pontas)), fixo('cabeca'), { h: .0048, erro: .0007, borda: .6 });
  peca('fita', 'fita', H(une(.004, casca(incha(gente, .018), -.002, .008, (x, y, z) => abs(y - 1.738 + z * .05) - .012, .003), cone([.03, 1.735, -.135], [.085, 1.660, -.215], .010, .013), cone([.02, 1.735, -.135], [.050, 1.630, -.200], .010, .013))), fixo('cabeca'), { h: .0042 }); }
{ const base = une(.045, tronco, elip([0, 1.07, -.002], [.124, .17, .094]), par(cone(ombro, cotovelo, .051, .056))), V = (x, y, z) => smax(1.225 + abs(x) * 2.55 - y, .01 - z, .006);
  const gi = ateBraco(dobra(incha(base, .011), .0022, 24, 1), .100), corpo = tira(.006, acima(gi, .955), gola(.080, 1.515, .072));
  peca('gi', 'gi', tira(.005, corpo, V), vestidoLongo);
  peca('barra', 'barra', corta(.004, incha(tira(.004, corpo, incha(V, -.0)), .0055), (x, y, z) => { const d = (1.225 + abs(x) * 2.55 - y) / 2.74; return max(abs(d - .009) - .011, -z + .004, 1.215 - y); }), vestidoLongo, { h: .0044 });
  peca('saia', 'gi', corta(.006, dobra(incha(une(.05, cintB, par(pernaC)), .021), .003, 30, 3), (x, y) => max(.800 + .04 * abs(x) - y, y - .985), (x, y, z) => .012 - abs(abs(z) > .03 ? 9 : x)), pesos.perna, { h: .0054 });
  peca('faixa', 'faixa', une(.006, corta(.005, incha(une(.045, tronco, elip([0, 1.0, -.002], [.128, .12, .096])), .020), (x, y) => max(.972 - y, y - 1.040)), elip([.045, 1.003, .128], [.026, .022, .016]), corta(.003, cone([.045, 1.0, .130], [.075, .810, .140], .015, .021), (x, y, z) => abs(z - .134 - (1 - y) * .05) - .007), corta(.003, cone([.040, 1.0, .130], [.030, .850, .140], .014, .019), (x, y, z) => abs(z - .134 - (1 - y) * .06) - .007)), pesos.perna, { h: .0048 });
  peca('punho', 'atadura', corta(.005, incha(ante, .0055), (x, y, z) => max(.105 - tA(x, y, z), tA(x, y, z) - .262)), pesos.braco, { h: .0042, ...LADOS }); }
{ const larga = une(.04, incha(perna, .012), cone([.100, .60, .004], [.103, .26, -.004], .078, .070), cone([.103, .26, -.004], [.105, .150, -.010], .070, .046)), c = dobra(une(.02, par(larga, .012), incha(cintB, .008)), .0032, 22, 5);
  peca('calca', 'calca', entre(c, .135, 1.030), pesos.perna, { h: .0060, erro: .0012 });
  peca('canela', 'atadura', entre(incha(pernaB, .0085), .085, .215), pesos.perna, { h: .0046, ...LADOS });
  peca('sapato', 'sapato', abaixo(incha(peForma, .0075), .125), pesos.pe, { h: .0044, ...LADOS });
  peca('sola', 'sola', corta(.003, incha(peForma, .0125), (x, y) => y - .022, (x, y) => .002 - y), pesos.pe, { h: .0044, ...LADOS }); }

// ---------- 2. Capitã Maré: pirata ----------
g = 'mare';
peca('cabeca', 'rosto', cabecaM, pesos.cabeca, { h: .0034, erro: .00028, borda: 0, ao: .16, crua: H(cruaM) });
{ const cap = casca(gente, -.004, .018, (x, y, z) => { const a = abs(x); return 1.735 - .22 * suave(.045, -.03, z) - .02 * suave(.03, .08, a) - y; }, .010);
  const mecha = (pts, r1, r2) => tubo(curva(pts, 10), [r1, r2], .004);
  peca('cabelo', 'cabelo', H(une(.016, cap, par(mecha([[.070, 1.745, .050], [.098, 1.690, .040], [.100, 1.620, .030], [.088, 1.555, .040]], .018, .006)), mecha([[-.030, 1.765, .072], [.030, 1.738, .100], [.072, 1.700, .078], [.086, 1.665, .056]], .020, .008), mecha([[-.030, 1.768, .070], [-.060, 1.735, .080], [-.082, 1.690, .058]], .019, .008), mecha([[-.010, 1.768, .080], [.006, 1.735, .102], [.030, 1.708, .102]], .015, .005),
    par(mecha([[.050, 1.700, -.080], [.075, 1.610, -.095], [.080, 1.530, -.090], [.100, 1.475, -.085]], .036, .008)), mecha([[0, 1.690, -.090], [0, 1.590, -.115], [.010, 1.490, -.120]], .042, .012))), fixo('cabeca'), { h: .0048, borda: .6 });
  const aba = R => (x, y, z) => { const Z = z + .008, r = hypot(x, Z), u = .5 + .5 * cos(3 * atan2(x, Z)), h = 1.772 + max(0, r - .088) * (.10 + 1.45 * (1 - u)); return max((abs(y - h) - .0075) / 1.75, r - R - .05 * u, .070 - r); };
  peca('chapeu', 'chapeu', H(une(.012, corta(.01, elip([0, 1.772, -.010], [.112, .088, .122]), (x, y) => 1.756 - y), aba(.170))), fixo('cabeca'), { h: .0050 });
  peca('galao', 'ouro', H(corta(.002, incha(aba(.172), .0035), (x, y, z) => { const r = hypot(x, z + .008), u = .5 + .5 * cos(3 * atan2(x, z + .008)); return .158 + .05 * u - r; })), fixo('cabeca'), { h: .0042 });
  peca('fitaChapeu', 'faixa', H(casca(elip([0, 1.772, -.010], [.112, .088, .122]), -.002, .007, (x, y) => abs(y - 1.792) - .012, .003)), fixo('cabeca'), { h: .0044 });
  peca('pena', 'pena', H(corta(.004, tubo(curva([[.085, 1.800, -.030], [.125, 1.900, -.060], [.110, 1.985, -.120], [.050, 2.000, -.190]], 14), [.016, .022], .006), (x, y, z) => abs(x - .124 + max(0, 1.88 - y) * .45 + 3.9 * max(0, -.055 - z) ** 2) - .013)), fixo('cabeca'), { h: .0048 }); }
{ const camisa = une(.04, tronco, elip([0, 1.07, 0], [.120, .16, .090]), par(une(.03, cone(ombro, cotovelo, .050, .062), cone(cotovelo, soma(cotovelo, esc(dAnte, .16)), .064, .058), cone(soma(cotovelo, esc(dAnte, .16)), pulso, .056, .030))));
  const fofa = dobra(incha(camisa, .005), .0045, 30, 2), V = (x, y, z) => smax(1.330 + abs(x) * 2.6 - y, .01 - z, .006);
  peca('camisa', 'camisa', tira(.005, ateBraco(acima(fofa, .95), .512), gola(.076, 1.515), V), vestidoLongo, { h: .0056 });
  peca('punho', 'camisa', corta(.004, dobra(cone(soma(cotovelo, esc(dAnte, .205)), soma(cotovelo, esc(dAnte, .262)), .034, .052), .004, 90, 1), (x, y, z) => max(.208 - tA(x, y, z), tA(x, y, z) - .252)), pesos.braco, { h: .0042, ...LADOS });
  
  const cb = une(.045, tronco, elip([0, 1.08, -.004], [.126, .17, .096])), abre = (x, y, z) => smax((.030 + .085 * suave(1.20, 1.46, y) + .06 * suave(1.02, .80, y)) * -1 + abs(x), .0 - z, .006);
  const cas = tira(.005, corta(.006, incha(cb, .021), (x, y) => .945 - y, (x, y) => y - 1.505), gola(.090, 1.52, .075), abre, par(cil([.232, 1.395, -.01], .4, .098, 0, giro(90, 0, 0))));
  const rabo = corta(.006, (x, y, z) => { const t = (.99 - y), R = [.146 + t * .13, .118 + t * .20], q = hypot(x / R[0], (z + .004) / R[1]); return abs((q - 1) * min(R[0], R[1])) * .9 - .0065 - .003 * sin(x * 60) * t; }, (x, y, z) => max(.545 - y, y - .990, z - .035 - (y - .75) * .12, z < 0 ? .007 - abs(x) + max(0, y - .93) : -9));
  peca('casaco', 'casaco', une(.010, cas, rabo), vestidoLongo, { h: .0056 });
  peca('bordas', 'ouro', corta(.002, incha(cas, .0035), (x, y, z) => { const L = .030 + .085 * suave(1.20, 1.46, y) + .06 * suave(1.02, .80, y); return max(abs(abs(x) - L - .007) - .007, -z, .955 - y); }), vestidoLongo, { h: .0042 });
  // colete da Capitã: acaba no cinto e não tem manga
  g = 'nova'; const abre2 = (x, y, z) => smax((.020 + .070 * suave(1.24, 1.46, y)) * -1 + abs(x), .0 - z, .006), cas2 = tira(.005, corta(.006, incha(cb, .019), (x, y) => .990 - y, (x, y) => y - 1.505), gola(.090, 1.52, .075), abre2, par(elip([.232, 1.386, -.012], [.100, .146, .20])));
  peca('colete', 'casaco', cas2, vestidoLongo, { h: .0052 }); peca('debrum', 'ouro', corta(.002, incha(cas2, .0085), (x, y, z) => { const L = .020 + .070 * suave(1.24, 1.46, y); return max(abs(abs(x) - L - .0045) - .0070, -z); }), vestidoLongo, { h: .0042 });
  peca('fechos', 'ouro', une(.001, ...[1.075, 1.135, 1.195].map(y => caixa([0, y, .118], [.034, .006, .010], .003))), pesos.tronco, { h: .0036 });
  g = 'mare';
  peca('ombreira', 'ouro', une(.004, corta(.004, elip([.178, 1.462, -.022], [.064, .020, .058], giro(0, 0, -16)), (x, y, z) => 1.440 - (x - .178) * .29 - y), toro([.178, 1.452, -.022], .056, .008, giro(0, 0, -16))), fixo('ombroE'), { h: .0040, ...LADOS });
  peca('cinto', 'couro', entre(incha(une(.045, tronco, elip([0, 1.0, -.002], [.126, .12, .094])), .026), .985, 1.032, .004), pesos.perna, { h: .0050 });
  peca('fivela', 'ouro', tira(.003, caixa([0, 1.008, .122], [.032, .030, .010], .006), caixa([0, 1.008, .13], [.020, .018, .03], .003)), fixo('quadril'), { h: .0036 }); }
peca('calca', 'calca', entre(une(.016, incha(par(perna, .012), .0065), incha(cintB, .007)), .20, 1.030), pesos.perna, { h: .0058, erro: .0011 });
{ const cano = une(.03, incha(pernaB, .013), cone([.103, .40, .004], [.104, .16, -.010], .068, .049)), bota = une(.022, abaixo(cano, .400), incha(peForma, .010));
  peca('bota', 'bota', bota, p => p[1] > .18 ? pesos.perna(p) : pesos.pe(p), { h: .0050, ...LADOS });
  peca('dobraBota', 'couro', entre(incha(cano, .011), .345, .425, .010), pesos.perna, { h: .0050, ...LADOS });
  peca('sola', 'sola', une(.004, corta(.003, incha(peForma, .0145), (x, y) => y - .020, (x, y) => .001 - y), corta(.003, incha(peForma, .012), (x, y, z) => max(y - .034, z + .020, .001 - y))), pesos.pe, { h: .0044, ...LADOS }); }

// ---------- roupa de verão: regata, short e perna de fora (Bia, Capitã Maré e Rainha) ----------
g = 'verao';
{ const cava = par(elip([.232, 1.386, -.012], [.108, .150, .20])), base = une(.045, tronco, elip([0, 1.06, -.002], [.130, .18, .098])), gol = gola(.086, 1.516, .078);
  peca('pele', 'pele', corta(.006, bracoTodo, (x, y) => min(1.20 - y, noBraco(abs(x), y))), pesos.vestido, { h: .0056 });
  const reg = corta(.006, dobra(incha(base, .0095), .0016, 24, 4), (x, y) => .985 - y);
  peca('regata', 'camiseta', tira(.005, reg, gol, cava), vestidoLongo, { h: .0056 });
  peca('vies', 'barra', tira(.002, corta(.003, incha(reg, .0032), (x, y, z) => min(gol(x, y, z), cava(x, y, z)) - .011), incha(gol, -.0022), incha(cava, -.0022)), vestidoLongo, { h: .0044 });
  g = 'gelada'; peca('malha', 'malha', une(.012, tira(.005, acima(incha(base, .0060), .98), cava), entre(incha(pescocoTodo, .0065), 1.42, 1.535)), pesos.vestido, { h: .0056 }); g = 'verao';
  peca('munheca', 'couro', noTrecho(incha(mangas(.05, .05, .050, .034), .006), .462, .530), pesos.braco, { h: .0044 }); }
{ const sh = dobra(une(.018, incha(cintB, .0085), par(incha(pernaC, .0080), .012)), .0014, 26, 6), BARRA = .745;
  peca('shorts', 'calca', entre(sh, BARRA, 1.030), pesos.perna, { h: .0056, erro: .0011 });
  peca('barraShorts', 'calca2', entre(incha(sh, .0032), BARRA - .004, BARRA + .018, .003), pesos.perna, { h: .0046 });
  peca('pernas', 'pele', entre(par(perna), .055, .800), pesos.perna, { h: .0054, erro: .0010 }); peca('coxas', 'pele', entre(par(perna), .360, .800), pesos.perna, { h: .0054, erro: .0010 }); }

// ---------- 3. Minerim: gente de blocos ----------
g = 'bloco';
peca('cabeca', 'rosto', caixa([0, 1.672, .004], [.126, .126, .126], .005), fixo('cabeca'), { h: .0080, erro: .0006, borda: .5 });
peca('pescoco', 'pele', caixa([0, 1.51, -.016], [.055, .07, .055], .004), fixo('pescoco'), { h: .0080 });
peca('capacete', 'capacete', une(0, caixa([0, 1.800, .002], [.140, .040, .140], .005), caixa([0, 1.764, .012], [.150, .010, .160], .003), caixa([0, 1.848, .002], [.045, .014, .130], .004)), fixo('cabeca'), { h: .0080, borda: .5 });
peca('suporte', 'metal', caixa([0, 1.802, .150], [.034, .034, .016], .003), fixo('cabeca'), { h: .0060 });
peca('lampada', 'luz', caixa([0, 1.802, .166], [.024, .024, .008], .002), fixo('cabeca'), { h: .0060, ao: 0 });
{ const nB = (t, f = 0, l = 0) => soma(ombro, esc(dBraco, t)), bB = baseDir(dBraco), bA = baseDir(dAnte);
  peca('tronco', 'camisa', caixa([0, 1.225, -.012], [.158, .238, .098], .005), pesos.tronco, { h: .0080, borda: .5 });
  peca('macacao', 'calca', une(0, corta(.003, caixa([0, 1.10, -.012], [.166, .150, .106], .005), (x, y) => .97 - y), caixa([0, 1.265, .090], [.092, .080, .008], .003), par(caixa([.080, 1.375, -.012], [.020, .100, .108], .004))), pesos.tronco, { h: .0080, borda: .5 });
  peca('botoes', 'luz2', par(caixa([.080, 1.330, .101], [.013, .013, .006], .002)), pesos.tronco, { h: .0050 });
  peca('bolso', 'calca2', caixa([0, 1.235, .100], [.048, .038, .006], .002), pesos.tronco, { h: .0060 });
  peca('braco', 'camisa', caixa(nB(.120), [.056, .185, .056], .005, bB), fixo('bracoE'), { h: .0080, borda: .5, ...LADOS });
  peca('ante', 'pele', caixa(soma(cotovelo, esc(dAnte, .110)), [.052, .145, .052], .005, bA), fixo('anteE'), { h: .0080, borda: .5, ...LADOS });
  peca('dobraManga', 'camisa', caixa(soma(cotovelo, esc(dAnte, .030)), [.060, .040, .060], .004, bA), fixo('anteE'), { h: .0080, ...LADOS });
  peca('mao', 'mao', caixa(naMao(.062, .004, .008), [.050, .062, .050], .005, bA), fixo('maoE'), { h: .0080, borda: .5, ...LADOS });
  peca('bacia', 'calca', caixa([0, .945, -.004], [.162, .075, .100], .005), fixo('quadril'), { h: .0080 });
  peca('coxa', 'calca', caixa([.094, .700, .000], [.076, .245, .080], .005), fixo('coxaE'), { h: .0080, borda: .5, ...LADOS });
  peca('canela', 'calca', caixa([.101, .300, -.004], [.073, .235, .076], .005), fixo('canelaE'), { h: .0080, borda: .5, ...LADOS });
  peca('remendo', 'calca2', caixa([.101, .500, .076], [.040, .046, .010], .003), fixo('joelhoE'), { h: .0060, ...LADOS });
  peca('bota', 'bota', une(0, caixa([.107, .120, -.008], [.080, .060, .084], .005), caixa([.110, .046, .044], [.082, .042, .136], .005)), fixo('peE'), { h: .0080, borda: .5, ...LADOS });
  peca('sola', 'sola', caixa([.110, .010, .044], [.086, .009, .141], .003), fixo('peE'), { h: .0080, ...LADOS }); }

// ---------- 4. Coxinha: mascote ----------
g = 'coxa';
{ const massa = une(.075, elip([0, 1.668, .002], [.142, .128, .136]), cone([0, 1.720, .002], [0, 1.915, -.010], .098, .010)), queijo = (x, y, z) => { const a = atan2(x, z); return 1.812 + .020 * sin(a * 3 + .6) + .018 * sin(a * 5 + 2) - y; };
  peca('cabeca', 'rosto', une(.02, dobra(massa, .0012, 140, 2), entre(pescoco, 1.43, 1.62)), pesos.cabeca, { h: .0050, erro: .0006, borda: .2 });
  peca('queijo', 'queijo', casca(massa, -.004, .014, queijo, .012), fixo('cabeca'), { h: .0046, borda: .1 }); }
{ const base = une(.045, tronco, elip([0, 1.06, -.002], [.132, .18, .100]), par(cone(ombro, cotovelo, .050, .066))), cam = dobra(incha(base, .011), .0024, 24, 4);
  peca('camiseta', 'camiseta', tira(.006, ateBraco(acima(cam, .925), .185), gola(.082, 1.515)), vestidoLongo, { h: .0056 });
  peca('barraManga', 'barra', noTrecho(incha(base, .015), .165, .190, .004), pesos.vestido, { h: .0046 });
  peca('gola', 'barra', toro([0, 1.476, -.008], .082, .010, giro(8, 0, 0), 1.0, .92), fixo('peito'), { h: .0044 });
  const pano = dobra(incha(base, .018), .003, 34, 8);
  peca('guardanapo', 'pano', une(.008, tira(.005, corta(.006, pano, (x, y, z) => (1.275 + abs(x) * 1.15 - .02 * suave(0, .1, abs(x)) - y) / 1.5, (x, y) => y - 1.500, (x, y, z) => -.10 - z), gola(.080, 1.525)), corta(.004, incha(base, .024), (x, y, z) => max(1.415 - y - z * .2, y - 1.492)), elip([0, 1.44, -.125], [.030, .020, .018]))  , pesos.vestido, { h: .0054, ao: 0 }); }
{ const sh = dobra(une(.03, incha(cintB, .010), par(une(.03, incha(pernaC, .012), cone([.097, .86, 0], [.108, .55, .004], .090, .086)), .012)), .0030, 24, 6);
  peca('bermuda', 'bermuda', entre(sh, .560, 1.030), pesos.perna, { h: .0058, erro: .0011 });
  peca('barraBermuda', 'barra', entre(incha(sh, .004), .552, .580, .004), pesos.perna, { h: .0050 });
  peca('meia', 'meia', entre(dobra(incha(pernaB, .006), .0012, 60, 1), .080, .270), pesos.perna, { h: .0046, ...LADOS });
  peca('listraMeia', 'barra', entre(incha(pernaB, .0085), .225, .245, .003), pesos.perna, { h: .0044, ...LADOS }); }
const tenis = (alto) => { const cor = une(.02, incha(peForma, .0115), entre(incha(pernaB, .012), .07, alto)), boca = elip([.105, alto + .012, -.016], [.040, .020, .044]);
  peca('tenis', 'tenis', tira(.006, corta(.004, cor, (x, y) => y - alto, (x, y) => .014 - y), boca), pesos.pe, { h: .0044, ...LADOS });
  peca('bico', 'bico', corta(.004, incha(peForma, .0145), (x, y, z) => max(.150 - z - y * .35, .020 - y)), pesos.pe, { h: .0042, ...LADOS });
  peca('lingua', 'bico', corta(.004, incha(cor, .0045), (x, y, z) => max(abs(x - .108) - .017, .050 - z + max(0, y - .07) * 1.3, .045 - y, y - alto - .008)), pesos.pe, { h: .0040, ...LADOS });
  peca('sola', 'sola', corta(.003, incha(peForma, .0180), (x, y, z) => max(y - .030 - .012 * suave(.05, -.09, z), .001 - y)), pesos.pe, { h: .0044, ...LADOS });
  peca('risco', 'risco', corta(.003, incha(peForma, .0150), (x, y, z) => max(abs(y - .058 - z * .28) - .0085, abs(z - .02) - .060)), pesos.pe, { h: .0038, ...LADOS }); };
tenis(.112);

// ---------- 5. Pintada: onça-pintada ----------
g = 'onca';
{ const cr = une(.040, elip([0, 1.712, -.014], [.108, .098, .112]), elip([0, 1.645, .030], [.086, .062, .078]), par(cone([.080, 1.650, .010], [.128, 1.612, -.004], .030, .006)), par(cone([.082, 1.690, -.010], [.138, 1.672, -.028], .028, .005))), foc = une(.022, elip([0, 1.632, .100], [.052, .034, .040]), par(elip([.024, 1.628, .118], [.030, .027, .026])), elip([0, 1.602, .088], [.036, .020, .036])), orelha = par(corta(.006, elip([.080, 1.806, -.020], [.042, .044, .024], giro(0, 20, -22)), () => -1));
  peca('cabeca', 'rosto', corta(.002, une(.02, cr, elip([0, 1.665, .100], [.026, .034, .024])), (x, y, z) => .012 - z), fixo('cabeca'), { h: .0044, erro: .0005, borda: .2 });
  peca('cranio', 'pelo', une(.016, corta(.002, cr, (x, y, z) => z - .012), orelha, entre(incha(pescoco, .006), 1.43, 1.62)), pesos.cabeca, { h: .0048, borda: .2 });
  peca('focinho', 'claro', foc, fixo('cabeca'), { h: .0040, erro: .0005 });
  peca('nariz', 'escuro', une(.008, par(elip([.011, 1.655, .136], [.013, .010, .010])), elip([0, 1.648, .138], [.009, .010, .008])), fixo('cabeca'), { h: .0032 });
  peca('dentro', 'dentro', par(elip([.083, 1.804, .002], [.026, .029, .010], giro(0, 20, -22))), fixo('cabeca'), { h: .0036 });
  peca('presas', 'dente', par(cone([.024, 1.612, .128], [.024, 1.588, .130], .0070, .0015)), fixo('cabeca'), { h: .0030 }); }
{ const base = une(.045, tronco, elip([0, 1.07, -.002], [.136, .17, .104]), mangas(.051, .059, .057, .045)), jq = dobra(incha(base, .010), .0048, 26, 7), fecho = (x, y, z) => smax(abs(x) - (.016 + .055 * suave(1.20, 1.46, y)), .0 - z, .004);
  peca('jaqueta', 'jaqueta', tira(.006, ateBraco(acima(jq, .975), .492), gola(.082, 1.515), fecho), vestidoLongo, { h: .0056 });
  peca('camiseta', 'camiseta', tira(.006, corta(.006, incha(une(.045, tronco, elip([0, 1.07, -.002], [.126, .17, .094])), .007), (x, y) => .95 - y, (x, y, z) => max(-.0 - z, abs(x) - .084)), gola(.074, 1.515)), pesos.vestido, { h: .0056 });
  peca('cos', 'elastico', tira(.004, tronquinho(dobra(incha(base, .013), .002, 120, 1), .930, .982, .008), fecho), vestidoLongo, { h: .0050 });
  peca('punho', 'elastico', noTrecho(incha(mangas(.05, .05, .050, .038), .006), .488, .532), pesos.braco, { h: .0046 });
  peca('capuz', 'jaqueta', tira(.012, une(.02, toro([0, 1.480, -.022], .098, .026, giro(16, 0, 0), 1, .95), elip([0, 1.440, -.118], [.092, .070, .034], giro(14, 0, 0))), (x, y, z) => smax(abs(x) - .055, .03 - z, .01)), fixo('peito'), { h: .0056, ao: 0 });
  peca('ziper', 'metal', corta(.002, incha(base, .0135), (x, y, z) => max(abs(abs(x) - (.018 + .055 * suave(1.20, 1.46, y))) - .0035, -z, .94 - y, y - 1.45)), vestidoLongo, { h: .0036 });
  peca('corrente', 'ouro', une(.002, tubo(curva([[-.066, 1.470, .040], [-.045, 1.400, .098], [0, 1.352, .116], [.045, 1.400, .098], [.066, 1.470, .040]], 18), .0048), cil([0, 1.336, .118], .004, .019, .002, giro(90, 0, 0))), fixo('peito'), { h: .0034 }); }
{ const c = dobra(une(.02, incha(cintB, .008), par(une(.03, incha(perna, .011), cone([.099, .80, 0], [.104, .20, -.004], .078, .056)), .012)), .0042, 24, 9);
  peca('calca', 'calca', entre(une(.004, c, caixa([.176, .665, -.004], [.022, .066, .050], .010, giro(0, 0, 3))), .110, 1.030), pesos.perna, { h: .0058, erro: .0012 });
  peca('aba', 'calca2', caixa([.184, .722, -.004], [.022, .018, .054], .006, giro(0, 0, 3)), fixo('coxaE'), { h: .0046 });
  peca('barra', 'calca2', entre(incha(c, .003), .100, .135, .008), pesos.perna, { h: .0050 }); }
tenis(.155);

// ---------- 6. Kairo: samurai neon ----------
g = 'kairo';
{ const el = une(.03, elip([0, 1.700, -.010], [.104, .110, .122]), elip([0, 1.630, .014], [.084, .070, .096])), visor = (x, y, z) => { const a = abs(x); return max(abs(y - 1.678 - a * .22) - (.026 - a * .10), -.015 - z + a * .2); };
  peca('cabeca', 'elmo', une(.010, tira(.004, el, (x, y, z) => max(visor(x, y, z) - .003, -(el(x, y, z) + .007))), par(elip([.098, 1.672, -.010], [.016, .036, .036])), entre(incha(pescoco, .004), 1.43, 1.60)), pesos.cabeca, { h: .0044, erro: .0006 });
  peca('visor', 'neon', casca(el, -.012, .008, visor, .003), fixo('cabeca'), { h: .0040, ao: 0 });
  peca('mascara', 'placa', une(.006, casca(el, -.003, .012, (x, y, z) => max(y - 1.628 - abs(x) * .20, 1.560 + abs(x) * .3 - y, .035 - z), .004), par(caixa([.030, 1.598, .108], [.012, .004, .010], .002, giro(0, 14, 0)))), fixo('cabeca'), { h: .0040 });
  peca('chifre', 'placa', par(une(.004, corta(.003, cone([.045, 1.760, .085], [.150, 1.880, .060], .017, .003), (x, y, z) => abs(z - .085 + (x - .045) * .22) - .006))), fixo('cabeca'), { h: .0036 });
  peca('crista', 'neon', une(.003, corta(.003, casca(el, .000, .006, (x, y, z) => max(abs(x) - .006, 1.735 - y), .002)), elip([0, 1.782, .092], [.012, .012, .006])), fixo('cabeca'), { h: .0036, ao: 0 });
  peca('nuca', 'placa2', casca(el, .000, .013, (x, y, z) => max(1.560 - z * .3 - y, y - 1.665 + abs(sin((y) * 150)) * .002, z + .030), .004), fixo('cabeca'), { h: .0046 });
  peca('rabo', 'cabelo', une(.008, esf([0, 1.795, -.090], .022), tubo(curva([[0, 1.800, -.095], [.012, 1.850, -.150], [.020, 1.790, -.215], [.010, 1.690, -.225]], 12), [.020, .006], .01)), fixo('cabeca'), { h: .0046, borda: .5 }); }
{ const mal = incha(bracoTodo, .0045), pt = (x, y, z) => max(1.235 - .05 * suave(.12, 0, abs(x)) - y, y - 1.470 + .10 * max(0, .075 - abs(x)) * 3, abs(x) - .168 + max(0, y - 1.38) * .4);
  peca('malha', 'malha', une(.012, acima(mal, .95), entre(incha(pescocoTodo, .0065), 1.42, 1.535)), pesos.vestido, { h: .0056 });
  peca('peito', 'placa', chapa(incha(tronco, .004), (x, y, z) => max(pt(x, y, z), .004 - abs(x) + (z > 0 && y < 1.44 ? 0 : -1)), .015, .007), fixo('peito'), { h: .0046 });
  peca('nucleo', 'neon', une(0, cil([0, 1.348, .098], .012, .017, .003, giro(84, 0, 0))), fixo('peito'), { h: .0034, ao: 0 });
  peca('linhas', 'neon', chapa(incha(tronco, .004), (x, y, z) => max(abs(y - 1.348 - max(0, abs(x) - .045) * .9) - .0035, .028 - abs(x), abs(x) - .118, .02 - z), .0175, .002), fixo('peito'), { h: .0034, ao: 0 });
  peca('gomos', 'placa2', chapa(incha(tronco, .004), (x, y, z) => max(abs(((y - 1.03) % .052 + .052) % .052 - .026) - .0215, 1.035 - y, y - 1.225 + .05 * suave(.12, 0, abs(x)) - .045, abs(x) - .085 - (z < 0 ? .02 : 0)), .011, .005), pesos.tronco, { h: .0044 });
  peca('ombreira', 'placa', une(.004, ...[0, 1, 2].map(i => corta(.004, casca(elip([.196 + i * .010, 1.420 - i * .016, -.024], [.078, .076, .080], giro(0, 0, -30)), -.012 + i * .001, .011, (x, y, z) => { const t = tB(x, y, z), q = (x - ombro[0]) * .7071 + (y - ombro[1]) * .7071; return max(.006 - q * .6 - .03, t - .040 - i * .036, -.045 + i * .036 - t); }, .003)))), fixo(['ombroE', .45], ['bracoE', .55]), { h: .0044, ...LADOS });
  peca('fioOmbro', 'neon', casca(elip([.216, 1.388, -.024], [.078, .076, .080], giro(0, 0, -30)), -.004, .006, (x, y, z) => { const t = tB(x, y, z), q = (x - ombro[0]) * .7071 + (y - ombro[1]) * .7071; return max(-.018 - q * .6, abs(t - .110) - .0035); }, .002), fixo(['ombroE', .45], ['bracoE', .55]), { h: .0034, ao: 0, ...LADOS });
  peca('bracal', 'placa', chapa(incha(ante, .004), (x, y, z) => max(.060 + max(0, z) * .5 - tA(x, y, z), tA(x, y, z) - .228), .010, .006), pesos.braco, { h: .0042, ...LADOS });
  peca('fioBraco', 'neon', chapa(incha(ante, .004), (x, y, z) => { const t = tA(x, y, z); return max(min(abs(t - .200), abs(t - .186)) - .0030); }, .0122, .002), pesos.braco, { h: .0034, ao: 0, ...LADOS }); }
{ const mal = une(.016, incha(par(perna, .012), .0055), incha(cintB, .006)), p2 = incha(perna, .0055);
  peca('calca', 'malha', entre(mal, .10, 1.030), pesos.perna, { h: .0058, erro: .0012 });
  peca('cinto', 'placa2', entre(incha(une(.045, tronco, elip([0, 1.0, -.002], [.124, .12, .092])), .013), .985, 1.030, .004), pesos.perna, { h: .0050 });
  peca('fivela', 'neon', caixa([0, 1.007, .112], [.018, .012, .010], .003), fixo('quadril'), { h: .0036, ao: 0 });
  peca('saiote', 'placa', corta(.004, casca(une(.05, incha(cintB, .008), par(incha(pernaC, .008))), .006, .012, (x, y, z) => { const a = abs(x); return max(.800 + .25 * max(0, .09 - a) - y, y - .975, .070 - a + (a < .07 ? 0 : 0), abs(((y - .80) % .058 + .058) % .058 - .029) - .026); }, .004)), pesos.perna, { h: .0048 });
  peca('coxa', 'placa2', chapa(p2, (x, y, z) => max(.590 + max(0, .02 - z) * 1.2 - y, y - .755, .012 - z), .009, .006), fixo('coxaE'), { h: .0046, ...LADOS });
  peca('joelho', 'placa', chapa(p2, (x, y, z) => max((abs(x - .101) / .040) ** 2 + (abs(y - .497) / .052) ** 2 - 1, .02 - z) * .03, .016, .006), fixo('joelhoE'), { h: .0040, ...LADOS });
  peca('canela', 'placa', chapa(p2, (x, y, z) => max(y - .425 + max(0, -z) * .8, .155 - y, abs(x - .104) - .036 + (z < 0 ? .02 : 0)), .012, .007), fixo('canelaE'), { h: .0044, ...LADOS });
  peca('fioPerna', 'neon', chapa(p2, (x, y, z) => max(abs(x - .104) - .0030, y - .400, .190 - y, .01 - z), .0145, .002), fixo('canelaE'), { h: .0034, ao: 0, ...LADOS });
  peca('bota', 'placa2', une(.012, abaixo(incha(peForma, .0115), .130), entre(incha(pernaB, .012), .08, .165)), pesos.pe, { h: .0046, ...LADOS });
  peca('bico', 'placa', chapa(incha(peForma, .010), (x, y, z) => max(.098 - z, .018 - y), .008, .005), fixo('pontaE'), { h: .0040, ...LADOS });
  peca('sola', 'neon', corta(.002, incha(peForma, .0150), (x, y) => max(abs(y - .017) - .0045)), pesos.pe, { h: .0040, ao: 0, ...LADOS });
  peca('sola2', 'sola', corta(.003, incha(peForma, .0135), (x, y) => max(y - .024, .001 - y)), pesos.pe, { h: .0044, ...LADOS }); }

// ======================================================= mais cabeças =======================================================
const cab = (nome, f, o = {}) => peca(nome, 'rosto', f, pesos.cabeca, { h: .0042, erro: .0005, borda: .1, ...o }), fc = fixo('cabeca'), couroCab = (y0, desce, esp = .012, tras = .0) => semOrelha(casca(gente, -.004, esp, (x, y, z) => y0 - desce * suave(.045, -.03, z) - tras * suave(-.04, -.09, z) - y, .008));
g = 'gente'; { const o = { h: .0034, erro: .00028, ao: .16, borda: 0, crua: H(crua) }; cab('cabeca', cabeca, o); cab('lisa', cabecaLisa, o); cab('moca', cabecaM, { ...o, crua: H(cruaM) }); } // a mesma cabeça para todos: o que muda é o rosto pintado
g = 'bone';
peca('cabelo', 'cabelo', H(une(.008, dobra(couroCab(1.760, .150, .011), .0015, 90, 1), par(...tufos([[[.079, 1.735, .034], [.083, 1.668, .026], .0140]])), ...tufos([[[.050, 1.748, .056], [.074, 1.698, .061], .0140], [[.024, 1.750, .072], [.052, 1.694, .084], .0145], [[-.010, 1.750, .075], [.016, 1.702, .095], .0135], [[-.044, 1.748, .061], [-.064, 1.694, .073], .0145]]))), fc, { h: .0044, borda: .6 });
{ const copa = corta(.006, elip([0, 1.738, -.014], [.104, .092, .118]), (x, y, z) => 1.742 - z * .06 - y);
  peca('bone', 'bone', H(une(.006, copa, elip([0, 1.830, -.014], [.012, .006, .012]))), fc, { h: .0050 });
  peca('aba', 'aba', H(corta(.004, elip([0, 1.748, .100], [.092, .300, .098]), (x, y, z) => abs(y - 1.752 + 4.2 * x * x + (z - .1) * .16) - .0052, (x, y, z) => .060 - z)), fc, { h: .0046 });
  peca('tira', 'aba', H(casca(elip([0, 1.738, -.014], [.104, .092, .118]), -.002, .005, (x, y, z) => abs(y - 1.752 + z * .06) - .008, .002)), fc, { h: .0042 }); }
g = 'afro';
peca('cabelo', 'cabelo', H(tira(.014, dobra(elip([0, 1.765, -.045], [.158, .145, .132]), .0050, 74, 3), elip([0, 1.640, .110], [.082, .118, .098]))), fc, { h: .0058, erro: .0014, borda: .8 });
peca('faixa', 'faixa', H(casca(elip([0, 1.752, -.030], [.140, .150, .138]), -.012, .018, (x, y, z) => max(abs(y - 1.752 + z * .30) - .017, -.02 - z), .004)), fc, { h: .0046 });
peca('brinco', 'ouro', H(par(toro([.097, 1.612, -.004], .019, .0032, giro(90, 90, 0)))), fc, { h: .0030 });
g = 'militar';
peca('cabelo', 'cabelo', H(couroCab(1.760, .120, .007)), fc, { h: .0046 });
{ const c = tira(.008, une(.02, elip([0, 1.728, -.016], [.118, .106, .130]), par(elip([.092, 1.690, -.020], [.028, .046, .052]))), (x, y, z) => y - (1.722 - .070 * suave(.05, -.02, z)));
  peca('capacete', 'capacete', H(c), fc, { h: .0050 }); peca('beira', 'alca', H(corta(.003, incha(c, .004), (x, y, z) => y - (1.734 - .070 * suave(.05, -.02, z)))), fc, { h: .0044 });
  peca('alca', 'alca', H(casca(gente, -.002, .006, (x, y, z) => max(abs(z - .010 - (1.62 - y) * .35) - .009, y - 1.70), .002)), fc, { h: .0040 });
  peca('oculos', 'alca', H(une(.006, casca(elip([0, 1.728, -.016], [.118, .106, .130]), -.002, .010, (x, y, z) => abs(y - 1.772) - .010, .003), par(caixa([.036, 1.774, .112], [.036, .025, .018], .012, giro(-24, 18, 0))))), fc, { h: .0044 });
  peca('lente', 'lente', H(par(caixa([.037, 1.776, .124], [.027, .017, .012], .008, giro(-24, 18, 0)))), fc, { h: .0036 }); }
g = 'ninja';
{ const f = casca(gente, -.004, .014, (x, y, z) => -max(abs(y - 1.662 - abs(x) * .08) - .024, .030 - z), .006);
  peca('capuz', 'pano', une(.010, H(dobra(f, .0016, 60, 2)), acima(incha(pesc, .008), 1.44), H(une(.012, elip([0, 1.700, -.118], [.020, .018, .014]), corta(.003, cone([.01, 1.70, -.12], [.070, 1.600, -.200], .014, .022), (x, y, z) => abs(z + .12 + (1.70 - y) * .8) - .006), corta(.003, cone([-.01, 1.70, -.12], [-.020, 1.560, -.190], .014, .022), (x, y, z) => abs(z + .12 + (1.70 - y) * .5) - .006)))), pesos.cabeca, { h: .0048 });
  peca('placa', 'metal', H(casca(gente, .008, .008, (x, y, z) => max(abs(y - 1.718) - .017, abs(x) - .052, -z), .003)), fc, { h: .0040 }); }
g = 'astro';
{ const b = une(.03, elip([0, 1.682, .000], [.150, .148, .152]), cil([0, 1.560, -.010], .035, .110, .015)), v = (x, y, z) => max(hypot(x / 1.18, y - 1.685) - .088, -z);
  peca('capacete', 'casco', une(.006, tira(.005, b, (x, y, z) => max(v(x, y, z), -(b(x, y, z) + .010))), par(cil([.150, 1.680, -.010], .014, .036, .006, giro(0, 0, 90)))), pesos.cabeca, { h: .0060, erro: .0009 });
  peca('visor', 'visor', casca(b, -.016, .014, (x, y, z) => v(x, y, z) - .002, .004), fc, { h: .0056, erro: .0005 }); peca('aro', 'detalhe', casca(b, -.003, .009, (x, y, z) => max(abs(hypot(x / 1.18, y - 1.685) - .093) - .007, -z), .003), fc, { h: .0044 });
  peca('antena', 'detalhe', une(0, cone([.158, 1.700, -.010], [.168, 1.860, -.030], .005, .004), cil([.165, 1.680, -.010], .006, .020, .003, giro(0, 0, 90))), fc, { h: .0040 }); peca('luz', 'luz', esf([.168, 1.866, -.030], .012), fc, { h: .0036, ao: 0 }); }
g = 'caveira';
{ const cr = une(.030, elip([0, 1.725, -.018], [.098, .100, .114]), elip([0, 1.648, .038], [.066, .046, .060]), par(elip([.056, 1.655, .052], [.026, .018, .030]))), ma = une(.02, elip([0, 1.592, .040], [.050, .024, .050]), par(cone([.060, 1.650, .000], [.044, 1.592, .040], .014, .015)));
  const furos = [par(elip([.037, 1.688, .092], [.027, .025, .045], giro(0, 0, -12))), corta(0, elip([0, 1.652, .108], [.014, .020, .03]), (x, y) => abs(x) * 1.2 - (1.668 - y))], dentes = (x, y, z) => max(abs(((x + .1) % .0145 + .0145) % .0145 - .00725) * -1 + .0056, abs(y - 1.619) - .017, -z);
  peca('cabeca', 'osso', H(tira(.004, une(.006, cr, ma), ...furos, (x, y, z) => max(dentes(x, y, z), -.006 - une(.006, cr, ma)(x, y, z)), (x, y, z) => max(abs(y - 1.619 - x * x * 2) - .0018, -.012 - une(.006, cr, ma)(x, y, z), -z))), fc, { h: .0038, erro: .0005, borda: .6 });
  peca('pescoco', 'escuro', entre(incha(pescoco, .000), 1.43, 1.60), pesos.cabeca, { h: .0056 }); peca('olhos', 'fogo', H(par(esf([.037, 1.688, .070], .014))), fc, { h: .0036, ao: 0 });
  peca('fogo', 'fogo', H(une(.020, elip([0, 1.770, -.050], [.060, .055, .085]), ...tufos([[[0, 1.800, .030], [.020, 1.905, .020], .030], [[-.030, 1.800, .000], [-.075, 1.930, -.030], .036], [[.030, 1.800, -.010], [.060, 1.985, -.060], .040], [[0, 1.810, -.050], [-.020, 2.030, -.110], .044], [[-.040, 1.770, -.090], [-.090, 1.900, -.170], .036], [[.040, 1.770, -.090], [.085, 1.930, -.190], .036], [[0, 1.730, -.120], [.010, 1.840, -.230], .034]]))), fc, { h: .0050, ao: 0 }); }
g = 'sapo';
{ const c = une(.030, elip([0, 1.668, .012], [.146, .092, .122]), par(esf([.072, 1.752, .034], .052)), elip([0, 1.625, .030], [.118, .062, .100]));
  peca('cabeca', 'couro', une(.02, tira(.005, c, (x, y, z) => max(abs(y - 1.640 + 1.6 * x * x) - .0035, .02 - z, -.012 - c(x, y, z))), entre(pescoco, 1.43, 1.62)), pesos.cabeca, { h: .0050, erro: .0007 });
  peca('papo', 'claro', casca(c, -.004, .0085, (x, y, z) => max(y - 1.632 + 1.6 * x * x, 1.578 - y, .0 - z), .003), fc, { h: .0050 });
  peca('olhos', 'olho', par(esf([.076, 1.760, .052], .040)), fc, { h: .0044, borda: 0 }); peca('pupila', 'preto', par(elip([.080, 1.760, .084], [.024, .012, .010])), fc, { h: .0034, borda: 0 });
  peca('coroa', 'ouro', corta(.003, casca(cil([0, 1.775, -.020], .06, .050, 0), -.004, .008, (x, y, z) => max(1.748 - y, y - 1.800 - .020 * abs(sin(atan2(x, z + .02) * 2.5))), .002), () => -1), fc, { h: .0036 }); }
g = 'tv';
{ const c = caixa([0, 1.690, .000], [.160, .124, .110], .026);
  peca('caixa', 'caixa', une(.012, tira(.004, c, caixa([-.018, 1.692, .115], [.118, .094, .020], .020)), entre(pescoco, 1.43, 1.60)), pesos.cabeca, { h: .0056, borda: .5 }); peca('tela', 'rosto', caixa([-.018, 1.692, .098], [.120, .096, .006], .004), fc, { h: .0080, erro: .0006, ao: 0 });
  peca('botoes', 'detalhe', une(0, ...[1.752, 1.712].map(y => cil([.128, y, .112], .010, .014, .003, giro(90, 0, 0))), ...[0, 1, 2, 3].map(i => caixa([.128, 1.672 - i * .013, .110], [.016, .003, .004], .001))), fc, { h: .0036 });
  peca('antenas', 'metal', une(0, par(cone([.012, 1.810, -.020], [.110, 1.960, -.040], .0045, .0035)), par(esf([.112, 1.962, -.040], .010)), elip([0, 1.812, -.020], [.036, .016, .030])), fc, { h: .0036 }); }
g = 'abobora';
{ const c0 = elip([0, 1.675, .000], [.150, .118, .144]), c = (x, y, z) => c0(x, y, z) + .010 * (.5 - .5 * cos(atan2(x, z) * 9)) * suave(.02, .08, hypot(x, z)) + .018 * Math.exp(-((x * x + z * z) / .0016)) * (y > 1.7 ? 1 : 0), tri = (cx, cy, r, s) => (x, y) => { const X = abs(x) - cx, Y = y - cy; return max(-Y - r * .5, (Y * .5 + abs(X) * .866) - r * .5 + s * X * .2); };
  const boca = (x, y) => { const Y = y - 1.632 - 2.4 * x * x; return max(abs(Y) - .017 + .012 * suave(.05, .09, abs(x)), abs(x) - .088, -(max(abs(abs(x) - .026) - .010, Y > 0 ? .0 - (Y - .002) : -9))); };
  const fur = (x, y, z) => max(min(tri(.050, 1.702, .036, .4)(x, y), tri(0, 1.668, .015, 0)(x, y), boca(x, y)), .02 - z);
  peca('cabeca', 'casca', une(.014, tira(.004, c, (x, y, z) => max(fur(x, y, z), -.014 - c(x, y, z))), entre(pescoco, 1.43, 1.60)), pesos.cabeca, { h: .0044, erro: .0007, borda: .5 }); peca('luz', 'luz', casca(c, -.018, .008, (x, y, z) => fur(x, y, z) - .004, .002), fc, { h: .0050, ao: 0 });
  peca('cabo', 'cabo', une(.01, tubo(curva([[0, 1.770, 0], [.004, 1.815, -.004], [.030, 1.850, -.010]], 8), [.022, .012]), elip([0, 1.782, 0], [.040, .010, .040])), fc, { h: .0046 }); }
g = 'capivara';
{ const c = une(.035, elip([0, 1.692, -.030], [.086, .084, .102]), caixa([0, 1.662, .068], [.060, .058, .088], .040), elip([0, 1.625, .010], [.066, .055, .070]));
  peca('cabeca', 'pelo', une(.02, tira(.004, dobra(c, .0012, 130, 2), (x, y, z) => max(abs(y - 1.628 + abs(x) * .16) - .0025, .075 - z, -.010 - c(x, y, z))), par(elip([.066, 1.766, -.050], [.022, .024, .014], giro(0, 30, -20))), entre(incha(pescoco, .012), 1.43, 1.62)), pesos.cabeca, { h: .0048, erro: .0007 });
  peca('nariz', 'escuro', corta(.004, casca(c, -.002, .006, (x, y, z) => max(.128 - z, 1.672 - y, abs(x) - .042), .004), () => -1), fc, { h: .0038 }); peca('olhos', 'olho', par(elip([.068, 1.722, .040], [.012, .013, .013])), fc, { h: .0030, borda: 0 }); peca('brilho', 'branco', par(esf([.074, 1.729, .050], .0036)), fc, { h: .0018, ao: 0 });
  peca('laranja', 'laranja', dobra(esf([0, 1.822, -.030], .052), .0008, 200, 1), fc, { h: .0050 }); peca('folha', 'folha', une(.003, cone([0, 1.872, -.030], [.004, 1.888, -.030], .0045, .0035), elip([.022, 1.886, -.030], [.022, .004, .011], giro(0, 0, 20))), fc, { h: .0030 }); }
g = 'cacto';
{ const c0 = cone([0, 1.600, .002], [0, 1.775, .002], .112, .104), c = (x, y, z) => c0(x, y, z) + .009 * (.5 - .5 * cos(atan2(x, z) * 12)) * suave(.10, .02, z > 0 && abs(x) < .075 ? .09 : 0) * (z > .05 && abs(x) < .085 ? .0 : 1), b = (s, y) => tubo(curva([[s * .095, y, 0], [s * .165, y + .005, 0], [s * .178, y + .090, 0]], 10), [.030, .026], .01);
  peca('cabeca', 'rosto', une(.02, c, b(1, 1.660), b(-1, 1.700), entre(pescoco, 1.43, 1.60)), pesos.cabeca, { h: .0050, erro: .0007 });
  const E = []; for (let i = 0; i < 44; i++) { const a = 1.0 + (i % 11) * .43, y = 1.600 + floorDiv(i, 11) * .062 + (i % 2) * .03, r = .102; E.push(cone([sin(a) * r, y, cos(a) * r], [sin(a) * (r + .024), y + .004, cos(a) * (r + .024)], .0030, .0008)); }
  peca('espinhos', 'branco', une(0, ...E), fc, { h: .0030, ao: 0 });
  peca('flor', 'flor', une(.004, ...[0, 1, 2, 3, 4, 5].map(i => elip([.030 + sin(i * 1.047) * .024, 1.888, .010 + cos(i * 1.047) * .024], [.017, .008, .017], giro(0, 0, 0)))), fc, { h: .0036 }); peca('miolo', 'ouro', esf([.030, 1.894, .010], .012), fc, { h: .0032 }); }
g = 'moicano';
peca('lados', 'raspado', H(couroCab(1.742, .085, .0075)), fc, { h: .0042 });
peca('cabelo', 'cabelo', H(dobra(une(.012, casca(gente, -.004, .030, (x, y, z) => max(abs(x) - .034 + max(0, -z) * .1, 1.752 - .10 * suave(.05, -.09, z) - y), .012), ...tufos([[[0, 1.800, .060], [.012, 1.858, .098], .024], [[0, 1.812, .030], [-.008, 1.880, .050], .026], [[0, 1.815, -.010], [.006, 1.885, -.004], .026], [[0, 1.805, -.050], [-.006, 1.872, -.068], .026], [[0, 1.770, -.090], [.004, 1.815, -.135], .024]])), .002, 80, 4)), fc, { h: .0046, borda: .6 });
peca('brinco', 'ouro', H(par(esf([.096, 1.640, -.006], .0055))), fc, { h: .0026 });
g = 'cavaleiro';
{ const el = une(.02, elip([0, 1.710, -.004], [.112, .112, .124]), cil([0, 1.625, .000], .072, .106, .02)), fr = (x, y, z) => z > 0;
  const fenda = (x, y, z) => max(min(max(abs(y - 1.690) - .0085, abs(x) - .084), ...[0, 1, 2].map(i => max(abs(abs(x) - .034 - i * .014) - .0032, abs(y - 1.622) - .020))), .02 - z);
  peca('cabeca', 'metal', une(.012, tira(.002, el, (x, y, z) => max(fenda(x, y, z), -.014 - el(x, y, z))), entre(incha(pescoco, .010), 1.43, 1.60)), pesos.cabeca, { h: .0044, erro: .0006, borda: .5 });
  peca('fundo', 'preto', casca(el, -.018, .008, (x, y, z) => fenda(x, y, z) - .004, .002), fc, { h: .0050 });
  peca('cruz', 'ouro', casca(el, -.002, .008, (x, y, z) => max(min(max(abs(x) - .009, y - 1.785), max(min(abs(y - 1.708), abs(y - 1.672)) - .007, abs(x) - .098)), -z), .002), fc, { h: .0038 }); peca('aro', 'ouro', entre(incha(el, .006), 1.553, 1.572, .003), fc, { h: .0044 });
  peca('pluma', 'pluma', dobra(corta(.01, tubo(curva([[0, 1.815, .030], [0, 1.905, -.010], [0, 1.900, -.110], [0, 1.790, -.190], [0, 1.660, -.200]], 14), [.030, .044], .01), x => abs(x) - .024), .004, 70, 3), fc, { h: .0052, borda: .6 }); }
g = 'farao';
{ const n = une(.022, casca(gente, -.004, .022, (x, y, z) => 1.738 - .24 * suave(.040, -.02, z) - y, .008), par(corta(.006, cone([.092, 1.735, -.010], [.128, 1.500, .040], .030, .046), (x, y, z) => abs(z - .010 + (1.7 - y) * -.14) - .026)));
  peca('manto', 'manto', H(n), fc, { h: .0052 }); peca('testa', 'ouro', H(casca(gente, .002, .024, (x, y, z) => max(abs(y - 1.742 + .24 * suave(.040, -.02, z)) - .009, -.02 - z), .004)), fc, { h: .0044 });
  peca('cobra', 'ouro', H(une(.006, tubo(curva([[0, 1.745, .108], [0, 1.775, .122], [0, 1.800, .112], [0, 1.812, .130]], 10), [.010, .007], .003), elip([0, 1.782, .118], [.017, .022, .006]))), fc, { h: .0034 }); peca('barba', 'ouro', H(cone([0, 1.560, .078], [0, 1.500, .092], .011, .014)), fc, { h: .0036 }); }
g = 'zumbi';
peca('cabelo', 'cabelo', H(une(.012, casca(gente, -.004, .012, (x, y, z) => max(1.748 - .13 * suave(.045, -.03, z) - y, -.022 - x + (y > 1.74 ? 0 : -9)), .008), ...tufos([[[.050, 1.780, .050], [.085, 1.810, .105], .020], [[.070, 1.765, .000], [.135, 1.805, .010], .024], [[.020, 1.795, .020], [.045, 1.850, .050], .022], [[.060, 1.740, -.060], [.130, 1.760, -.105], .026], [[0, 1.750, -.090], [.010, 1.790, -.165], .028], [[-.060, 1.710, -.070], [-.120, 1.700, -.110], .024], [[.030, 1.800, -.030], [.050, 1.865, -.050], .024]]))), fc, { h: .0046, borda: .5 });
peca('cerebro', 'cerebro', H(corta(.004, (x, y, z) => elip([-.034, 1.768, -.004], [.062, .056, .082])(x, y, z) - .004 * sin(x * 190 + 3 * sin(z * 90)) * sin(z * 150 + 2 * sin(y * 120)), (x, y, z) => 1.750 - y, x => x - .004)), fc, { h: .0036, borda: .8 });
g = 'pipoca';
{ const cx = (x, y, z) => { const e = .100 + (y - 1.67) * .22; return max(smax(abs(x) - e, abs(z) - e, .02), abs(y - 1.665) - .105) * .97; }, B = [[0, 1.792, .040, .046], [.062, 1.790, .040, .042], [-.062, 1.788, .044, .043], [.070, 1.788, -.040, .044], [-.066, 1.790, -.044, .044], [0, 1.800, -.050, .046], [.034, 1.842, .012, .042], [-.034, 1.846, .006, .043], [0, 1.884, -.010, .036], [.100, 1.775, .000, .032], [-.102, 1.774, .000, .032], [.030, 1.775, .092, .032], [-.036, 1.774, .092, .031]];
  peca('caixa', 'rosto', une(.012, cx, entre(pescoco, 1.43, 1.58)), pesos.cabeca, { h: .0060, erro: .0007, borda: .5 }); peca('pipoca', 'pipoca', (x, y, z) => { let d = 9; for (const [a, b, c, r] of B) d = smin(d, hypot(x - a, y - b, z - c) - r - .006 * sin(x * 88 + a * 90) * sin(y * 88 + b * 50) * sin(z * 88 + c * 70), .004); return d; }, fc, { h: .0050, borda: .3 }); 
  peca('listras', 'listra', casca(cx, -.004, .0085, (x, y, z) => { const e = .100 + (y - 1.67) * .22, u = abs(x) > abs(z) ? z / e : x / e; return max((Math.min(abs(abs(u) - .76) - .13, abs(x) > abs(z) || z < 0 ? abs(u) - .14 : 9)) * e, 1.572 - y, y - 1.764); }), fc, { h: .0050, ao: 0 }); }
g = 'robo';
{ const c = une(.01, caixa([0, 1.690, .000], [.112, .100, .104], .030), caixa([0, 1.592, .010], [.080, .026, .084], .014));
  peca('cabeca', 'lata', une(.008, tira(.004, c, caixa([0, 1.708, .108], [.086, .038, .022], .018)), entre(incha(pescoco, .002), 1.43, 1.58)), pesos.cabeca, { h: .0050, borda: .6 }); peca('fundo', 'preto', caixa([0, 1.708, .086], [.090, .042, .008], .004), fc, { h: .0070 });
  peca('olhos', 'luz', par(cil([.040, 1.708, .096], .008, .024, .004, giro(90, 0, 0))), fc, { h: .0036, ao: 0 }); peca('grade', 'metal', une(0, ...[-2, -1, 0, 1, 2].map(i => caixa([i * .022, 1.628, .104], [.007, .016, .008], .003)), par(cil([.118, 1.690, 0], .016, .034, .006, giro(0, 0, 90))), cone([0, 1.780, 0], [0, 1.850, 0], .006, .005)), fc, { h: .0040 });
  peca('bola', 'luz', une(0, esf([0, 1.862, 0], .018), par(cil([.135, 1.690, 0], .004, .018, .002, giro(0, 0, 90)))), fc, { h: .0038, ao: 0 }); peca('rebites', 'metal', une(0, ...[[.088, 1.768], [.088, 1.620]].map(([x, y]) => par(esf([x, y, .100], .0075)))), fc, { h: .0030 }); }
g = 'lava';
peca('cabeca', 'pedra', une(.012, H(tira(.006, une(.03, elip([0, 1.712, -.012], [.100, .100, .112]), elip([0, 1.630, .022], [.080, .070, .080]), par(elip([.040, 1.712, .078], [.034, .014, .026], giro(0, 0, 16)))), par(elip([.038, 1.685, .100], [.026, .012, .03], giro(0, 0, 16))), (x, y, z) => max(abs(y - 1.622 - .012 * sin(x * 160)) - .007, abs(x) - .044, .05 - z))), pesc), pesos.cabeca, { h: .0044, erro: .0007, borda: .9 });
peca('olhos', 'luz', H(une(0, par(elip([.038, 1.685, .078], [.024, .012, .014], giro(0, 0, 16))), elip([0, 1.622, .072], [.044, .010, .014]))), fc, { h: .0036, ao: 0 });
peca('chifres', 'chifre', H(par(tubo(curva([[.070, 1.765, .010], [.140, 1.800, .010], [.175, 1.880, .040], [.150, 1.955, .070]], 14), [.030, .004], .004))), fc, { h: .0046, borda: .6 });
g = 'saturno';
peca('planeta', 'planeta', une(.02, esf([0, 1.690, .000], .138), entre(pescoco, 1.43, 1.60)), pesos.cabeca, { h: .0062, erro: .0006 }); peca('olhos', 'luz', casca(esf([0, 1.690, 0], .138), -.004, .006, (x, y, z) => max(hypot((abs(x) - .044) / .8, (y - 1.738) / 1.5) - .017, -z), .002), fc, { h: .0036, ao: 0 });
peca('anel', 'anel', corta(.001, toro([0, 1.690, 0], .215, .040, giro(20, 0, -12)), (x, y, z) => { const { Y } = giro(20, 0, -12); return abs(x * Y[0] + (y - 1.69) * Y[1] + z * Y[2]) - .0045; }), fc, { h: .0056, ao: 0 }); peca('anel2', 'anel2', corta(.001, toro([0, 1.690, 0], .204, .010, giro(20, 0, -12)), (x, y, z) => { const { Y } = giro(20, 0, -12); return abs(x * Y[0] + (y - 1.69) * Y[1] + z * Y[2]) - .0062; }), fc, { h: .0044, ao: 0 });
peca('luas', 'lua', une(0, esf([.225, 1.835, .060], .026), esf([-.215, 1.800, -.090], .018)), fc, { h: .0044, ao: 0 });
g = 'dragao';
{ const c = une(.030, elip([0, 1.710, -.018], [.094, .088, .108]), cone([0, 1.680, .040], [0, 1.660, .168], .068, .044), par(elip([.048, 1.738, .046], [.030, .016, .044], giro(0, 0, 18))), par(elip([.024, 1.690, .196], [.018, .014, .018]))), que = une(.02, cone([0, 1.625, .010], [0, 1.622, .150], .052, .030), elip([0, 1.640, -.020], [.070, .060, .070]));
  peca('cabeca', 'escama', une(.02, tira(.006, une(.010, c, que), (x, y, z) => max(abs(y - 1.638 - .010 * suave(.08, .16, z)) - .0045, .060 - z)), entre(incha(pescoco, .010), 1.43, 1.62)), pesos.cabeca, { h: .0046, erro: .0007, borda: .5 });
  peca('olhos', 'luz', par(elip([.058, 1.712, .080], [.020, .011, .024], giro(0, 20, 22))), fc, { h: .0034, ao: 0 });
  peca('chifres', 'chifre', une(0, par(tubo(curva([[.050, 1.775, -.030], [.085, 1.850, -.080], [.110, 1.890, -.170], [.090, 1.960, -.240]], 14), [.024, .004], .003)), par(tubo(curva([[.085, 1.690, -.040], [.135, 1.690, -.080], [.155, 1.720, -.140]], 10), [.018, .003], .003)), ...[[1.790, .020], [1.800, -.030], [1.780, -.080], [1.735, -.115]].map(([y, z], i) => cone([0, y, z], [0, y + .050 - i * .008, z - .040 - i * .008], .015, .002)), cone([0, 1.700, .170], [0, 1.740, .180], .012, .002)), fc, { h: .0044, borda: .6 });
  peca('dentes', 'dente', par(une(0, ...[0, 1, 2, 3].map(i => cone([.044 - i * .006, 1.654, .110 + i * .026], [.045 - i * .006, 1.630, .112 + i * .026], .0060, .001)))), fc, { h: .0028 }); }
g = 'rainha';
{ const m = (p, a, b) => tubo(curva(p, 12), [a, b], .004); peca('cabelo', 'cabelo', H(une(.016, couroCab(1.745, .190, .016), m([[-.020, 1.790, .080], [.030, 1.745, .100], [.070, 1.705, .078], [.086, 1.670, .054]], .019, .007), m([[-.020, 1.790, .078], [-.056, 1.745, .084], [-.080, 1.695, .058]], .018, .007), par(m([[.030, 1.790, .070], [.085, 1.755, .066], [.104, 1.690, .030], [.094, 1.600, .030], [.110, 1.530, .046]], .020, .007)), ...[0, 1, 2, 3, 4].map(i => elip([.012 * sin(i * 2), 1.700 - i * .048, -.108 - i * .006], [.046 - i * .005, .034, .036 - i * .003])))), fc, { h: .0048, borda: .6 });
  peca('coroa', 'cristal', H(une(.003, casca(gente, .008, .010, (x, y, z) => max(abs(y - 1.772 + z * .10) - .008, -.05 - z), .002), ...[-3, -2, -1, 0, 1, 2, 3].map(i => { const a = i * .42, r = .092, h = .115 - abs(i) * .022, q = 1.768 - cos(a) * .008; return corta(0, cone([sin(a) * r, q, cos(a) * r - .010], [sin(a) * (r + .026), q + h, cos(a) * (r + .026) - .010], .013, .0015), () => -1); }))), fc, { h: .0040, ao: .3 });
  peca('joia', 'joia', H(elip([0, 1.768, .108], [.011, .015, .008])), fc, { h: .0030, ao: 0 }); }
g = 'tubarao';
{ const c = une(.035, elip([0, 1.695, -.010], [.112, .112, .126]), cone([0, 1.730, .040], [0, 1.752, .168], .078, .020)), bc = (x, y, z) => max(abs(y - 1.652 + 1.5 * x * x) - .021 + 1.8 * x * x, abs(x) - .092, -z);
  peca('cabeca', 'couro', une(.012, tira(.004, c, (x, y, z) => max(bc(x, y, z), -.026 - c(x, y, z))), corta(.006, elip([0, 1.830, -.060], [.040, .100, .070], giro(-28, 0, 0)), x => abs(x) - .012), entre(incha(pescoco, .010), 1.43, 1.62)), pesos.cabeca, { h: .0048, erro: .0007 });
  peca('barriga', 'claro', casca(c, -.004, .0085, (x, y, z) => max(y - 1.700 + abs(x) * .3, 1.590 - y, -bc(x, y, z) + .001, .0 - z), .003), fc, { h: .0046 }); peca('boca', 'boca', casca(c, -.034, .012, (x, y, z) => bc(x, y, z) - .004, .002), fc, { h: .0054 });
  const D = []; for (let i = -5; i <= 5; i++) { const x = i * .0155, y = 1.652 - 1.5 * x * x, z = .100 - x * x * 3.6; D.push(cone([x, y + .022 - 1.8 * x * x, z], [x, y + .003, z + .003], .0068, .001)); if (i % 2 === 0) D.push(cone([x, y - .022 + 1.8 * x * x, z - .004], [x, y - .005, z - .002], .0062, .001)); } peca('dentes', 'dente', une(0, ...D), fc, { h: .0028 });
  peca('olhos', 'olho', par(elip([.082, 1.745, .062], [.012, .018, .018])), fc, { h: .0034, borda: 0 }); peca('brilho', 'dente', par(esf([.091, 1.752, .070], .0045)), fc, { h: .0020, ao: 0 }); }

// ======================================================= mais roupas =======================================================
g = 'moletom';
{ const base = une(.045, tronco, elip([0, 1.07, -.002], [.138, .18, .108]), mangas(.052, .064, .062, .048)), f = dobra(incha(base, .012), .0050, 23, 11);
  peca('corpo', 'moletom', une(.008, tira(.006, ateBraco(acima(f, .955), .490), gola(.080, 1.515)), tira(.012, une(.02, toro([0, 1.482, -.020], .100, .030, giro(16, 0, 0), 1, .95), elip([0, 1.435, -.122], [.100, .080, .036], giro(14, 0, 0))), (x, y, z) => smax(abs(x) - .030 - (1.50 - y) * .1, .03 - z, .01))), vestidoLongo, { h: .0058 });
  peca('bolso', 'moletom2', casca(incha(base, .012), .000, .010, (x, y, z) => max(abs(x) - .088 + max(0, y - 1.06) * .9, 1.000 - y, y - 1.115, -z), .005), pesos.vestido, { h: .0050 }); peca('cos', 'moletom2', tronquinho(dobra(incha(base, .014), .002, 120, 1), .925, .965, .008), vestidoLongo, { h: .0052 }); peca('punho', 'moletom2', noTrecho(incha(mangas(.05, .05, .052, .040), .006), .486, .532), pesos.braco, { h: .0046 });
  peca('cordao', 'cordao', par(tubo([[.030, 1.462, .080], [.034, 1.400, .112], [.036, 1.330, .124]], .0042)), fixo('peito'), { h: .0032 }); peca('gola', 'camisa', une(.006, acima(entre(incha(tronco, .004), 1.30, 1.485), 1.38), toro([0, 1.474, -.010], .064, .010, giro(10, 0, 0), 1.0, .98)), pesos.vestido, { h: .0050 }); }
g = 'tatico';
{ const base = une(.045, tronco, elip([0, 1.07, -.002], [.126, .17, .096]), mangas(.049, .053, .050, .038));
  peca('camisa', 'camisa', tira(.006, ateBraco(acima(dobra(incha(base, .009), .0036, 26, 12), .95), .510), gola(.070, 1.520, .060)), vestidoLongo, { h: .0056 });
  const cv = tronquinho(incha(une(.045, tronco, elip([0, 1.07, -.002], [.128, .17, .098])), .024), 1.035, 1.435, .010); peca('colete', 'colete', une(.006, tira(.008, cv, par(cil([.226, 1.395, -.01], .4, .105, 0, giro(90, 0, 0)))), par(corta(.004, incha(tronco, .020), (x, y, z) => max(abs(x - .092) - .026, 1.40 - y)))), pesos.vestido, { h: .0054 });
  peca('bolsos', 'colete2', une(.002, ...[-1, 0, 1].map(i => caixa([i * .068, 1.115, .136 - abs(i) * .012], [.029, .050, .018], .008, giro(0, i * 16, 0))), caixa([-.062, 1.290, .128], [.036, .030, .012], .006, giro(-6, -14, 0))), pesos.tronco, { h: .0046, borda: .5 }); peca('abas', 'alca', une(.002, ...[-1, 0, 1].map(i => caixa([i * .070, 1.152, .142 - abs(i) * .012], [.031, .014, .016], .005, giro(0, i * 16, 0)))), pesos.tronco, { h: .0042 });
  peca('radio', 'alca', une(.003, caixa([.080, 1.325, .122], [.017, .034, .013], .005, giro(-10, 18, 0)), cone([.088, 1.350, .118], [.094, 1.430, .108], .0042, .003)), fixo('peito'), { h: .0036 }); peca('cinto', 'alca', entre(incha(une(.045, tronco, elip([0, 1.0, -.002], [.126, .12, .094])), .016), .985, 1.025, .004), pesos.perna, { h: .0050 }); }
g = 'astro';
{ const base = une(.05, tronco, elip([0, 1.12, -.002], [.140, .20, .112]), mangas(.056, .062, .060, .052)), gomo = (f, a) => (x, y, z) => { const s = s0(abs(x), y, z); return f(x, y, z) - .004 * a * abs(sin(noBraco(abs(x), y) < 0 ? s * 52 : y * 46)); };
  peca('traje', 'traje', tira(.006, ateBraco(acima(gomo(incha(base, .012), 1), .94), .500), gola(.082, 1.53, .060)), vestidoLongo, { h: .0058 }); peca('gola', 'detalhe', toro([0, 1.500, -.010], .108, .018, giro(6, 0, 0), 1, .96), fixo('peito'), { h: .0050 });
  peca('painel', 'metal', caixa([0, 1.290, .128], [.070, .052, .020], .010, giro(-4, 0, 0)), fixo('peito'), { h: .0050, borda: .5 }); peca('luzes', 'luz', une(0, caixa([-.030, 1.302, .147], [.024, .018, .006], .003), ...[0, 1, 2].map(i => cil([.018 + i * .018, 1.305, .148], .005, .006, .002, giro(90, 0, 0)))), fixo('peito'), { h: .0034, ao: 0 }); peca('faixas', 'detalhe', noTrecho(incha(base, .018), .180, .215, .005), pesos.braco, { h: .0048 }); peca('punho', 'detalhe', noTrecho(incha(mangas(.05, .05, .052, .046), .010), .480, .515), pesos.braco, { h: .0048 });
  const pr = une(.03, incha(par(perna, .012), .014), incha(cintB, .010)); peca('calca', 'traje', entre((x, y, z) => pr(x, y, z) - .004 * abs(sin(y * 46)), .165, 1.030), pesos.perna, { h: .0060, erro: .0012 }); peca('joelheira', 'detalhe', chapa(incha(perna, .012), (x, y, z) => max(hypot(x - .101, y - .497) - .046, -z), .010, .006), fixo('joelhoE'), { h: .0046, ...LADOS });
  peca('bota', 'detalhe', une(.014, abaixo(incha(peForma, .0125), .140), entre(incha(pernaB, .018), .08, .200)), pesos.pe, { h: .0050, ...LADOS }); peca('sola', 'metal', corta(.003, incha(peForma, .0165), (x, y) => max(y - .026, .001 - y)), pesos.pe, { h: .0046, ...LADOS }); }
g = 'espinho'; // pontas para pôr em cima das ombreiras (dragão, lava)
peca('ombro', 'chifre', une(.006, cone([.205, 1.480, -.024], [.265, 1.600, -.040], .030, .002), cone([.250, 1.450, -.024], [.345, 1.525, -.040], .026, .002), cone([.170, 1.485, -.050], [.190, 1.575, -.090], .022, .002)), fixo(['ombroE', .45], ['bracoE', .55]), { h: .0046, ...LADOS });
g = 'ninja'; peca('fundo', 'malha', une(.004, soBracos(incha(bracoTodo, .0045)), soPeito(incha(tronco, .002))), pesos.vestido, { h: .0056 });
g = 'noob'; // a skin de quem acabou de chegar: tigelinha, camiseta com a etiqueta pendurada, meia com chinelo
peca('cabelo', 'cabelo', H(corta(.007, dobra(elip([0, 1.742, -.014], [.113, .108, .126]), .0016, 80, 1), (x, y, z) => 1.722 - .046 * suave(.050, .015, z) - .020 * suave(-.02, -.08, z) + .004 * sin(x * 95) - y)), fc, { h: .0046 });
peca('tufo', 'cabelo', H(une(.004, ...tufos([[[0, 1.838, -.030], [-.030, 1.905, -.045], .012], [[.006, 1.838, -.030], [.022, 1.918, -.020], .012], [[.004, 1.836, -.036], [.046, 1.880, -.052], .010]]))), fc, { h: .0038 });
{ const base = une(.045, tronco, elip([0, 1.02, -.004], [.158, .24, .126]), par(cone(ombro, cotovelo, .050, .066))), cam = dobra(incha(base, .011), .0024, 24, 4);
  peca('camiseta', 'camiseta', tira(.006, ateBraco(acima(cam, .915), .115), gola(.090, 1.505)), vestidoLongo, { h: .0056 }); }
peca('etiqueta', 'papel', caixa([.030, 1.385, -.146], [.024, .036, .0022], .001), fixo('peito'), { h: .0030, ao: 0 }); peca('fio', 'fio', une(.001, cone([.012, 1.490, -.112], [.024, 1.440, -.140], .0024, .0024), cone([.024, 1.440, -.140], [.030, 1.415, -.145], .0024, .0024)), fixo('peito'), { h: .0024, ao: 0 });
peca('meia', 'meia', une(.012, incha(peForma, .0060), entre(dobra(incha(pernaB, .0065), .0016, 60, 1), .07, .235)), pesos.pe, { h: .0046, ...LADOS });
peca('chinelo', 'sola', corta(.004, incha(peForma, .0170), (x, y) => max(y - .022, .001 - y)), pesos.pe, { h: .0044, ...LADOS });
peca('tira', 'tira', corta(.003, incha(peForma, .0125), (x, y, z) => max(.012 - y, abs(z - .072 + (y - .05) * .5) - .034)), pesos.pe, { h: .0040, ...LADOS });

g = 'caramelo'; // a skin de quem compartilha o jogo: o vira-lata caramelo, de bandana e plaquinha
{ const cr = une(.045, elip([0, 1.716, -.016], [.110, .100, .108]), elip([0, 1.655, .022], [.092, .062, .078])), foc0 = une(.024, elip([0, 1.646, .088], [.046, .036, .050]), par(elip([.024, 1.637, .108], [.030, .027, .032])), elip([0, 1.610, .078], [.036, .020, .040])), foc = tira(.003, foc0, (x, y, z) => max(abs(y - 1.622 - 5 * x * x) - .0032, .070 - z), (x, y, z) => max(abs(x) - .0020, y - 1.652, 1.622 - y, .10 - z));
  peca('cabeca', 'pelo', une(.02, cr, par(elip([.072, 1.632, .004], [.034, .034, .040])), entre(incha(pescoco, .004), 1.485, 1.62)), pesos.cabeca, { h: .0046, erro: .0006, borda: .15 });
  peca('focinho', 'claro', foc, fc, { h: .0030, erro: .0003 });
  peca('testa', 'claro', casca(cr, -.002, .005, (x, y, z) => max(abs(x) - .013 - .020 * suave(1.735, 1.665, y), y - 1.792, .02 - z), .004), fc, { h: .0036, ao: 0 });
  peca('nariz', 'escuro', une(.010, par(elip([.010, 1.668, .134], [.015, .011, .012])), elip([0, 1.658, .137], [.010, .010, .009])), fc, { h: .0030, ao: .4 });
  peca('olhos', 'olho', par(elip([.049, 1.712, .080], [.0215, .0265, .0145], giro(-6, 26, 0))), fc, { h: .0030, borda: 0, ao: .3 });
  peca('brilho', 'branco', par(une(0, elip([.047, 1.722, .0935], [.0068, .0080, .0036], giro(-6, 20, 0)), esf([.057, 1.703, .0895], .0034))), fc, { h: .0018, ao: 0 });
  peca('sobra', 'claro', par(elip([.044, 1.755, .083], [.013, .0075, .008], giro(-20, 20, 14))), fc, { h: .0028, ao: 0 });
  peca('orelhas', 'orelha', par(une(.012, elip([.088, 1.792, -.022], [.030, .036, .016], giro(0, 25, -38)), elip([.122, 1.772, -.006], [.018, .046, .030], giro(8, 0, 20)), elip([.134, 1.738, .002], [.013, .034, .024], giro(6, 0, 6)))), fc, { h: .0040, erro: .0006 });
  peca('topete', 'pelo', une(.006, cone([0, 1.808, -.010], [.016, 1.838, .012], .013, .003), cone([-.012, 1.806, -.016], [-.012, 1.836, -.006], .012, .003), cone([.016, 1.806, -.024], [.034, 1.828, -.022], .011, .003)), fc, { h: .0034 });
  peca('lingua', 'lingua', une(.004, elip([.010, 1.600, .112], [.0135, .024, .0060], giro(-10, 0, 0)), elip([.010, 1.617, .104], [.013, .007, .014])), fc, { h: .0028, ao: .3 }); }
{ const base = une(.045, tronco, elip([0, 1.07, -.002], [.138, .18, .108])), pano = incha(base, .019);
  peca('bandana', 'pano', une(.014, dobra(toro([0, 1.522, .004], .070, .021, giro(16, 0, 0), 1, 1.0), .0016, 40, 2), elip([0, 1.486, .082], [.058, .026, .026], giro(24, 0, 0)), casca(pano, .002, .010, (x, y, z) => max(abs(x) - .098 * suave(1.262, 1.480, y) - .004, 1.268 - y, y - 1.490, .01 - z), .004)), fixo('peito'), { h: .0042 });
  peca('no', 'pano', une(.006, elip([0, 1.545, -.092], [.018, .016, .015]), par(elip([.036, 1.530, -.106], [.032, .015, .009], giro(0, 0, -34)))), fixo('peito'), { h: .0036 });
  peca('placa', 'ouro', casca(pano, .010, .009, (x, y) => { const a = abs(x), Y = y - 1.400; return min(hypot(a - .0100, Y - .006) - .0135, max((a + abs(Y + .0035)) * .7071 - .0172, Y - .007)); }, .002), fixo('peito'), { h: .0026, ao: 0 }); }
peca('rabo', 'pelo', tubo(curva([[0, .985, -.095], [.004, 1.010, -.150], [.012, 1.070, -.192], [.020, 1.140, -.190], [.026, 1.185, -.150]], 20), [.022, .030, .036, .032, .012], .01), fixo('quadril'), { h: .0044 });
peca('ponta', 'claro', tubo(curva([[.0215, 1.150, -.184], [.024, 1.176, -.164], [.027, 1.194, -.140]], 10), [.0325, .027, .010], .01), fixo('quadril'), { h: .0040 });

// ======================================================= personagens de estilo anime: Lila, Téo e Nina =======================================================
const mexa = (p, a, b, n = 12) => tubo(curva(p, n), [a, b], .004);
g = 'lila'; // duas marias-chiquinhas, laço, saia de prega e meia alta
peca('cabelo', 'cabelo', H(une(.014, couroCab(1.752, .175, .017), mexa([[-.012, 1.785, .080], [.030, 1.742, .101], [.060, 1.698, .088], [.066, 1.672, .078]], .021, .005), mexa([[-.012, 1.785, .078], [-.040, 1.740, .096], [-.062, 1.695, .084], [-.070, 1.668, .072]], .020, .005), mexa([[.004, 1.785, .082], [.004, 1.740, .106], [-.010, 1.700, .106]], .019, .004), par(mexa([[.072, 1.745, .040], [.092, 1.690, .034], [.092, 1.630, .036], [.084, 1.590, .044]], .016, .004)))), fc, { h: .0046, borda: .6 });
peca('chiquinha', 'cabelo', H(par(une(.010, elip([.098, 1.768, -.060], [.030, .030, .030]), mexa([[.108, 1.772, -.064], [.165, 1.770, -.080], [.190, 1.690, -.090], [.178, 1.590, -.092], [.196, 1.500, -.084]], .036, .008, 16), mexa([[.108, 1.766, -.074], [.150, 1.740, -.104], [.164, 1.660, -.112], [.150, 1.570, -.108]], .028, .006, 14)))), fc, { h: .0052, borda: .6 });
peca('laco', 'laco', H(par(une(.004, elip([.106, 1.794, -.046], [.011, .012, .011]), ...[-1, 1].map(l => corta(.004, tira(.003, cone([.106 + l * .004, 1.794, -.046], [.106 + l * .034, 1.808, -.046], .005, .019), elip([.106 + l * .031, 1.807, -.046], [.011, .009, .03])), (x, y, z) => abs(z + .046) - .0085))))), fc, { h: .0032 });
{ const q = incha(une(.05, cintB, par(pernaC)), .016), BAINHA = .668; // saia de verdade: um pano só em volta das duas pernas, oco só na barra (fechada por dentro, não aparece nada no pulo nem agachada)
  const pano = (x, y, z) => { const t = suave(1.000, .640, y), v = min(1, max(0, (1.000 - y) / .33)), X = max(0, abs(x) - (.040 + .054 * t)); return (hypot(X, z - .004) - (.096 + .038 * v) - .0065 * v * sin(atan2(x * .72, z) * 20)) * .86; }, cheia = une(.022, q, pano);
  const pesoSaia = p => { const [x, y, z] = p, e = suave(-.040, .040, x), u = suave(-.075, .085, .905 - y + z * .22), m = 2 * min(u, 1 - u), c = max(0, 2 * u - 1), o = max(0, 1 - 2 * u); return [['quadril', o], ['virilE', m * e], ['virilD', m * (1 - e)], ['coxaE', c * e], ['coxaD', c * (1 - e)]]; };
  peca('coxas', 'pele', entre(par(perna), .425, .745), pesos.perna, { h: .0054, erro: .0010 });
  peca('saia', 'saia', tira(.004, entre(cheia, BAINHA, 1.005, .003), corta(.004, incha(cheia, -.010), (x, y) => y - BAINHA - .040)), pesoSaia, { h: .0052, borda: .4 });
  g = 'gelada'; peca('saia', 'saia', tira(.004, entre(cheia, .700, 1.005, .003), corta(.004, incha(cheia, -.010), (x, y) => y - .740)), pesoSaia, { h: .0052, borda: .4 }); g = 'lila';
  peca('cos', 'barra', entre(incha(une(.05, tronco, cintB), .016), .988, 1.022, .006), vestidoLongo, { h: .0050 }); }
peca('meiao', 'meia', entre(incha(pernaB, .0058), .080, .455), pesos.perna, { h: .0046, ...LADOS }); peca('listra', 'barra', entre(incha(pernaB, .0082), .408, .436, .003), pesos.perna, { h: .0042, ...LADOS });
g = 'teo'; // coque, barba cheia e óculos
peca('cabelo', 'cabelo', H(une(.012, dobra(couroCab(1.754, .110, .011), .0013, 90, 2), dobra(elip([0, 1.815, -.075], [.036, .034, .036]), .0016, 90, 3))), fc, { h: .0044, borda: .6 }); peca('elastico', 'elastico', H(toro([0, 1.795, -.066], .026, .006, giro(-40, 0, 0))), fc, { h: .0034 });
peca('barba', 'cabelo', H(tira(.007, une(.012, casca(gente, -.004, .010, (x, y, z) => { const X = abs(x); return max(y - (1.606 + .010 * suave(.020, .050, X) + .060 * suave(.050, .090, X)), -.012 - z + max(0, 1.60 - y) * .5); }, .006), casca(gente, -.004, .0080, (x, y, z) => max(abs(y - 1.6195 + abs(x) * .22) - .0050, abs(x) - .030, -z), .003), elip([0, 1.570, .046], [.030, .020, .028])), elip([0, 1.6065, .098], [.0190, .0070, .030]))), pesos.cabeca, { h: .0036, borda: .5 });
{ const aro = x => par(toro([.0355, 1.6575, .0915], .0262, .0030, giro(90, 0, -12)));
  peca('oculos', 'oculos', H(une(.002, aro(), tubo([[-.010, 1.662, .0960], [0, 1.666, .0975], [.010, 1.662, .0960]], .0030), par(cone([.061, 1.662, .0855], [.094, 1.666, -.006], .0032, .0028)))), fc, { h: .0024, erro: .0005, ao: .3 }); }
{ const dobraG = corta(.004, tira(.003, cone([0, 1.452, -.022], [0, 1.506, -.034], .104, .082), cone([0, 1.445, -.022], [0, 1.520, -.036], .096, .074)), (x, y) => max(y - 1.512, 1.448 - y), (x, y, z) => (z - .034 + max(0, 1.50 - y) * .4) * .9); peca('gola', 'gola', dobraG, fixo('peito'), { h: .0044 }); }
g = 'nina'; // chanel com franja
peca('cabelo', 'cabelo', H(une(.012, casca(gente, -.004, .020, (x, y, z) => 1.750 - .185 * suave(.045, .010, z) - y, .010), mexa([[.030, 1.785, .076], [-.010, 1.745, .103], [-.052, 1.700, .090], [-.074, 1.672, .066]], .022, .006), mexa([[.030, 1.785, .076], [.054, 1.745, .088], [.076, 1.700, .068], [.084, 1.668, .050]], .020, .006), mexa([[.026, 1.785, .080], [.022, 1.745, .104], [.010, 1.708, .106]], .017, .004), par(mexa([[.074, 1.745, .030], [.096, 1.680, .026], [.098, 1.610, .030], [.082, 1.562, .046]], .023, .008)), par(mexa([[.050, 1.700, -.080], [.080, 1.620, -.078], [.082, 1.560, -.060]], .034, .012)), mexa([[0, 1.700, -.092], [0, 1.620, -.100], [0, 1.560, -.080]], .040, .014))), fc, { h: .0045, borda: .6 });
peca('presilha', 'presilha', H(par(cone([.066, 1.738, .082], [.082, 1.716, .068], .0050, .0050))), fc, { h: .0030 });
