// Lojinha da partida: abre só no começo de cada round. As moedas daqui valem só nesta partida e não aparecem durante a luta.
// Quem morreu começa o round seguinte com a pistola de graça; quem ficou vivo guarda o que comprou.
import { ARMAS, IDS, CLASSES, JEITO, DANOS } from './arsenal.js';
import { LOJA } from './rounds.js';
import { REMEDIOS } from './remedios.js';
// ---- o que mexer: moedas, preços e quando cada tipo abre ----
export const LOJINHA = {
  comeca: 500, abate: 300, ganhou: 1000, perdeu: 600, maximo: 9000, gratis: 'usp', gelo: 100, // gelo: preço de cada parede
  abre: { pistola: [1, 0], sub: [2, 0], escopeta: [2, 0], fuzil: [2, 2], precisao: [2, 3], sniper: [2, 4] }, // [a partir de qual round, abates + rounds ganhos]
  preco: { usp: 0, g18: 200, miniuzi: 300, deagle: 400, m500: 400, ump: 400, thompson: 500, mp40: 600, mao12: 400, spas12: 600, m1014: 700, famas: 700, xm8: 700, scar: 800, m4a1: 900, m7: 900, an94: 900, ak: 1000, groza: 1100, parafal: 1100, sks: 900, m14: 1000, ac80: 1100, svd: 1300, kar98: 1300, awm: 1900 },
};
const CL = CLASSES.filter(([k]) => LOJINHA.abre[k]).sort((a, b) => Object.keys(LOJINHA.abre).indexOf(a[0]) - Object.keys(LOJINHA.abre).indexOf(b[0]));

export function criarLojinha({ $, cria, abas, din, sons, rounds, duelo, remedios, aoTrocar }) {
  const P = LOJINHA, eu = { moedas: 0, kit: { fuzil: '', pistola: P.gratis }, aba: 'pistola' }; let comprei = {}, fiz = 0, tTxt = 0;
  const nivel = () => duelo.fiz + rounds.pts[duelo.time], ganha = n => { eu.moedas = Math.min(P.maximo, eu.moedas + n); };
  const trava = k => { const [r, n] = P.abre[k], v = nivel(); return rounds.n < r ? `Abre no round ${r}` : v < n ? `Abre com ${n} pontos. Cada abate e cada round ganho vale 1, e você tem ${v}` : ''; }; eu.trava = trava;
  eu.comeca = () => { eu.moedas = P.comeca; eu.kit = { fuzil: '', pistola: P.gratis }; comprei = {}; fiz = 0; };
  eu.passo = () => { if (duelo.fiz > fiz) { ganha((duelo.fiz - fiz) * P.abate); fiz = duelo.fiz; } };
  eu.pontos = (meus, deles, empate) => ganha(meus * P.ganhou + (deles + empate) * P.perdeu);
  eu.round = morreu => { eu.passo(); if (morreu) eu.kit = { fuzil: '', pistola: P.gratis }; comprei = {}; if (morreu) remedios.mais('gelo', -99); eu.aba = 'pistola'; for (const [k] of CL) if (!trava(k) && !['precisao', 'sniper', 'escopeta'].includes(k)) eu.aba = k; aoTrocar(null); mostra(); };
  eu.compra = id => {
    const a = ARMAS[id], l = a?.lugar, x = P.preco[id], volta = comprei[l] || 0; if (x === undefined || rounds.fase !== LOJA || trava(a.classe)) { sons.nao(); return false; } if (eu.kit[l] === id) { aoTrocar(l); return false; }
    if (eu.moedas + volta < x) { sons.nao(); diz(`Faltam ${x - eu.moedas - volta} moedas para a ${a.nome}`); return false; } eu.moedas += volta - x; comprei[l] = x; eu.kit[l] = id; sons.compra(); aoTrocar(l); mostra(); return true; }; // trocou de ideia no mesmo round: o que pagou volta
  // parede de gelo: uma por toque, até o que cabe na mochila; com gelo infinito não precisa comprar
  eu.compraGelo = () => {
    const n = remedios.tem.gelo, cabe = REMEDIOS.gelo.cabe; if (rounds.fase !== LOJA || remedios.infinito) return false; if (n >= cabe) { sons.nao(); diz(`Só cabem ${cabe} gelos`); return false; }
    if (eu.moedas < P.gelo) { sons.nao(); diz(`Faltam ${P.gelo - eu.moedas} moedas para o gelo`); return false; } eu.moedas -= P.gelo; remedios.mais('gelo', 1); sons.compra(); mostra(); return true; };
  $('cpGelo').onclick = eu.compraGelo; eu.mostraGelo = () => { const n = remedios.tem.gelo, cabe = REMEDIOS.gelo.cabe, sem = remedios.infinito, b = $('cpGelo'); $('cpGeloN').textContent = sem ? 'Gelo infinito' : `Gelo ${n} de ${cabe}`; $('cpGeloP').replaceChildren(...sem ? [] : n >= cabe ? ['Cheio'] : ['+1', din('m', P.gelo)]); b.disabled = sem; b.classList.toggle('caro', !sem && (n >= cabe || eu.moedas < P.gelo)); b.setAttribute('aria-label', sem ? 'Gelo infinito' : `Comprar uma parede de gelo por ${P.gelo} moedas. Você tem ${n} de ${cabe}`); };
  const diz = t => { $('cpTxt').textContent = t; clearTimeout(tTxt); tTxt = setTimeout(() => { $('cpTxt').textContent = nota(); }, 2200); }, nota = () => trava(eu.aba) || (rounds.n === 1 ? 'No primeiro round só tem pistola' : 'Se morrer, você perde o que comprou');
  const mostra = eu.mostra = () => {
    clearTimeout(tTxt); $('cpTit').textContent = `Round ${rounds.n}`; $('cpMoedas').replaceChildren(din('m', eu.moedas)); $('cpTxt').textContent = nota(); eu.mostraGelo();
    abas('cpAbas', CL, eu.aba, k => { eu.aba = k; mostra(); $('cpGrade').scrollTop = 0; }); [...$('cpAbas').children].forEach((b, i) => b.classList.toggle('presa', !!trava(CL[i][0])));
    const t = trava(eu.aba); $('cpGrade').replaceChildren(...IDS.filter(i => ARMAS[i].classe === eu.aba).sort((a, b) => P.preco[a] - P.preco[b]).map(i => { const a = ARMAS[i], b = cria('button', 'item arma'), m = cria('img'), p = cria('span', 'pe'), tem = eu.kit[a.lugar] === i, x = P.preco[i]; m.src = a.foto; m.alt = ''; p.append(cria('b', '', a.nome), tem ? cria('small', '', 'Com você') : x ? din('m', x) : cria('small', '', 'Grátis')); p.append(cria('small', 'fichinha', `Corpo ${DANOS(a)[0]} · cabeça ${DANOS(a)[1]}`)); b.append(m, p); b.title = `${a.pente} balas, ${JEITO[a.modo]}`; b.setAttribute('aria-pressed', tem); if (t || !tem && eu.moedas + (comprei[a.lugar] || 0) < x) b.classList.add('caro'); b.onclick = () => eu.compra(i); return b; }));
  };
  return eu;
}
