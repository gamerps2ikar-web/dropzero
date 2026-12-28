// Mochila (inventário), tela cheia como nos jogos do gênero: itens em quadradinhos à esquerda, o boneco no meio e as armas empilhadas à direita.
// Arrastar uma arma para cima ou para baixo troca a ordem; arrastar para fora guarda. Tocar põe na mão. A partida continua andando.
import { ARMAS, DANOS } from './arsenal.js';
import { LOJINHA } from './lojinha.js';
const BOTAO = { fuzil: 'bArma', pistola: 'bPistola', faca: 'bFaca' }, VAZIO = { fuzil: 'Sem arma principal', pistola: 'Sem pistola', faca: 'Sem arma branca' }, ITENS = [['kit', 'Kit médico', 'bKit'], ['inala', 'Inalador', 'bInala'], ['gelo', 'Parede de gelo', 'bGelo']], ESPACOS = 6;
// a cor da arma, da mais simples à melhor: cinza, verde, azul, roxo e laranja
const COR = id => { const p = LOJINHA.preco[id]; return p === undefined ? 1 : p >= 1300 ? 5 : p >= 1000 ? 4 : p >= 600 ? 3 : p >= 300 ? 2 : 1; };
export function criarMochila({ $, cria, conf, guarda, tenho, cena, remedios, sons, avisa, aoMudar, fecha, mao, pega, br = () => null }) { // br: na ilha do Battle Royale a arma tirada cai no chão, e aparecem o colete e o capacete
  const eu = { fora: new Set() }, { fora } = eu; if (!Array.isArray(conf.ordem) || [...conf.ordem].sort().join() !== 'faca,fuzil,pistola') conf.ordem = ['fuzil', 'pistola', 'faca'];
  // a mesma ordem vale para os botões da tela e para as teclas 1, 2 e 3
  const arruma = () => { cena.ordem = conf.ordem.map(l => BOTAO[l]); conf.ordem.forEach((l, i) => { const b = $(BOTAO[l]), t = b.querySelector('i'); b.style.order = i + 1; t.dataset.tecla = cena.teclas?.tecla('arma' + (i + 1), true) ?? i + 1; if (!cena.manete?.usando) t.textContent = t.dataset.tecla; }); }; eu.arruma = arruma;
  const passa = (l, i) => { const o = conf.ordem.filter(k => k !== l); o.splice(Math.max(0, Math.min(2, i)), 0, l); if (o.join() === conf.ordem.join()) return; conf.ordem = o; guarda(); arruma(); mostra(); };
  eu.leva = (l, sim) => { const ilha = br(); if (ilha) { if (!ilha.solta(l)) { sons.nao(); avisa('Essa fica com você', 2); return false; } mostra(); return true; } if (sim) fora.delete(l); else { if (!conf.ordem.some(k => k !== l && tenho(k) && !fora.has(k))) { sons.nao(); avisa('Fique com pelo menos uma arma', 2.2); return false; } fora.add(l); } aoMudar(); mostra(); return true; };
  eu.zera = () => { fora.clear(); };
  const arma = (l, i) => {
    const id = tenho(l), a = ARMAS[id], guardada = fora.has(l), c = cria('div', `mch c${id ? COR(id) : 0}` + (guardada || !id ? ' fora' : '') + (id && !guardada && mao() === l ? ' mao' : '')), f = cria('button', 'foto'), t = cria('div', 'diz'), pe = cria('div', 'acao'); c.dataset.l = l;
    f.append(cria('em', '', i + 1)); if (a) { const m = cria('img'); m.src = a.foto; m.alt = ''; m.draggable = false; f.append(m); } f.setAttribute('aria-label', a ? `Usar ${a.nome}` : VAZIO[l]); f.disabled = !id || guardada;
    t.append(cria('b', '', a ? a.nome : VAZIO[l])); if (a) t.append(...(guardada ? ['Guardada'] : a.pente ? [`Corpo ${DANOS(a)[0]}`, `Cabeça ${DANOS(a)[1]}`] : [`Dano ${a.dano}`]).map(x => cria('small', '', x)));
    const s = cria('button', 'seta'), d = i ? -1 : 1, k = cria('button', 'leva', guardada ? 'Pegar' : br() ? 'Largar' : 'Tirar'); s.append(cria('i', d < 0 ? 'sobe' : 'desce')); s.setAttribute('aria-label', d < 0 ? 'Subir na ordem' : 'Descer na ordem'); s.onclick = () => passa(l, i + d); k.disabled = !id; k.onclick = () => eu.leva(l, guardada); pe.append(s, k); c.append(f, t, pe);
    let q = null, x0 = 0, y0 = 0, foi = false; const solta = () => { q = null; c.classList.remove('pega', 'larga'); c.style.transform = ''; }, area = [f, t];
    for (const o of area) { // foto e nome servem de pegador
      o.onpointerdown = e => { if (q !== null || e.button > 0 || !id) return; q = e.pointerId; x0 = e.clientX; y0 = e.clientY; foi = false; try { o.setPointerCapture(q); } catch { /* segue */ } };
      o.onpointermove = e => { if (e.pointerId !== q) return; const x = e.clientX - x0, y = e.clientY - y0; if (!foi && Math.hypot(x, y) < 8) return; foi = true; c.classList.add('pega'); c.classList.toggle('larga', !guardada && x < -90); c.style.transform = `translate(${Math.min(20, x)}px,${y}px)`; };
      o.onpointercancel = e => { if (e.pointerId === q) solta(); };
      o.onpointerup = e => { if (e.pointerId !== q) return; const x = e.clientX - x0, y = e.clientY - y0, h = c.getBoundingClientRect().height || 1; solta(); if (!foi) { if (!guardada) { pega(l); mostra(); } return; } if (!guardada && x < -90) eu.leva(l, false); else if (Math.abs(y) > h * .45) passa(l, i + Math.sign(y) * Math.max(1, Math.round(Math.abs(y) / h))); };
    }
    f.onclick = e => { if (e.detail === 0) { pega(l); mostra(); } }; return c; // teclado e controle
  };
  const mostra = eu.mostra = () => {
    $('mcArmas').replaceChildren(...conf.ordem.map(arma));
    $('mcItens').replaceChildren(...ITENS.map(([t, nome, bt]) => { const n = t === 'gelo' && remedios.infinito ? '∞' : remedios.tem[t], b = cria('button', 'espaco'); b.append($(bt).querySelector('svg').cloneNode(true), cria('span', '', br() && t === 'gelo' ? 'Gelo' : nome), cria('b', '', n)); b.disabled = !n; b.onclick = () => { fecha(); remedios.usar(t); }; return b; }), ...(br()?.protecao() || []).map(([nome, svg, n, k]) => { const b = cria('button', 'espaco'), t = document.createElement('template'); t.innerHTML = svg; b.append(t.content.firstChild, cria('span', '', nome), cria('b', '', n ? `${Math.ceil(k * 100)}%` : '0')); b.disabled = true; if (n) b.style.opacity = 1; return b; }), ...(br()?.municao() || []).map(([nome, svg, n, cor]) => { const b = cria('button', 'espaco bala'), t = document.createElement('template'); t.innerHTML = svg; t.content.firstChild.style.color = cor; b.append(t.content.firstChild, cria('span', '', nome), cria('b', '', n)); b.disabled = true; if (n) b.style.opacity = 1; return b; }), ...Array.from({ length: br() ? 0 : ESPACOS - ITENS.length }, () => cria('i', 'espaco')));
  };
  arruma(); return eu;
}
