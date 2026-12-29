// O que a central e as salas usam em comum.
export const objeto = x => x && typeof x === 'object' && !Array.isArray(x);
export const sorteia = (n = 16) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
export const resumo = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
export const idDe = async chave => (await resumo(chave)).slice(0, 12); // o id que os outros veem não revela a chave de quem entrou
export const limpa = (s, n) => String(s ?? '').normalize('NFC').replace(/[\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
export const semAcento = s => String(s).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); // "Zé_Lito" e "zelito" são o mesmo apelido
// recado de voz: na frente vai o número da conta de quem fala, posto pelo servidor
export const comDono = (id, som) => { const x = new Uint8Array(4 + som.byteLength); new DataView(x.buffer).setUint32(0, id >>> 0); x.set(new Uint8Array(som), 4); return x.buffer; };
