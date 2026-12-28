// Confere o comprovante de quem entrou com o Google (Firebase). Só o número da conta sai daqui: o e-mail não é guardado nem repassado.
const PROJETO = 'dropzero-3df96', CHAVES = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const solta = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), le = s => JSON.parse(new TextDecoder().decode(solta(s)));
let guardadas = null, vence = 0;
const chaves = async (env, denovo) => {
  if (guardadas && Date.now() < vence && !denovo) return guardadas;
  if (env.CHAVES_TESTE) return JSON.parse(env.CHAVES_TESTE); // só nos testes, com o servidor rodando no computador
  const r = await fetch(CHAVES); if (!r.ok) throw new Error('sem chaves do Google'); guardadas = (await r.json()).keys; vence = Date.now() + 1000 * Math.max(300, +(/max-age=(\d+)/.exec(r.headers.get('cache-control') || '')?.[1] || 3600)); return guardadas;
};
export async function deQuem(token, env) { // devolve o número da conta, ou '' se o comprovante não vale
  try {
    const [a, b, c] = String(token).split('.'), cab = le(a), d = le(b), agora = Date.now() / 1000; if (cab.alg !== 'RS256' || d.aud !== PROJETO || d.iss !== 'https://securetoken.google.com/' + PROJETO || !(d.exp > agora) || !(d.iat < agora + 300) || typeof d.sub !== 'string' || !d.sub || d.sub.length > 128) return '';
    let k = (await chaves(env)).find(k => k.kid === cab.kid); if (!k) k = (await chaves(env, true)).find(k => k.kid === cab.kid); if (!k) return '';
    const q = await crypto.subtle.importKey('jwk', { kty: k.kty, n: k.n, e: k.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']); return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', q, solta(c), new TextEncoder().encode(a + '.' + b)) ? d.sub : '';
  } catch { return ''; }
}
