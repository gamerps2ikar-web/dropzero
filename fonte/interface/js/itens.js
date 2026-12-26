import { vestir } from './roupa.js';
// Tudo o que dá para ter no jogo. Para criar uma skin nova: copie uma linha, mude o código, o nome, as cores e o preço (m = moedas, d = diamantes).
export const ITENS = [
  // código, tipo, nome, cor clara, cor escura, foto, preço, dinheiro, raridade (0 a 3)
  ['p_cinza', 'pele', 'Cinza', '', '', 'skin_cinza', 0, 'm', 0],
  ['p_verde', 'pele', 'Mata', '#46a35a', '', 'skin_verde', 400, 'm', 0],
  ['p_azul', 'pele', 'Maré', '#2f7fe0', '', 'skin_azul', 600, 'm', 1],
  ['p_preto', 'pele', 'Sombra', '#3a3f47', '', 'skin_preto', 800, 'm', 1],
  ['p_roxo', 'pele', 'Noite', '#8c4fe0', '', 'skin_roxo', 220, 'd', 2],
  ['p_vermelho', 'pele', 'Brasa', '#e2452f', '', 'skin_vermelho', 300, 'd', 3],
  ['p_ouro', 'pele', 'Sol', '#f0b429', '', 'skin_ouro', 450, 'd', 3],
  ['f_cinza', 'fuzil', 'Cor original', '', '', 'fuzil_cinza', 0, 'm', 0],
  ['f_selva', 'fuzil', 'Fuzil Mata', '#6fa04b', '#2c3522', 'fuzil_selva', 300, 'm', 0],
  ['f_gelo', 'fuzil', 'Fuzil Gelo', '#7fd4ff', '#1d3f66', 'fuzil_gelo', 500, 'm', 1],
  ['f_fogo', 'fuzil', 'Fuzil Fogo', '#f2542d', '#3a1512', 'fuzil_fogo', 700, 'm', 1],
  ['f_roxo', 'fuzil', 'Fuzil Neon', '#a65bf0', '#2b1846', 'fuzil_roxo', 250, 'd', 2],
  ['f_ouro', 'fuzil', 'Fuzil Ouro', '#f3bd3a', '#4a3a1c', 'fuzil_ouro', 450, 'd', 3],
  ['s_cinza', 'pistola', 'Cor original', '', '', 'pistola_cinza', 0, 'm', 0],
  ['s_selva', 'pistola', 'Pistola Mata', '#6fa04b', '#2c3522', 'pistola_selva', 200, 'm', 0],
  ['s_gelo', 'pistola', 'Pistola Gelo', '#7fd4ff', '#1d3f66', 'pistola_gelo', 300, 'm', 1],
  ['s_fogo', 'pistola', 'Pistola Fogo', '#f2542d', '#3a1512', 'pistola_fogo', 400, 'm', 1],
  ['s_roxo', 'pistola', 'Pistola Neon', '#a65bf0', '#2b1846', 'pistola_roxo', 150, 'd', 2],
  ['s_ouro', 'pistola', 'Pistola Ouro', '#f3bd3a', '#4a3a1c', 'pistola_ouro', 250, 'd', 3],
  // skins de verdade: a última coisa é a roupa (js/roupa.js). Sempre no fim da lista, porque os outros jogadores recebem o número da linha
  ['p_noob', 'pele', 'Noob', '#ffffff', '', 'skin_noob', 0, 'm', 0, 'noob'],
].map(([id, tipo, nome, claro, escuro, foto, preco, din, raro, roupa]) => ({ id, tipo, nome, claro, escuro, foto: `img/${foto}.webp`, preco, din, raro, roupa }));
export const DESTAQUES = ['p_vermelho', 'f_ouro', 'f_gelo', 'p_azul', 's_roxo', 'f_selva', 'p_roxo'];
// roleta: o que sai, a chance em % (tem que somar 100) e a cor da fatia
export const ROLETA = [['100', 20, '#e2452f'], ['fuzil', 5, '#f0a51e'], ['50', 26, '#2f7fe0'], ['pele', 5, '#3f9a52'], ['300', 7, '#8c4fe0'], ['25', 28, '#ea6f24'], ['pistola', 6, '#2aa7a0'], ['500', 3, '#d83b7d']];
export const REGRAS = { comeco: 300, giro: 200, repetida: 200, eliminacao: 20, vitoria: 100, treinoMax: 50, meta: 5 }; // moedas; meta = eliminações para ganhar o X1

const cores = new WeakMap(); // cor de fábrica do boneco
export const pintarPele = (b, item) => { const m = b.malha.material; if (!cores.has(m)) cores.set(m, m.color.clone()); if (item?.claro) m.color.set(item.claro); else m.color.copy(cores.get(m)); vestir(b, item?.roupa); };
