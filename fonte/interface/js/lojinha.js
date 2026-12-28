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

export function criarLojinha({ $, cria, abas, din, sons, rounds, duelo, remedios, aoTrocar, longa = () => 'fuzil' }) {
  const P = LOJINHA, vende = id => P.preco[id] !== undefined && (!eu.so || eu.so[IDS.indexOf(id)] === '1'), livre = () => !!eu.so && !IDS.some(i => ARMAS[i].classe === 'pistola' && vende(i)), custa = id => livre() || id === eu.dada() ? 0 : P.preco[id], eu = { so: '', dada: () => vende(P.gratis) ? P.gratis : IDS.filter(i => ARMAS[i].classe === 'pistola' && vende(i)).sort((a, b) => P.preco[a] - P.preco[b])[0] || '', // so: armas que a sala deixa usar ('' = todas); dada: a pistola de graça, ou a mais barata que a sala deixa. Sala sem pistola: todas abrem no primeiro round e saem de graça
    moedas: 0, kit: { fuzil: '', fuzil2: '', pistola: P.gratis }, aba: 'pistola' }; let comprei = {}, ultima = '', fiz = 0, tTxt = 0;
  const nivel = () => duelo.fiz + rounds.pts[duelo.time], ganha = n => { eu.moedas = Math.min(P.maximo, eu.moedas + n); };
  const trava = k => { if (livre()) return ''; const [r, n] = P.abre[k], v = nivel(); return rounds.n < r ? `Abre no round ${r}` : v < n ? `Abre com ${n} pontos. Cada abate e cada round ganho vale 1, e você tem ${v}` : ''; }; eu.trava = trava;
  eu.comeca = () => { eu.moedas = P.comeca; eu.kit = { fuzil: '', fuzil2: '', pistola: eu.dada() }; comprei = {}; ultima = ''; fiz = 0; };
  eu.passo = () => { if (duelo.fiz > fiz) { ganha((duelo.fiz - fiz) * P.abate); fiz = duelo.fiz; } };
  eu.pontos = (meus, deles, empate) => ganha(meus * P.ganhou + (deles + empate) * P.perdeu);
  eu.round = morreu => { eu.passo(); if (morreu) eu.kit = { fuzil: '', fuzil2: '', pistola: eu.dada() }; comprei = {}; ultima = ''; if (morreu) remedios.mais('gelo', -99); eu.aba = tipos()[0]?.[0] || ''; for (const [k] of tipos()) if (!trava(k) && !['precisao', 'sniper', 'escopeta'].includes(k)) eu.aba = k; aoTrocar(null); mostra(); };
  // onde a arma entra: a longa vai para o lugar vazio (primária, depois secundária). Com os dois cheios, troca a última comprada neste round, ou a que está em uso
  const casa = id => { const l = ARMAS[id].lugar; if (l !== 'fuzil') return l; return !eu.kit.fuzil ? 'fuzil' : !eu.kit.fuzil2 ? 'fuzil2' : comprei[ultima] !== undefined ? ultima : longa(); }, onde = id => ['fuzil', 'fuzil2', 'pistola'].find(l => eu.kit[l] === id), devolve = id => { const l = onde(id); return l && l !== 'pistola' && comprei[l] !== undefined ? l : ''; };
  const tipos = () => CL.filter(([k]) => IDS.some(i => ARMAS[i].classe === k && vende(i)));
  eu.compra = id => {
    const a = ARMAS[id], x = custa(id); if (!vende(id) || rounds.fase !== LOJA || trava(a.classe)) { sons.nao(); return false; }
    { const l = devolve(id); if (l) { eu.moedas += comprei[l]; delete comprei[l]; ultima = ['fuzil', 'fuzil2'].find(k => comprei[k] !== undefined) || ''; eu.kit[l] = ''; sons.pega(); aoTrocar(null, true); mostra(); diz(`Devolveu a ${a.nome}`); return false; } } // comprada agora: tocar de novo devolve
    if (onde(id)) { aoTrocar(onde(id)); return false; } const l = casa(id), volta = comprei[l] || 0;
    if (eu.moedas + volta < x) { sons.nao(); diz(`Faltam ${x - eu.moedas - volta} moedas para a ${a.nome}`); return false; } eu.moedas += volta - x; comprei[l] = x; if (l !== 'pistola') ultima = l; eu.kit[l] = id; sons.compra(); aoTrocar(l); mostra(); return true; }; // trocou de ideia no mesmo round: o que pagou volta
  // parede de gelo: uma por toque, até o que cabe na mochila; com gelo infinito não precisa comprar
  eu.compraGelo = () => {
    const n = remedios.tem.gelo, cabe = REMEDIOS.gelo.cabe; if (rounds.fase !== LOJA || remedios.infinito) return false; if (n >= cabe) { sons.nao(); diz(`Só cabem ${cabe} gelos`); return false; }
    if (eu.moedas < P.gelo) { sons.nao(); diz(`Faltam ${P.gelo - eu.moedas} moedas para o gelo`); return false; } eu.moedas -= P.gelo; remedios.mais('gelo', 1); sons.compra(); mostra(); return true; };
  $('cpGelo').onclick = eu.compraGelo; eu.mostraGelo = () => { const n = remedios.tem.gelo, cabe = REMEDIOS.gelo.cabe, sem = remedios.infinito, b = $('cpGelo'); $('cpGeloN').textContent = sem ? 'Gelo infinito' : `Gelo ${n} de ${cabe}`; $('cpGeloP').replaceChildren(...sem ? [] : n >= cabe ? ['Cheio'] : ['+1', din('m', P.gelo)]); b.disabled = sem; b.classList.toggle('caro', !sem && (n >= cabe || eu.moedas < P.gelo)); b.setAttribute('aria-label', sem ? 'Gelo infinito' : `Comprar uma parede de gelo por ${P.gelo} moedas. Você tem ${n} de ${cabe}`); };
  const diz = t => { $('cpTxt').textContent = t; clearTimeout(tTxt); tTxt = setTimeout(() => { $('cpTxt').textContent = nota(); }, 2200); }, nota = () => !eu.aba ? 'Nesta sala é só na mão: soco, faca e panela' : livre() ? 'Nesta sala as armas são de graça' : trava(eu.aba) || (rounds.n === 1 ? 'No primeiro round só tem pistola' : 'Se morrer, você perde o que comprou');
  const mostra = eu.mostra = () => {
    clearTimeout(tTxt); $('cpTit').textContent = `Round ${rounds.n}`; $('cpMoedas').replaceChildren(din('m', eu.moedas)); $('cpTxt').textContent = nota(); eu.mostraGelo();
    abas('cpAbas', tipos(), eu.aba, k => { eu.aba = k; mostra(); $('cpGrade').scrollTop = 0; }); [...$('cpAbas').children].forEach((b, i) => b.classList.toggle('presa', !!trava(tipos()[i][0])));
    const t = eu.aba && trava(eu.aba); $('cpGrade').replaceChildren(...IDS.filter(i => ARMAS[i].classe === eu.aba && vende(i)).sort((a, b) => P.preco[a] - P.preco[b]).map(i => { const a = ARMAS[i], b = cria('button', 'item arma'), m = cria('img'), p = cria('span', 'pe'), l = onde(i), tem = !!l, x = custa(i); m.src = a.foto; m.alt = ''; p.append(cria('b', '', a.nome), tem ? cria('small', '', devolve(i) ? 'Tocar devolve' : l === 'fuzil' ? 'Primária' : l === 'fuzil2' ? 'Secundária' : 'Com você') : x ? din('m', x) : cria('small', '', 'Grátis')); p.append(cria('small', 'fichinha', `Corpo ${DANOS(a)[0]} · cabeça ${DANOS(a)[1]}`)); b.append(m, p); b.title = `${a.pente} balas, ${JEITO[a.modo]}`; b.setAttribute('aria-pressed', tem); if (t || !tem && eu.moedas + (comprei[casa(i)] || 0) < x) b.classList.add('caro'); b.onclick = () => eu.compra(i); return b; }));
  };
  return eu;
}
