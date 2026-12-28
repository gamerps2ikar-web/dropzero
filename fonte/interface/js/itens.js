// Tudo o que dá para ter no jogo: personagens, skins de arma (valem em qualquer arma) e skins da parede de gelo.
import { vestir } from './roupa.js';
import { PINTURAS, geometriaArma } from './armas.js';
import { GELOS, geometriaGelo } from './gelos.js';
const PELES = [ // código, nome, frase. O desenho de cada um está em dados/roupa_<código>.json (feito por gerador/roupa_jogo.mjs)
  ['ze', 'Zé Treino', 'Boné, camiseta e disposição.'],
  ['bia', 'Bia', 'Black alinhado e pronta pra correr.'],
  ['cabo', 'Cabo Bravo', 'Chegou primeiro e já marcou posição.'],
  ['raio', 'Raio', 'Luta com a força da tempestade.'],
  ['mare', 'Capitã Maré', 'O mar inteiro é o mapa dela.'],
  ['bloco', 'Minerim', 'Quadrado por fora, ouro por dentro.'],
  ['coxinha', 'Coxinha', 'Quentinha e perigosa.'],
  ['onca', 'Pintada', 'Quando você ouve, já foi.'],
  ['kairo', 'Kairo', 'Honra antiga, armadura do futuro.'],
  ['sombra', 'Sombra', 'Você viu? Nem eu.'],
  ['astro', 'Astro', 'Pousou no lugar errado, na hora certa.'],
  ['caveira', 'Alma Verde', 'O fogo dele não apaga.'],
  ['sapo', 'Rei Sapo', 'Beija e vê no que dá.'],
  ['tv', 'Zapeador', 'Muda de canal, muda de vida.'],
  ['abobora', 'Jaca Bóbora', 'Acesa a noite inteira.'],
  ['capivara', 'Capi', 'De boa. Até apertar o gatilho.'],
  ['cacto', 'Seu Espinho', 'Abraço dele dói.'],
  ['craque', 'Camisa 10', 'Joga de terno, se precisar.'],
  ['lanca', 'Sir Trovão', 'Cavaleiro de uma mesa só.'],
  ['farao', 'Faraó', 'Acordou depois de 4 mil anos.'],
  ['zumbi', 'Zumbinho', 'Perdeu a cabeça, achou a mira.'],
  ['pipoca', 'Pipoca', 'Estoura na hora do tiro.'],
  ['robo', 'Lata Velha', 'Range, mas não falha.'],
  ['tubarao', 'Dentada', 'Sentiu o cheiro de longe.'],
  ['lava', 'Vulcão', 'Lendária. Feito de pedra e magma.'],
  ['saturno', 'Cosmo', 'Lendária. Um planeta de tênis.'],
  ['dragao', 'Dragão Dourado', 'Lendária. Guarda o ouro e a safe.'],
  ['rainha', 'Rainha do Gelo', 'Lendária. A parede é só o começo.'],
  ['noob', 'Noob', 'Todo mundo começa assim.'],
  ['caramelo', 'Caramelo', 'O dono da rua. É de quem chama os amigos.'],
  ['lila', 'Lila', 'Fofa até a partida começar.'],
  ['teo', 'Téo', 'Café, barba feita e mira certa.'],
  ['nina', 'Nina', 'Chega sorrindo, sai ganhando.'],
];
// ---- quanto custa ---- o número é o da lista de skins: { número: preço }. Quem não está aqui é pago em diamantes
const GRATIS = { pele: [1, 2, 29], arma: [1, 2], gelo: [1, 2, 3] };
const PRESENTE = { pele: [30], arma: [], gelo: [] }; // não se compra: ganha quem compartilha o jogo (din 's')
const MOEDAS = { pele: { 3: 800, 4: 1000, 5: 1000, 6: 1200, 14: 1500, 17: 1500, 19: 2000, 31: 2000, 32: 1200, 33: 1500 }, arma: { 3: 400, 4: 500, 5: 500, 6: 600, 9: 800 }, gelo: { 4: 300, 5: 400, 7: 500, 10: 600 } };
const DIAMANTES = { pele: [300, 600], arma: [200, 350], gelo: [160, 280] }, LENDARIAS = { pele: 25, arma: 21, gelo: 22 }; // [paga, lendária]; lendária é desse número em diante
const poe = (tipo, letra, foto, l) => l.map((x, i) => { const n = i + 1, gratis = GRATIS[tipo].includes(n), moeda = MOEDAS[tipo][n], dado = PRESENTE[tipo].includes(n), lenda = !dado && !moeda && n >= LENDARIAS[tipo]; return { id: letra + x.id, n, tipo, nome: x.nome, frase: x.frase || '', foto: `img/${foto}_${x.id}.webp`, preco: gratis ? 0 : dado ? 1 : moeda || DIAMANTES[tipo][lenda ? 1 : 0], din: dado ? 's' : gratis || moeda ? 'm' : 'd', raro: gratis ? 0 : dado ? 4 : moeda ? 1 : lenda ? 3 : 2, x }; });
export const ITENS = [
  { id: 'p_cinza', tipo: 'pele', nome: 'Cinza', foto: 'img/skin_cinza.webp', preco: 0, din: 'm', raro: 0 },
  { id: 'a_original', tipo: 'arma', nome: 'Cor original', foto: 'img/a_ak.webp', preco: 0, din: 'm', raro: 0 },
  ...poe('pele', 'p_', 'skin', PELES.map(([id, nome, frase]) => ({ id, nome, frase }))).map(i => ({ ...i, claro: '#ffffff', roupa: i.x.id })),
  ...poe('arma', 'a_', 'tinta', PINTURAS).map(i => ({ ...i, geo: arma => geometriaArma(arma, i.x) })),
  ...poe('gelo', 'g_', 'gelo', GELOS).map(i => i.n === 1 ? i : ({ ...i, geo: () => geometriaGelo(i.x), cor: i.x.a.c })),
];
// onde cada skin vai: a mesma skin de arma pode ficar em uma, em duas ou nas três
export const LUGARES = { pele: ['pele', 'p_noob', 'Personagem'], fuzil: ['arma', 'a_original', 'Principal'], pistola: ['arma', 'a_original', 'Secundária'], corte: ['arma', 'a_original', 'Faca'], parede: ['gelo', 'g_comum', 'Gelo'] };
// as cores antigas saíram da loja: quem tinha comprado recebe o que pagou de volta
export const VELHOS = { p_verde: [400, 'm'], p_azul: [600, 'm'], p_preto: [800, 'm'], p_roxo: [220, 'd'], p_vermelho: [300, 'd'], p_ouro: [450, 'd'], f_selva: [300, 'm'], f_gelo: [500, 'm'], f_fogo: [700, 'm'], f_roxo: [250, 'd'], f_ouro: [450, 'd'], s_selva: [200, 'm'], s_gelo: [300, 'm'], s_fogo: [400, 'm'], s_roxo: [150, 'd'], s_ouro: [250, 'd'] };
export const DESTAQUES = ['p_dragao', 'a_dragao', 'p_mare', 'g_palacio', 'a_xadrez', 'p_kairo', 'g_flores'];
// roleta: o que sai, a chance em % (tem que somar 100) e a cor da fatia. Skin só sai das que custam moedas
export const ROLETA = [['100', 20, '#e2452f'], ['arma', 6, '#f0a51e'], ['50', 26, '#2f7fe0'], ['pele', 4, '#3f9a52'], ['300', 7, '#8c4fe0'], ['25', 28, '#ea6f24'], ['gelo', 6, '#2aa7a0'], ['500', 3, '#d83b7d']];
export const REGRAS = { comeco: 300, giro: 200, repetida: 200, eliminacao: 20, vitoria: 100, treinoMax: 50, meta: 5 }; // moedas; meta = eliminações para ganhar o X1

const cores = new WeakMap(); // cor de fábrica do boneco
export const pintarPele = (b, item) => { const m = b.malha.material; if (!cores.has(m)) cores.set(m, m.color.clone()); if (item?.claro) m.color.set(item.claro); else m.color.copy(cores.get(m)); vestir(b, item?.roupa); };
