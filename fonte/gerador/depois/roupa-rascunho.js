// Todas as peças do boneco: corpo, rosto, cabelo, roupa e equipamento.
import { esf, elip, cone, caixa, cil, toro, plano, curva, tubo, une, tira, corta, incha, par, relevo, estica, casca, giro, baseDir, base, soma, sub, esc, unit, lerp3, cruz, dot, suave, clamp, mix, onda, smin, smax } from './sdf.js';
import { ombro, cotovelo, pulso, dBraco, dAnte, naMao, palma, polegarLado, coxa, joelho, tornozelo, bola, dedos, pesos } from './esqueleto.js';

export const pecas = [];
const peca = (nome, cor, f, peso, o = {}) => pecas.push({ nome, cor, f, peso, h: .005, erro: .0006, espelha: false, borda: .5, ...o });
const LADOS = { espelha: true };
const { sin, cos, abs, atan2, PI, min, max, sqrt } = Math;

// ====================================================================== CABEÇA
const cranio = une(.05, elip([0, 1.702, -.014], [.0775, .0900, .0955]), elip([0, 1.640, .010], [.0610, .0800, .0740]));
let rosto = une(.035, cranio, par(cone([.0490, 1.6080, .002], [.0170, 1.5620, .0640], .0190, .0165), .02), elip([0, 1.5600, .0700], [.0200, .0145, .0140]));
rosto = une(.026, rosto, par(elip([.0430, 1.6440, .0560], [.0190, .0150, .0180])));
rosto = une(.018, rosto, par(cone([.0110, 1.6965, .0810], [.0480, 1.6985, .0630], .0095, .0080), .01));
rosto = tira(.020, rosto, par(elip([.0325, 1.6720, .0980], [.0185, .0125, .0170])));
rosto = une(.013, rosto, cone([0, 1.6880, .0840], [0, 1.6400, .1050], .0065, .0090));
rosto = une(.010, rosto, esf([0, 1.6360, .1080], .0108), par(esf([.0118, 1.6320, .0975], .0080)));
rosto = tira(.004, rosto, par(elip([.0062, 1.6245, .1020], [.0036, .0030, .0052])));
// boca: volume ao redor, corte entre os lábios
rosto = une(.022, rosto, elip([0, 1.5990, .0800], [.0260, .0150, .0130]));
rosto = tira(.006, rosto, tubo(curva([[-.0215, 1.5975, .0850], [-.010, 1.5968, .0935], [0, 1.5960, .0955], [.010, 1.5968, .0935], [.0215, 1.5975, .0850]], 8), .0016));
rosto = tira(.014, rosto, elip([0, 1.5770, .0930], [.0160, .0048, .0070]));
// pescoço
const pescoco = une(.03, cone([0, 1.44, -.028], [0, 1.60, -.016], .0540, .0500), par(cone([.0520, 1.6150, -.022], [.0140, 1.4550, .0260], .0120, .0110)), elip([0, 1.535, .026], [.010, .014, .012]));
// orelhas
const bOre = giro(0, 18, -8);
const orelha = tira(.006, elip([.0800, 1.6640, -.0080], [.0075, .0290, .0180], bOre), elip([.0880, 1.6660, -.0040], [.0060, .0190, .0105], bOre));
const pele = une(.022, rosto, pescoco);
export const cabecaPele = une(.008, pele, par(orelha));
peca('cabeca', 'pele', cabecaPele, pesos.cabeca, { h: .0026, erro: .00022, borda: .12 });

// olhos: globo, íris, pupila, brilho, pálpebras e cílios
const O = [.0325, 1.6718, .0738], rO = .0152;
const eixoOlho = unit([.06, -.015, 1]);
const inclina = giro(0, 0, 5);
const noOlho = (x, y, z) => { const a = x - O[0], b = y - O[1]; return [a * inclina.X[0] + b * inclina.X[1], a * inclina.Y[0] + b * inclina.Y[1], z - O[2]]; };
const arcoSup = (x, y, z) => { const [a, b] = noOlho(x, y, z); return b - (.0068 - a * a * 30 + a * .05); };    // > 0 acima da linha de cima
const arcoInf = (x, y, z) => { const [a, b] = noOlho(x, y, z); return -b - (.0060 - a * a * 24); };              // > 0 abaixo da linha de baixo
const globo = esf(O, rO), frenteOlho = (x, y, z) => O[2] + .001 - z;
peca('olho', 'olho', globo, pesos.fixo('cabeca'), { h: .0022, erro: .0001, borda: 0, ...LADOS, ao: .6 });
const disco = (r, sai) => { const c = soma(O, esc(eixoOlho, .02)); return corta(.0004, esf(O, rO + sai), cil(c, .02, r, 0, baseDir(eixoOlho, [0, 1, 0]))); };
peca('iris', 'iris', disco(.0074, .0003), pesos.fixo('cabeca'), { h: .0008, erro: .00005, borda: 0, ao: .5, ...LADOS });
peca('pupila', 'pupila', disco(.0036, .0006), pesos.fixo('cabeca'), { h: .0006, erro: .00005, borda: 0, ao: 0, ...LADOS });
peca('brilhoE', 'brilho', esf(soma(O, [.0040, .0044, rO - .0006]), .0016), pesos.fixo('cabeca'), { h: .0005, erro: .00005, borda: 0, ao: 0 });
peca('brilhoD', 'brilho', esf([-O[0] + .0040, O[1] + .0044, O[2] + rO - .0006], .0016), pesos.fixo('cabeca'), { h: .0005, erro: .00005, borda: 0, ao: 0 });
const cascaOlho = (a, b) => (x, y, z) => { const d = globo(x, y, z); return smax(d - b, a - d, .0008); };
peca('palpebraSup', 'pele', corta(.0012, cascaOlho(.0002, .0024), (x, y, z) => -arcoSup(x, y, z), frenteOlho), pesos.fixo('cabeca'), { h: .0011, erro: .00008, borda: .1, ...LADOS });
peca('palpebraInf', 'pele', corta(.0012, cascaOlho(.0002, .0020), (x, y, z) => -arcoInf(x, y, z), frenteOlho), pesos.fixo('cabeca'), { h: .0011, erro: .00008, borda: .1, ...LADOS });
peca('cilios', 'cilios', corta(.0006, cascaOlho(.0003, .0033), (x, y, z) => -arcoSup(x, y, z), (x, y, z) => arcoSup(x, y, z) - .0018, frenteOlho), pesos.fixo('cabeca'), { h: .0008, erro: .00006, borda: 0, ao: .4, ...LADOS });
peca('sobrancelha', 'cabelo', casca(rosto, -.001, .0036, tubo(curva([[.0130, 1.6935, .088], [.0270, 1.6990, .083], [.0400, 1.7000, .073], [.0500, 1.6960, .062]], 10), [.0052, .0026]), .002), pesos.fixo('cabeca'), { h: .0014, erro: .0001, borda: .2, ao: .5, ...LADOS });
peca('labio', 'labio', casca(rosto, -.001, .0016, (x, y, z) => { const a = x / .0205, b = (y - 1.5968) / (y > 1.5968 ? .0052 : .0066), q = sqrt(a * a + b * b); return z < .06 ? .05 : (q - 1 + (y > 1.5968 ? .20 * Math.exp(-a * a * 60) : 0)) * .005; }, .001), pesos.fixo('cabeca'), { h: .0013, erro: .0001, borda: .1 });

// cabelo: laterais curtas + mechas grandes em cima
const linhaCabelo = (x, y, z) => { // < 0 onde tem cabelo curto
  const ax = abs(x), testa = z - (.052 - suave(1.70, 1.78, y) * -.030), baixo = 1.668 - suave(-.01, -.07, z) * .058 - y;
  return smax(testa, baixo, .012) + (ax > .06 && z > .0 && y < 1.69 ? .0 : 0);
};
peca('cabeloCurto', 'cabelo', casca(cranio, -.002, .0068, linhaCabelo, .006), pesos.fixo('cabeca'), { h: .0032, erro: .0004, borda: .25 });
const C0 = [0, 1.702, -.014], R0 = [.0785, .0910, .0965];
let semente = 7; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();
const mechas = [];
const mecha = (dir, cai, comp, alto, r) => {
  const n = unit(dir), raiz = [0, 1, 2].map(i => C0[i] + R0[i] * n[i] * .93), nn = unit([n[0] / R0[0], n[1] / R0[1], n[2] / R0[2]]);
  const meio = soma(raiz, soma(esc(nn, alto), esc(cai, comp * .38))), ponta = soma(raiz, soma(esc(nn, alto * 1.05), esc(cai, comp)));
  mechas.push(tubo(curva([raiz, meio, ponta], 5), [r, r * .30], .004));
};
// fileiras da frente para trás; o cabelo cai para a direita dele
const filas = [
  [.86, [-.5, .66, .55], .062, .030, .0165], [.62, [-.62, .52, .38], .064, .034, .0175], [.36, [-.66, .42, .10], .060, .034, .0180],
  [.08, [-.60, .30, -.30], .056, .031, .0180], [-.22, [-.46, .10, -.62], .052, .026, .0175], [-.52, [-.30, -.20, -.80], .046, .019, .0165],
];
for (const [fz, cai, comp, alto, r] of filas) for (let i = 0; i < 6; i++) {
  const a = mix(-.80, .78, i / 5) + rr(-.05, .05), y = sqrt(max(.06, 1 - a * a * .82 - fz * fz * .80));
  mecha([a, y, fz + rr(-.05, .05)], unit(soma(cai, [rr(-.16, .16) + a * .18, rr(-.12, .16), rr(-.14, .14)])), comp * rr(.86, 1.18), alto * (1 - .42 * abs(a)) * rr(.9, 1.12), r * rr(.9, 1.08));
}
peca('cabelo', 'cabelo', une(.007, ...mechas), pesos.fixo('cabeca'), { h: .0032, erro: .0005, borda: .9 });

// fone de ouvido com microfone
const F = [.0900, 1.6640, -.0100], bX = giro(0, 0, 90);
peca('foneAlmofada', 'preto', une(.004, cil([.0850, F[1], F[2]], .0100, .0340, .0080, bX)), pesos.fixo('cabeca'), { h: .003, erro: .0003, ...LADOS });
peca('foneCaixa', 'fone', une(.004, cil([.0985, F[1], F[2]], .0100, .0300, .0060, bX), caixa([.0985, F[1] + .036, F[2]], [.0065, .014, .010], .003)), pesos.fixo('cabeca'), { h: .003, erro: .0003, ...LADOS });
peca('foneAnel', 'destaque', cil([.1085, F[1], F[2]], .0022, .0185, .0015, bX), pesos.fixo('cabeca'), { h: .002, erro: .0002, ...LADOS });
const arcoFone = []; for (let i = 0; i <= 28; i++) { const a = PI * i / 28; arcoFone.push([cos(a) * .0990, F[1] + .030 + sin(a) * .1290, -.0100 - sin(a) * .004]); }
peca('foneArco', 'fone', estica(tubo(arcoFone, .0062), [0, 0, -.012], [0, 0, 1], 1.9), pesos.fixo('cabeca'), { h: .003, erro: .0003 });
peca('microfone', 'preto', une(.003, tubo(curva([[.1010, 1.6450, .004], [.0900, 1.6100, .050], [.0560, 1.5890, .092], [.0300, 1.5880, .106]], 14), .0024), elip([.0260, 1.5880, .1075], [.0090, .0058, .0058])), pesos.fixo('cabeca'), { h: .0018, erro: .0002 });

// lenço no pescoço
const volta = (y, r, e, rx, rz, z = -.012) => toro([0, y, z], r, e, giro(rx, 0, rz), 1, 1.02);
const lencoVoltas = une(.014, volta(1.468, .0790, .0190, 14, 5), volta(1.490, .0720, .0170, 9, -6), volta(1.512, .0655, .0140, 16, 3, -.010));
peca('lenco', 'destaque', relevo(une(.022, lencoVoltas, elip([.006, 1.440, .0800], [.062, .040, .020], giro(-24, 0, 0)), elip([.010, 1.405, .1020], [.036, .040, .013], giro(-14, 0, 6))), (x, y, z) => .0030 * sin(x * 95 + y * 60) * sin(y * 40 + 1)), p => { const t = suave(1.47, 1.53, p[1]); return [['peito', 1 - t], ['pescoco', t]]; }, { h: .0042, erro: .0005, borda: .8 });

// ====================================================================== TRONCO
const troncoLiso = une(.07, elip([0, 1.310, -.014], [.150, .165, .106]), elip([0, 1.120, -.004], [.126, .150, .094]), elip([0, .985, 0], [.143, .085, .104]));
const ombros = par(cone([.045, 1.446, -.024], [.160, 1.420, -.024], .050, .058), .03);
const troncoColete = une(.05, troncoLiso, ombros);
const tronco = une(.035, troncoColete, par(une(.03, elip([.072, 1.345, .058], [.080, .058, .042]), elip([.100, 1.270, -.045], [.062, .120, .066])), .03));

const fimManga = soma(cotovelo, esc(dAnte, .070));
const tB = p => dot(sub(p, ombro), dBraco);
const manga = relevo(une(.03, esf([.187, 1.401, -.024], .0660), cone(ombro, cotovelo, .0610, .0530), cone(cotovelo, fimManga, .0530, .0535)), (x, y, z) => {
  const p = [x, y, z], t = tB(p), a = atan2(z + .024, (x - ombro[0]) + (y - ombro[1]));
  const e1 = suave(.13, .20, t) * suave(.40, .33, t), e2 = suave(.0, .05, t) * suave(.16, .10, t);
  return e1 * .0085 * (abs(sin(t * 62 + 1.1 * sin(a) + .5 * sin(2 * a + 1))) - .55) + e2 * .0045 * (abs(sin(t * 40 + a * 1.3)) - .5);
});
const mangaCortada = corta(.006, manga, plano(fimManga, dAnte));
const jaquetaCorpo = relevo(une(.03, incha(tronco, .013), toro([0, 1.010, 0], .118, .034, undefined, 1.08, .82)), (x, y, z) => {
  const e = suave(.96, 1.02, y) * suave(1.20, 1.06, y), a = atan2(x, z);
  return e * .0075 * (abs(sin(y * 58 + 1.2 * sin(a * 2 + .6) + .8 * sin(a * 5))) - .5);
});
const jaqueta = une(.040, corta(.01, jaquetaCorpo, plano([0, .955, 0], [0, -1, 0])), par(mangaCortada));
const gola = tira(.004, une(.012, volta(1.462, .0800, .0150, 10, 0, -.022), volta(1.482, .0760, .0130, 12, 0, -.022)), cil([0, 1.50, -.022], .08, .062, 0));
peca('jaqueta', 'jaqueta', une(.02, jaqueta, gola), pesos.vestido, { h: .0055, erro: .0007 });
// ombreira clara e faixa na manga
const mangaRegiao = (ini, fim) => (x, y, z) => { const p = [x, y, z], t = tB(p), q = (x - ombro[0]) + (y - ombro[1]); return x < .1 ? .05 : max(ini - t, t - fim, -.10 - q); };
peca('ombreira', 'jaqueta2', casca(jaqueta, -.002, .0055, (x, y, z) => { const p = [x, y, z], t = tB(p); return x < .09 ? .05 : smax(smax(t - .085, 1.392 - .55 * (x - .19) * 0 - y - .0, .01), -.085 - t, .01); }, .003), pesos.vestido, { h: .0045, erro: .0005, borda: .9, ...LADOS });
peca('faixaManga', 'destaque', casca(jaqueta, -.002, .0045, mangaRegiao(.118, .142), .002), pesos.vestido, { h: .004, erro: .0005, borda: .6, ...LADOS });
// barra da manga dobrada
const bAnte = baseDir(dAnte), pManga = soma(cotovelo, esc(dAnte, .066));
peca('punhoManga', 'jaqueta2', une(.008, toro(pManga, .0480, .0125, bAnte), toro(soma(pManga, esc(dAnte, -.014)), .0500, .0110, bAnte)), pesos.braco, { h: .004, erro: .0005, borda: .8, ...LADOS });

// ====================================================================== COLETE
const cavaBraco = par(cil([.185, 1.415, 0], .4, .088, 0, giro(90, 0, 0)));
const placa = corta(.02, tira(.02, caixa([0, 1.262, 0], [.122, .142, .4], .02), cavaBraco), (x, y, z) => abs(x) + y * .55 - .858);
const frenteCol = corta(.004, placa, (x, y, z) => .005 - z), costasCol = corta(.004, placa, (x, y, z) => z + .005);
const colBase = incha(troncoColete, .014);
const colFrente = casca(colBase, .004, .030, frenteCol, .012), colCostas = casca(colBase, .004, .030, costasCol, .012);
const cinta = casca(colBase, .003, .016, caixa([0, 1.178, 0], [.4, .052, .4], .01), .008);
const alca = casca(colBase, .002, .016, par(caixa([.080, 1.44, 0], [.0235, .105, .4], .008, giro(0, 0, 6))), .007);
const colete = une(.008, colFrente, colCostas, cinta, corta(.004, alca, plano([0, 1.37, 0], [0, -1, 0])));
peca('colete', 'colete', colete, pesos.tronco, { h: .0048, erro: .0006, borda: 1 });
// fitas horizontais
const fita = y => caixa([0, y, 0], [.103, .0085, .4], .002);
peca('fitas', 'colete2', casca(colete, -.002, .0055, corta(.002, une(0, fita(1.322), fita(1.354), fita(1.145)), (x, y, z) => .02 - abs(z)), .0015), pesos.tronco, { h: .004, erro: .0005, borda: .7 });
// porta-carregadores
const angP = 15;
const bolso = (x, y, z, l, a, p, ry, rx = -4) => {
  const B = giro(rx, ry, 0), c = [x, y, z];
  return {
    corpo: une(.006, caixa(c, [l, a, p], .008, B), caixa(soma(c, esc(B.Y, -a * .2)), [l * .97, a * .72, p + .0025], .010, B)),
    aba: caixa(soma(c, soma(esc(B.Y, a * .62), esc(B.Z, .0035))), [l + .0025, a * .44, p + .003], .007, B),
    fecho: caixa(soma(c, soma(esc(B.Y, a * .28), esc(B.Z, p + .006))), [l * .34, a * .13, .0035], .002, B),
  };
};
const bolsos = [bolso(-.0745, 1.172, .1290, .0325, .056, .0190, -angP), bolso(0, 1.172, .1390, .0325, .056, .0190, 0), bolso(.0745, 1.172, .1290, .0325, .056, .0190, angP)];
peca('bolsos', 'colete3', une(0, ...bolsos.map(b => b.corpo)), pesos.tronco, { h: .004, erro: .0005, borda: 1 });
peca('abas', 'colete2', une(0, ...bolsos.map(b => b.aba)), pesos.tronco, { h: .004, erro: .0005, borda: 1 });
peca('fechos', 'destaque', une(0, ...bolsos.map(b => b.fecho)), pesos.tronco, { h: .0022, erro: .0003, borda: .6 });
// rádio no peito esquerdo e porta-objeto no direito
const bR = giro(-14, 12, 0), cR = [.0640, 1.318, .1290];
peca('radio', 'preto', une(.003, caixa(cR, [.0210, .0400, .0130], .005, bR), tubo([soma(cR, [.012, .036, -.004]), soma(cR, [.016, .118, -.034])], [.0048, .0036])), pesos.tronco, { h: .0028, erro: .0003, borda: .9 });
peca('radioCapa', 'colete3', caixa(soma(cR, [.0, -.012, .001]), [.0245, .0290, .0155], .005, bR), pesos.tronco, { h: .0035, erro: .0004, borda: 1 });
peca('radioLuz', 'destaque', caixa(soma(cR, [-.006, .0300, .0060]), [.0055, .0030, .0020], .001, bR), pesos.tronco, { h: .0015, erro: .0002, borda: 0, ao: .3 });
const bL = giro(-14, -12, 0), cL = [-.0640, 1.314, .1300];
peca('patch', 'jaqueta2', caixa(cL, [.0300, .0175, .0055], .003, bL), pesos.tronco, { h: .003, erro: .0003, borda: .5 });
peca('patch2', 'destaque', corta(.001, caixa(soma(cL, esc(bL.Z, .0012)), [.0260, .0135, .0055], .002, bL), (x, y, z) => abs((x - cL[0]) * 1.0 + (y - cL[1]) * 1.0) - .0075), pesos.tronco, { h: .0022, erro: .0003, borda: .3 });
// fivelas das alças
peca('fivelas', 'metal', casca(colete, -.001, .0062, caixa([.0790, 1.4180, .1], [.0190, .0070, .09], .002, giro(0, 0, 6)), .002), pesos.tronco, { h: .003, erro: .0003, borda: .6, ...LADOS });

// ====================================================================== CINTO E CALÇA
const calcaE = une(.05,
  elip([.070, .950, -.004], [.090, .085, .110]), cone([.095, .900, -.004], [.105, .520, .012], .0950, .0730), elip([.098, .770, .022], [.080, .140, .080]),
  cone([.105, .520, .012], [.110, .300, -.010], .0710, .0610), elip([.110, .405, -.026], [.061, .090, .062]), elip([.110, .292, -.010], [.0690, .0380, .0710]));
const calcaLisa = une(.018, par(calcaE, .018), par(elip([.066, .920, -.066], [.078, .080, .062]), .02), elip([0, .965, 0], [.146, .050, .106]));
const calca = relevo(corta(.012, calcaLisa, plano([0, .262, 0], [0, -1, 0])), (x, y, z) => {
  const s = x < 0 ? 2.1 : 0, ax = abs(x), a = atan2(ax - .105, z - .005);
  const joe = suave(.36, .43, y) * suave(.64, .56, y), bar = suave(.24, .28, y) * suave(.40, .33, y), vir = suave(.78, .84, y) * suave(.95, .89, y), cox = suave(.60, .66, y) * suave(.86, .78, y);
  return joe * .0080 * (abs(sin(y * 52 + 1.3 * sin(a + s) + .6 * sin(a * 3))) - .5) * suave(-.2, .9, abs(a) / PI * 2)
    + bar * .0110 * (abs(sin(y * 74 + 1.0 * sin(a + s * 2) + .5 * sin(2 * a))) - .5)
    + vir * .0060 * (abs(sin((y - ax * .75) * 46 + s)) - .5)
    + cox * .0040 * sin(y * 30 + a * 2 + s);
});
peca('calca', 'calca', calca, pesos.perna, { h: .0058, erro: .0008 });
const naCintura = p => [['quadril', 1]];
const baseCinto = une(.05, incha(troncoLiso, .012), elip([0, .965, 0], [.146, .050, .106]));
peca('cinto', 'preto', casca(baseCinto, .006, .0100, caixa([0, .962, 0], [.4, .0215, .4], .003), .004), naCintura, { h: .004, erro: .0005, borda: .9 });
peca('fivela', 'metal', tira(.001, caixa([0, .962, .1235], [.0260, .0200, .0075], .004), caixa([0, .962, .133], [.0170, .0110, .0060], .002)), naCintura, { h: .0025, erro: .0003, borda: .8 });
peca('passadores', 'calca2', casca(baseCinto, .012, .0085, une(0, par(caixa([.070, .962, .1], [.0065, .028, .09], .002)), par(caixa([.055, .962, -.1], [.0065, .028, .09], .002))), .002), naCintura, { h: .003, erro: .0004, borda: .7 });
const bolsaCinto = bolso(.1590, .940, .0300, .034, .046, .020, 80, 0);
peca('bolsaCinto', 'colete3', bolsaCinto.corpo, naCintura, { h: .004, erro: .0005, borda: 1 });
peca('bolsaCintoAba', 'colete2', bolsaCinto.aba, naCintura, { h: .004, erro: .0005, borda: 1 });
// bolso cargo nas duas pernas
const pesoCoxa = pesos.fixo('coxaE');
const bCargo = giro(0, 90, 0);
const cargo = casca(calcaLisa, -.004, .0240, caixa([.20, .665, -.006], [.09, .072, .058], .012), .010);
peca('cargo', 'calca', relevo(cargo, (x, y, z) => .003 * (abs(sin(z * 70 + 1)) - .5) * suave(.70, .64, y)), pesoCoxa, { h: .0048, erro: .0006, borda: .9, ...LADOS });
peca('cargoAba', 'calca2', casca(calcaLisa, .010, .0165, caixa([.20, .724, -.006], [.09, .0190, .0610], .006), .005), pesoCoxa, { h: .0042, erro: .0005, borda: 1, ...LADOS });
// joelheiras
const regJoelho = (rx, ry) => (x, y, z) => { const a = (x - .106) / rx, b = (y - .497) / ry; return z < .0 ? .05 : (Math.pow(a * a * a * a + b * b * b * b, .25) - 1) * min(rx, ry); };
const pesoJoelho = pesos.fixo(['joelhoE', 1]);
peca('joelheira', 'colete', casca(calcaLisa, .0, .0180, regJoelho(.0560, .0720), .010), pesoJoelho, { h: .0045, erro: .0005, borda: 1, ...LADOS });
peca('joelheira2', 'joelheira', casca(calcaLisa, .0100, .0150, regJoelho(.0430, .0540), .009), pesoJoelho, { h: .004, erro: .0004, borda: 1, ...LADOS });
peca('joelheiraFita', 'colete', casca(calcaLisa, -.002, .0085, une(0, caixa([.106, .540, 0], [.2, .0085, .2], .002), caixa([.106, .452, 0], [.2, .0085, .2], .002)), .002), pesoJoelho, { h: .0045, erro: .0006, borda: .6, ...LADOS });
// coldre na coxa direita (peça só de um lado)
const D = f => (x, y, z) => f(-x, y, z);
const pCD = () => [['coxaD', 1]];
peca('coldreBase', 'colete', D(casca(calcaLisa, .001, .0120, caixa([.22, .800, .010], [.10, .068, .044], .014), .006)), pCD, { h: .0045, erro: .0005, borda: 1 });
peca('coldreFitas', 'colete', D(casca(calcaLisa, -.002, .0080, une(0, caixa([.1, .834, 0], [.3, .0095, .3], .002), caixa([.1, .770, 0], [.3, .0095, .3], .002)), .002)), pCD, { h: .0045, erro: .0006, borda: .6 });
peca('coldreAlca', 'colete', D(casca(une(.04, calcaLisa, baseCinto), .004, .0080, caixa([.22, .905, .012], [.12, .070, .0150], .004), .003)), () => [['quadril', .5], ['virilD', .5]], { h: .0045, erro: .0006, borda: .6 });
const bCol = giro(4, 0, -5), cCol = [.2080, .800, .012];
peca('coldre', 'preto', D(une(.006, caixa(cCol, [.0150, .0560, .0270], .008, bCol), caixa(soma(cCol, [.001, -.040, .002]), [.0130, .0480, .0200], .008, bCol))), pCD, { h: .0038, erro: .0004, borda: 1 });

// ====================================================================== BOTAS
const ch2 = (x, z, pts, k) => { let d = 9; for (let i = 0; i < pts.length - 1; i++) { const [ax, az, ra] = pts[i], [bx, bz, rb] = pts[i + 1], vx = bx - ax, vz = bz - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)); d = smin(d, sqrt((x - ax - vx * t) ** 2 + (z - az - vz * t) ** 2) - mix(ra, rb, t), k); } return d; };
const planta = [[.1080, -.0420, .0410], [.1140, .0300, .0380], [.1200, .1050, .0480], [.1235, .1520, .0430]];
const sola = (x, y, z) => {
  const altura = .036 + .010 * suave(.02, -.03, z) + .008 * suave(.150, .200, z);
  let d = smax(ch2(x, z, planta, .02) - .002 + .10 * max(0, .012 - y), abs(y - altura / 2) - altura / 2, .007);
  const sulco = max(abs(((z + .5) % .024) - .012) - .0042, y - .0060); d = smax(d, -sulco, .002);
  return smax(d, -max(abs(z - .040) - .016, y - .0100), .005);
};
const cano = estica(cone([.1090, .105, -.0140], [.1095, .236, -.0210], .0490, .0570), [.109, 0, -.016], [1, 0, 0], .93);
const botaForma = une(.045, cano, elip([.1085, .070, -.0360], [.0400, .0600, .0440]), cone([.1100, .112, -.0040], [.1205, .062, .0980], .0450, .0370), elip([.1225, .048, .1430], [.0440, .0360, .0560]));
const bota = corta(.004, relevo(botaForma, (x, y, z) => .0035 * suave(.10, .13, y) * suave(.21, .17, y) * (abs(sin(y * 95 + z * 30)) - .5)), plano([0, .022, 0], [0, -1, 0]), plano([0, .240, 0], [0, 1, 0]));
peca('bota', 'bota', bota, pesos.pe, { h: .0042, erro: .0005, borda: .7, ...LADOS });
peca('sola', 'sola', sola, pesos.pe, { h: .0032, erro: .0004, borda: .8, ...LADOS });
peca('biqueira', 'bota2', casca(botaForma, -.001, .0052, corta(.004, caixa([.12, .050, .205], [.09, .030, .066], .012), plano([0, .024, 0], [0, -1, 0])), .003), pesos.pe, { h: .0034, erro: .0004, borda: 1, ...LADOS });
peca('calcanhar', 'bota2', casca(botaForma, -.001, .0052, une(.01, caixa([.108, .070, -.090], [.06, .045, .048], .010), caixa([.108, .150, -.090], [.0150, .085, .06], .006)), .003), pesos.pe, { h: .0034, erro: .0004, borda: 1, ...LADOS });
peca('canoBota', 'bota2', toro([.1095, .2370, -.0205], .0500, .0100, giro(-3, 0, 0), .95, 1.03), pesos.pe, { h: .0036, erro: .0004, borda: .7, ...LADOS });
const cadarcos = []; for (let i = 0; i < 6; i++) { const t = i / 5, p = curva([[.1200, .083, .083], [.1155, .118, .050], [.1110, .165, .036], [.1100, .212, .037]], 10)[Math.round(t * 10)]; const l = mix(.0230, .0270, t); cadarcos.push(tubo(curva([[p[0] - l, p[1] - .004, p[2] - .016], [p[0] - l * .4, p[1] + .001, p[2] - .001], [p[0] + l * .4, p[1] + .001, p[2] - .001], [p[0] + l, p[1] - .004, p[2] - .016]], 6), .0032)); }
peca('cadarco', 'destaque', casca(botaForma, -.0015, .0068, incha(une(0, ...cadarcos), .0010), .003), pesos.pe, { h: .0024, erro: .0003, borda: .5, ...LADOS });

// ====================================================================== BRAÇO, LUVA E MÃO
const anteMeio = soma(cotovelo, esc(dAnte, .085));
const antebraco = une(.03, cone(cotovelo, pulso, .0420, .0285), elip(anteMeio, [.0440, .0800, .0400], bAnte), elip(soma(anteMeio, esc(palma, .010)), [.032, .075, .034], bAnte));
peca('antebraco', 'pele', estica(corta(.004, antebraco, plano(cotovelo, esc(dAnte, -1))), pulso, palma, .92), pesos.braco, { h: .0050, erro: .0004, borda: .15, ...LADOS });
const [KI, KM, KA, KN] = dedos.map(d => d.p[0]);
const palmaF = une(.018, cone(naMao(.004, .012, 0), KI, .0170, .0138), cone(naMao(.004, .004, 0), KM, .0170, .0136), cone(naMao(.004, -.006, 0), KA, .0165, .0130), cone(naMao(.004, -.014, 0), KN, .0160, .0118),
  cone(naMao(.018, .022, .008), naMao(.052, .040, .013), .0170, .0150), elip(naMao(.040, -.026, .008), [.015, .034, .013], baseDir(dAnte)));
peca('luva', 'luva', une(.010, incha(palmaF, .0022), cone(soma(pulso, esc(dAnte, -.030)), soma(pulso, esc(dAnte, .010)), .0335, .0290)), pesos.mao, { h: .0036, erro: .0004, borda: .6, ...LADOS });
peca('luvaFecho', 'luva2', toro(soma(pulso, esc(dAnte, -.012)), .0285, .0072, bAnte, 1, .94), p => [['punhoE', 1]].map(e => p[0] < 0 ? ['punhoD', 1] : e), { h: .003, erro: .0003, borda: .7, ...LADOS });
const nos = dedos.slice(0, 4).map(d => elip(soma(soma(d.p[0], esc(palma, -.0125)), esc(dAnte, -.004)), [.0088, .0145, .0062], baseDir(dAnte, palma)));
peca('luvaNos', 'luva2', une(.006, ...nos), pesos.mao, { h: .0026, erro: .0003, borda: .9, ...LADOS });
peca('luvaCostas', 'luva2', casca(incha(palmaF, .0022), -.001, .0045, (x, y, z) => { const p = sub([x, y, z], naMao(.045, .000, -.03)); return max(abs(dot(p, dAnte)) - .020, abs(dot(p, polegarLado)) - .021, dot(p, palma) - .022); }, .002), pesos.mao, { h: .003, erro: .0003, borda: .8, ...LADOS });
dedos.forEach((d, k) => {
  const poleg = k === 4, seg = d.p.slice(0, 3).map((p, i) => cone(p, d.p[i + 1], d.r[i], d.r[i + 1]));
  peca('dedo_' + d.nome, 'pele', une(.003, ...seg), pesos.dedo(k), { h: .0028, erro: .00022, borda: .15, ...LADOS });
  const dir = unit(sub(d.p[1], d.p[0])), fim = soma(d.p[0], esc(dir, poleg ? .030 : .034));
  peca('luvaDedo_' + d.nome, 'luva', corta(.002, cone(d.p[0], d.p[1], d.r[0] + .0020, d.r[1] + .0024), plano(fim, dir)), pesos.dedo(k), { h: .0028, erro: .0003, borda: .6, ...LADOS });
});
// relógio no pulso esquerdo, por cima da luva
const cRel = soma(soma(pulso, esc(dAnte, -.044)), esc(palma, -.0290)), bRel = base(polegarLado, dAnte, esc(palma, -1));
peca('relogioPulseira', 'preto', toro(soma(pulso, esc(dAnte, -.044)), .0310, .0050, bAnte, 1, .92), () => [['punhoE', 1]], { h: .0028, erro: .0003, borda: .6 });
peca('relogio', 'preto', caixa(cRel, [.0165, .0185, .0065], .004, bRel), () => [['punhoE', 1]], { h: .0024, erro: .0003, borda: .8 });
peca('relogioTela', 'tela', caixa(soma(cRel, esc(bRel.Z, .0055)), [.0125, .0145, .0020], .001, bRel), () => [['punhoE', 1]], { h: .0018, erro: .0002, borda: 0, ao: .2 });

// ====================================================================== MOCHILA
const pMoc = () => [['mochila', 1]];
const mocCorpo = une(.03, caixa([0, 1.262, -.2080], [.1300, .1850, .0720], .045), elip([0, 1.395, -.1980], [.118, .070, .072]));
const mochila = relevo(mocCorpo, (x, y, z) => .0032 * sin(y * 34 + 2 * sin(x * 14)) * suave(.05, .11, abs(x)) + .0022 * sin(x * 30 + y * 18));
peca('mochila', 'mochila', mochila, pMoc, { h: .0062, erro: .0008, borda: .8 });
peca('mochilaTampa', 'mochila2', casca(mocCorpo, .0, .0130, (x, y, z) => smax(1.352 - .55 * max(0, -z - .20) - y, abs(x) - .150, .02), .010), pMoc, { h: .0055, erro: .0007, borda: 1 });
const bolsoM = relevo(caixa([0, 1.185, -.2850], [.0980, .0800, .0290], .024), (x, y, z) => .0026 * sin(x * 44 + 1) * suave(1.24, 1.16, y));
peca('mochilaBolso', 'mochila', bolsoM, pMoc, { h: .005, erro: .0006, borda: 1 });
peca('mochilaZiper', 'destaque', casca(bolsoM, -.0015, .0050, corta(.001, caixa([0, 1.2280, -.31], [.080, .0042, .05], .001), plano([0, 0, -.29], [0, 0, 1])), .0015), pMoc, { h: .0026, erro: .0003, borda: .4 });
peca('mochilaLados', 'mochila', par(relevo(caixa([.1420, 1.175, -.2050], [.0290, .0800, .0520], .022), (x, y, z) => .0024 * sin(z * 60 + y * 20))), pMoc, { h: .005, erro: .0006, borda: 1 });
const fitaMoc = casca(une(.02, mocCorpo, bolsoM, caixa([0, 1.36, -.21], [.11, .09, .075], .03)), .002, .0055, par(caixa([.0640, 1.27, -.3], [.0120, .40, .22], .002)), .002);
peca('mochilaFitas', 'colete2', corta(.002, fitaMoc, plano([0, 0, -.170], [0, 0, 1])), pMoc, { h: .0042, erro: .0005, borda: .6 });
peca('mochilaFivelas', 'metal', casca(une(.02, mocCorpo, bolsoM, caixa([0, 1.36, -.21], [.11, .09, .075], .03)), .004, .0080, par(caixa([.0640, 1.300, -.3], [.0165, .0110, .12], .002)), .002), pMoc, { h: .003, erro: .0004, borda: .8 });
peca('mochilaAlca', 'colete2', tubo(curva([[-.040, 1.440, -.185], [-.030, 1.486, -.186], [0, 1.496, -.188], [.030, 1.486, -.186], [.040, 1.440, -.185]], 14), .0070), pMoc, { h: .0034, erro: .0004, borda: .4 });
// saco de dormir enrolado embaixo
const rolo = relevo(cil([0, 1.034, -.1950], .1720, .0560, .018, bX), (x, y, z) => { const r = sqrt((y - 1.034) ** 2 + (z + .195) ** 2); return .0028 * sin(x * 60) * suave(.03, .05, r) * suave(.17, .13, abs(x)) - (abs(x) > .160 ? .0030 * (sin(r * 260) > 0 ? 1 : 0) * 0 : 0); });
peca('rolo', 'destaque', rolo, pMoc, { h: .0055, erro: .0007, borda: .8 });
peca('roloPontas', 'jaqueta2', par(une(.002, toro([.1700, 1.034, -.1950], .0340, .0048, bX), toro([.1705, 1.034, -.1950], .0180, .0048, bX), esf([.1700, 1.034, -.195], .0070))), pMoc, { h: .0032, erro: .0004, borda: .4 });
peca('roloFitas', 'preto', par(tubo(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 2 * PI; return [.0900, 1.034 + sin(a) * .0575, -.1950 + cos(a) * .0575]; }), .0062)), pMoc, { h: .0036, erro: .0005, borda: .5 });
