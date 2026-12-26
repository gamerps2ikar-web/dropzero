// Manequim cinza: um corpo escuro contínuo por dentro e cascas claras por fora, com vãos nas juntas para ler bem o movimento.
import { esf, elip, cone, caixa, cil, plano, curva, tubo, une, tira, corta, incha, par, estica, casca, giro, baseDir, soma, sub, esc, unit, cruz, dot, suave, mix, smax } from './sdf.js';
import { ombro, cotovelo, pulso, dBraco, dAnte, naMao, palma, polegarLado, coxa, joelho, tornozelo, bola, dedos, pesos } from './esqueleto.js';

export const cores = { claro: { hex: '#b3b5b8', mat: 'cinza' }, escuro: { hex: '#85888c', mat: 'cinza' } };
export const pecas = [];
const peca = (nome, cor, f, peso, o = {}) => pecas.push({ nome, cor, f, peso, h: .0050, erro: .00070, espelha: false, borda: .35, ...o });
const LADOS = { espelha: true }, { abs, max, min, sqrt } = Math, fixo = pesos.fixo;

// ---------- cabeça: só a forma, sem olhos nem boca ----------
let cabeca = une(.07, elip([0, 1.700, -.014], [.0765, .0890, .0950]), elip([0, 1.640, .014], [.0590, .0850, .0740]));
cabeca = une(.050, cabeca, par(cone([.0450, 1.6120, .002], [.0160, 1.5700, .0560], .0190, .0190), .03), elip([0, 1.5860, .0600], [.0260, .0300, .0230]));
cabeca = une(.045, cabeca, cone([0, 1.6900, .0800], [0, 1.6450, .0850], .0080, .0095));                 // plano do nariz, bem discreto
cabeca = une(.026, cabeca, par(elip([.0765, 1.6600, -.0100], [.0080, .0250, .0160], giro(0, 16, -6)))); // volume das orelhas
const pescoco = une(.04, cone([0, 1.435, -.030], [0, 1.590, -.016], .0550, .0510), par(cone([.0280, 1.500, -.040], [.1400, 1.440, -.032], .0320, .0360), .02), par(cone([.0500, 1.6100, -.022], [.0140, 1.4550, .0230], .0115, .0100)));

// ---------- tronco ----------
const costela = elip([0, 1.325, -.012], [.146, .160, .100]), cintura = elip([0, 1.125, .000], [.112, .150, .080]), bacia = elip([0, .978, -.002], [.128, .086, .094]);
const tronco = une(.034, une(.08, costela, cintura, bacia), par(cone([.040, 1.446, -.024], [.168, 1.424, -.024], .046, .054), .03),
  par(une(.04, elip([.066, 1.360, .050], [.082, .054, .034]), elip([.094, 1.305, -.040], [.060, .125, .060]), elip([.050, 1.395, -.075], [.066, .064, .034]))), par(elip([.062, .925, -.052], [.070, .076, .060]), .03),
  par(elip([.032, 1.150, .058], [.036, .125, .026]), .02));

// ---------- braço ----------
const bB = baseDir(dBraco), bA = baseDir(dAnte), nB = (t, f = 0, l = 0) => soma(ombro, soma(esc(dBraco, t), soma(esc(bB.Z, f), esc(bB.X, l)))), nA = (t, f = 0, l = 0) => soma(cotovelo, soma(esc(dAnte, t), soma(esc(bA.Z, f), esc(bA.X, l))));
const foraB = Math.sign(bB.X[0]); // lado de fora do braço
const deltoide = elip(nB(.040, 0, foraB * .012), [.050, .080, .055], bB);
const braco = une(.028, cone(ombro, cotovelo, .0450, .0350), deltoide, elip(nB(.165, .014), [.034, .076, .034], bB), elip(nB(.150, -.016), [.035, .085, .035], bB), elip(cotovelo, [.0340, .036, .036], bA));
const ante = estica(une(.028, cone(cotovelo, pulso, .0350, .0245), elip(nA(.070, .008), [.0400, .0800, .0370], bA), elip(nA(.095, -.006), [.036, .085, .034], bA)), pulso, palma, .93);

// ---------- perna ----------
const pernaC = une(.035, cone([.090, .900, -.004], joelho, .0760, .0500), elip([.097, .730, .024], [.062, .165, .062]), elip([.094, .720, -.026], [.054, .150, .054]), elip([.063, .835, -.004], [.050, .090, .064]), elip([.1005, .497, .018], [.0450, .0540, .0420]));
const pernaB = une(.030, cone(joelho, tornozelo, .0440, .0300), elip([.104, .368, -.030], [.0470, .1080, .0450]), elip([.108, .350, .006], [.036, .125, .033]), elip([.105, .096, -.014], [.0330, .0360, .0360]));
const perna = une(.02, pernaC, pernaB);
const peForma = corta(.010, une(.036, elip([.103, .040, -.034], [.0330, .0380, .0360]), cone([.105, .074, .000], [.113, .036, .096], .0340, .0260), elip([.1155, .026, .1360], [.0400, .0250, .0560]), elip([.105, .085, -.012], [.031, .04, .034])), plano([0, .003, 0], [0, -1, 0]));

// ---------- corpo escuro contínuo ----------
const corpoTodo = une(.030, tronco, par(braco));
peca('tronco', 'escuro', une(.018, corpoTodo, pescoco), p => p[1] > 1.45 && abs(p[0]) < .09 ? pesos.cabeca(p) : pesos.vestido(p), { h: .0056, erro: .0011 });
peca('antebraco', 'escuro', ante, pesos.braco, LADOS);
const cintB = une(.05, elip([0, .978, -.002], [.122, .070, .090]), par(elip([.062, .922, -.048], [.066, .072, .056]), .03));
peca('pernas', 'escuro', une(.016, par(perna, .012), cintB), pesos.perna, { h: .0056, erro: .0011 });
peca('peBase', 'escuro', peForma, pesos.pe, { h: .0040, ...LADOS });

// ---------- cascas claras ----------
const E = .0062, cola = (f, reg, q = .0040, e = E) => casca(f, -.0035, .0035 + e, reg, q);
// cabeça em duas partes, para dar para ver para onde ele olha
const cabecaT = une(.012, cabeca, pescoco);
const linhaRosto = (x, y, z) => z - .010 - .034 * suave(1.68, 1.80, y) + .020 * suave(1.60, 1.54, y) + abs(x) * .10;
const baseCab = (x, y, z) => 1.5480 + suave(.035, -.07, z) * .054 - y;
peca('rosto', 'claro', cola(cabeca, (x, y, z) => smax(.0016 - linhaRosto(x, y, z), baseCab(x, y, z), .008), .0026, .0050), fixo('cabeca'), { h: .0030, erro: .0003, borda: .15 });
peca('cranio', 'claro', cola(cabeca, (x, y, z) => smax(linhaRosto(x, y, z) + .0016, baseCab(x, y, z), .008), .0026, .0050), fixo('cabeca'), { h: .0034, erro: .0003, borda: .15 });
peca('cabecaBase', 'escuro', cabeca, fixo('cabeca'), { h: .0050 });
// peito, abdômen e quadril
const cava = par(cil([.208, 1.396, 0], .4, .096, 0, giro(90, 0, 0)));
const arco = x => 1.206 + .062 * suave(.105, .0, abs(x));      // linha das costelas na frente
peca('peitoral', 'claro', cola(tronco, tira(.012, corta(.012, caixa([0, 1.330, 0], [.2, .145, .3], .01), (x, y, z) => mix(1.198, arco(x), suave(-.02, .05, z)) - y, (x, y, z) => y - 1.452 + .10 * max(0, .075 - abs(x)) * (z > 0 ? 4.2 : 2.0)), cava), .005), fixo('peito'), { h: .0046 });
peca('abdome', 'claro', cola(tronco, (x, y, z) => smax(smax(smax(y - arco(x) + .010, 1.050 - .10 * abs(x) - y, .010), abs(x) - .094 + .030 * suave(1.10, 1.20, y), .014), .012 - z, .008), .005), pesos.tronco, { h: .0044 });
peca('lombar', 'claro', cola(tronco, (x, y, z) => smax(smax(smax(y - 1.188, 1.052 - y, .010), abs(x) - .084, .014), .012 + z, .008), .005), pesos.tronco, { h: .0044 });
peca('bacia', 'claro', cola(une(.016, tronco, cintB, par(pernaC, .012)), corta(.010, caixa([0, .960, 0], [.3, .088, .3], .01), (x, y, z) => { const a = abs(x); return mix(.876 + suave(.03, .13, a) * .080, .836 + a * .95, suave(-.03, .03, z)) - y; }, (x, y) => y - 1.040 + .012 * suave(.1, 0, abs(x))), .005), fixo('quadril'), { h: .0046 });
// ombro e braço
const tB = (x, y, z) => (x - ombro[0]) * dBraco[0] + (y - ombro[1]) * dBraco[1] + (z - ombro[2]) * dBraco[2], tA = (x, y, z) => (x - cotovelo[0]) * dAnte[0] + (y - cotovelo[1]) * dAnte[1] + (z - cotovelo[2]) * dAnte[2];
const soBraco = (x, y, z) => -.085 - ((x - ombro[0]) + (y - ombro[1])) * .7071;
peca('ombro', 'claro', cola(corpoTodo, (x, y, z) => { const a = (x - ombro[0]) * .7071 + (y - ombro[1]) * .7071, t = tB(x, y, z); return smax(smax(t - .094 + max(0, -a) * .5, -.030 - t + .0, .01), -.012 - a - max(0, t) * .10, .012); }, .005), pesos.fixo(['ombroE', .35], ['bracoE', .65]), { h: .0042, ...LADOS });
peca('bracoCasca', 'claro', cola(braco, (x, y, z) => { const t = tB(x, y, z), f = (z - ombro[2]); return smax(smax(.102 - t, t - .236 + max(0, f) * .30, .01), soBraco(x, y, z), .01); }, .005), fixo('bracoE'), { h: .0042, ...LADOS });
peca('cotoveloCasca', 'claro', cola(une(.02, braco, ante), (x, y, z) => { const d = sqrt((x - cotovelo[0]) ** 2 + (y - cotovelo[1]) ** 2); return smax(d - .0235, z + .040, .008); }, .004), fixo('cotovE'), { h: .0036, ...LADOS });
peca('anteCasca', 'claro', cola(ante, (x, y, z) => { const t = tA(x, y, z), f = z - cotovelo[2]; return smax(.040 + max(0, f) * .55 - t, t - .226, .01); }, .005), pesos.braco, { h: .0040, ...LADOS });
// mão
const [KI, KM, KA, KN] = dedos.map(d => d.p[0]);
const maoF = une(.016, cone(naMao(.002, .011, 0), KI, .0158, .0126), cone(naMao(.002, .004, 0), KM, .0158, .0124), cone(naMao(.002, -.005, 0), KA, .0152, .0118), cone(naMao(.002, -.012, 0), KN, .0148, .0106),
  cone(naMao(.018, .020, .007), naMao(.050, .040, .012), .0158, .0136), elip(naMao(.040, -.024, .007), [.0135, .0330, .0120], baseDir(dAnte)), elip(pulso, [.0245, .03, .0225], bA));
peca('mao', 'escuro', maoF, pesos.mao, { h: .0034, erro: .0003, ...LADOS });
peca('maoCosta', 'claro', cola(maoF, (x, y, z) => { const p = sub([x, y, z], naMao(.050, .002, 0)); return smax(smax(abs(dot(p, dAnte)) - .034, abs(dot(p, polegarLado) - dot(p, dAnte) * .10) - .031, .012), dot(p, palma) + .002, .004); }, .003, .0040), fixo('maoE'), { h: .0030, erro: .00025, ...LADOS });
dedos.forEach((d, k) => {
  const seg = d.p.slice(0, 3).map((p, i) => cone(p, d.p[i + 1], d.r[i], d.r[i + 1]));
  peca('dedo_' + d.nome, 'claro', une(.003, ...seg), pesos.dedo(k), { h: .0027, erro: .00045, borda: .2, ...LADOS });
});
// coxa, joelho, canela e pé
peca('coxaCasca', 'claro', cola(pernaC, (x, y, z) => { const f = z - .008; return smax(smax(y - (.842 + (x - .097) * .75 - max(0, -f) * .25), .556 + max(0, -f) * .62 - y, .012), .012 - x, .004); }, .005), fixo('coxaE'), { h: .0048, ...LADOS });
peca('joelhoCasca', 'claro', cola(perna, (x, y, z) => { const a = (x - .1005) / .034, b = (y - .497) / .044; return smax((Math.pow(a ** 4 + b ** 4, .25) - 1) * .034, .022 - z, .008); }, .004), fixo('joelhoE'), { h: .0038, ...LADOS });
peca('canelaCasca', 'claro', cola(pernaB, (x, y, z) => { const f = z - .004; return smax(y - (.436 - max(0, -f) * .75), .134 - max(0, f) * .2 - y, .012); }, .005), fixo('canelaE'), { h: .0046, ...LADOS });
peca('peCasca', 'claro', cola(peForma, (x, y, z) => smax(smax(z - .096, y - .088 + max(0, -z) * .15 + max(0, .03 - z) * .12, .008), .0135 - y, .003), .004), fixo('peE'), { h: .0036, ...LADOS });
peca('dedosPe', 'claro', cola(peForma, (x, y, z) => smax(.1025 - z, .0125 - y, .003), .003), fixo('pontaE'), { h: .0034, ...LADOS });

export const formas = { tronco, pernaC, pernaB, perna, braco, ante, pescoco, corpoTodo, cintB, peForma, maoF, tB, tA, soBraco, bB, bA, nB, nA }; // para o teste de mão dentro do corpo (teste/maos.mjs)
