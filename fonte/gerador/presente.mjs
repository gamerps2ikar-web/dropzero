// cria um link de presente que só funciona na conta daquele e-mail, uma vez. O e-mail e o código não ficam gravados em lugar nenhum: anote o link.
import { createHash, randomBytes } from 'node:crypto'; import { readFileSync, writeFileSync } from 'node:fs';
const [, , email, dia = 0, moedas = 0] = process.argv; if (!/@/.test(email || '')) throw new Error('uso: node gerador/presente.mjs <e-mail> <diamantes> [moedas]');
const L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', codigo = [...randomBytes(20)].map(n => L[n % L.length]).join(''), h = createHash('sha256').update(codigo + ':' + email.trim().toLowerCase()).digest('hex'), f = new URL('../interface/js/presentes.js', import.meta.url), s = readFileSync(f, 'utf8');
writeFileSync(f, s.replace(/\};\s*$/, `  '${h}': { dia: ${+dia}, moedas: ${+moedas} },\n};\n`)); console.log('https://gamerps2ikar-web.github.io/dropzero/?presente=' + codigo);
