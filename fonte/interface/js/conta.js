// conta do jogador: entra com o Google e guarda o progresso na internet. Sem biblioteca: fala direto com a API do Firebase.
// A tela do Google abre na própria página (janelinha separada falha no iPhone e no atalho da tela inicial) e volta com o comprovante depois do # do endereço.
import { NUVEM } from './contadados.js';
const JA = 'dz_conta', IDA = 'dz_entrando', igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), copia = x => x === undefined ? x : JSON.parse(JSON.stringify(x));
const le = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, poe = (k, x) => { try { x === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(x)); } catch { /* sem memória */ } };
const sorteia = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const resumo = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const dia = d => { const [a, m, x] = String(d || '').split('-').map(Number); return (a || 0) * 416 + (m || 0) * 32 + (x || 0); }, num = x => Number.isFinite(+x) ? +x : 0;

// junta o que mudou neste aparelho com o que está na conta. base = como estava na última vez que os dois ficaram iguais (null: primeira vez neste aparelho)
export const junta = (base, meu, dela, { total, parte }) => {
  const r = { ...copia(dela) }, b = base || {};
  for (const k of Object.keys(meu)) r[k] = !(k in dela) ? copia(meu[k]) : base && !igual(meu[k], b[k]) ? copia(meu[k]) : dela[k];
  const soma = (m, d, a) => base ? Math.max(0, num(d) + num(m) - num(a)) : Math.max(num(m), num(d)); // na primeira vez fica o maior, para não somar em dobro
  r.moedas = soma(meu.moedas, dela.moedas, b.moedas); r.dia = soma(meu.dia, dela.dia, b.dia);
  for (const k of ['tem', 'ganhos']) r[k] = [...new Set([...(dela[k] || []), ...(meu[k] || [])])];
  r.num = { ...dela.num }; for (const k in meu.num || {}) r.num[k] = soma(meu.num[k], dela.num?.[k], b.num?.[k]);
  [r.nivel, r.xp] = parte(soma(total(meu), total(dela), base ? total(b) : 0));
  const m = meu.mis || {}, d = dela.mis || {}; r.mis = copia(dia(m.d) > dia(d.d) ? m : dia(m.d) < dia(d.d) ? d : { d: m.d, v: [0, 1, 2].map(i => Math.max(num(m.v?.[i]), num(d.v?.[i]))), g: [0, 1, 2].map(i => Math.max(num(m.g?.[i]), num(d.g?.[i]))) });
  const p = meu.pres || {}, q = dela.pres || {}; r.pres = copia(dia(p.d) > dia(q.d) || dia(p.d) === dia(q.d) && num(p.n) > num(q.n) ? p : q);
  const g = num(meu.giroT) > num(dela.giroT) ? meu : dela; r.giro = g.giro || ''; r.giroT = num(g.giroT);
  return r;
};

// le/usa: progresso deste aparelho; pode: agora dá para mexer na tela (está no menu); mudou: redesenha o quadro da conta
export const criarConta = ({ tira, usa, pode, mudou, avisa, conta: nivel, nuvem = NUVEM }) => {
  const eu = { ligada: false, dentro: false, nome: '', estado: '' }, P = nuvem; const nasci = Date.now(); let eq = null, vale = null, fazendo = null, denovo = false, tempo = 0, erros = 0;
  try { eu.ligada = !!(P.chave && P.projeto && P.google && window.top === window && window.isSecureContext && crypto.subtle); } catch { /* dentro de outra página: sem conta */ }
  if (!eu.ligada) { eu.mexeu = () => {}; return eu; }
  const A = P.auth || 'https://identitytoolkit.googleapis.com/v1/', S = P.token || 'https://securetoken.googleapis.com/v1/token', F = P.banco || 'https://firestore.googleapis.com/v1/', G = P.tela || 'https://accounts.google.com/o/oauth2/v2/auth', aqui = location.origin + location.pathname.replace(/index\.html$/, '');
  const pega = async (u, o = {}) => { const r = await fetch(u, { ...o, cache: 'no-store', referrerPolicy: 'strict-origin-when-cross-origin' }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error?.message || j.error?.status || r.status), { n: r.status, s: j.error?.status || '' }); return j; }, manda = (u, x) => pega(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(x) });
  const guarda = () => poe(JA, eq), diz = t => { eu.estado = t; mudou(); }, sai = () => { eq = null; vale = null; eu.dentro = false; eu.nome = ''; poe(JA, null); };
  eq = le(JA); if (!eq?.uid || !eq.r) eq = null; if (eq) { eu.dentro = true; eu.nome = eq.nome; }

  // chave de uma hora; quando vence, pede outra
  const chave = async () => { if (vale && vale.ate > Date.now() + 60000) return vale.t; const r = await pega(`${S}?key=${P.chave}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: eq.r }) }); if (eq && r.refresh_token) { eq.r = r.refresh_token; guarda(); } vale = { t: r.id_token, ate: Date.now() + r.expires_in * 1000 }; return vale.t; };
  const folha = () => `${F}projects/${P.projeto}/databases/(default)/documents/jogadores/${eq.uid}`;
  const busca = async t => { try { const r = await pega(folha(), { headers: { Authorization: 'Bearer ' + t } }); return { dados: JSON.parse(r.fields.dados.stringValue), marcas: (r.fields.marcas?.stringValue || '').split(' '), v: r.updateTime }; } catch (e) { if (e.n === 404) return null; throw e; } };
  const grava = (t, dados, marcas, v) => pega(`${F}projects/${P.projeto}/databases/(default)/documents:commit`, { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: [{ update: { name: `projects/${P.projeto}/databases/(default)/documents/jogadores/${eq.uid}`, fields: { dados: { stringValue: JSON.stringify(dados) }, marcas: { stringValue: marcas.join(' ') } } }, currentDocument: v ? { updateTime: v } : { exists: false } }] }) });

  // deixa a conta e o aparelho iguais. "indo" guarda o que foi mandado: se a internet cair depois de gravar, a próxima vez reconhece pela marca e não soma duas vezes
  const passo = async () => {
    const t = await chave(); let certo = false; for (let i = 0; i < 5 && !certo; i++) {
      const r = await busca(t); if (!eq) return; if (eq.indo) { if (r?.marcas.includes(eq.indo.n)) eq.base = eq.indo.dados; eq.indo = null; }
      if (!pode()) { denovo = true; return; }
      const meu = tira(), novo = r ? junta(eq.base, meu, r.dados, nivel) : copia(meu); if (Object.keys(meu).some(k => !igual(novo[k], meu[k]))) usa(novo); const fica = { ...novo, ...tira() }; // o que é do outro tipo de aparelho segue junto, sem mexer
      if (r && igual(fica, r.dados)) { eq.base = fica; guarda(); certo = true; break; }
      const n = sorteia().slice(0, 10); eq.indo = { n, dados: fica }; guarda();
      try { await grava(t, fica, [n, ...(r?.marcas || [])].filter(Boolean).slice(0, 20), r?.v); } catch (e) { if (e.n === 409 || e.n === 412 || /FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED/.test(e.s)) { eq.indo = null; await new Promise(k => setTimeout(k, 120 + Math.random() * 400 * i)); if (!eq) return; continue; } throw e; }
      if (!eq) return; eq.base = fica; eq.indo = null; guarda(); certo = true;
    }
    if (!certo) throw new Error('muito ocupado');
    eq && (eq.t = Date.now(), guarda()); erros = 0; diz('Tudo guardado na sua conta.');
  };
  eu.sinc = () => { if (!eq) return Promise.resolve(false); if (fazendo) { denovo = true; return fazendo; } clearTimeout(tempo); tempo = 0; fazendo = passo().then(() => true, e => { if (/TOKEN_EXPIRED|USER_NOT_FOUND|USER_DISABLED|INVALID_REFRESH_TOKEN|INVALID_GRANT/i.test(e.message)) { sai(); diz(''); avisa('Entre com o Google de novo para continuar guardando.', 6); return false; } erros++; diz(navigator.onLine === false || e instanceof TypeError ? 'Sem internet. Guardo assim que voltar.' : `Não consegui guardar agora (${String(e.message).slice(0, 60)}). Tento de novo sozinho.`); eu.erro = e.message; return false; }).then(ok => { fazendo = null; if (eq && (denovo || !ok)) { denovo = false; marca(ok ? 4000 : Math.min(300000, 8000 * 2 ** erros)); } return ok; }); return fazendo; };
  const marca = ms => { if (!tempo) tempo = setTimeout(() => { tempo = 0; if (pode()) eu.sinc(); else marca(4000); }, ms); };
  eu.mexeu = () => { if (eq && !fazendo) marca(4000); else if (eq) denovo = true; };
  addEventListener('online', () => { if (eq) { clearTimeout(tempo); tempo = 0; marca(500); } }); document.addEventListener('visibilitychange', () => { if (!eq || !pode()) return; if (document.hidden ? tempo : Date.now() - (eq.t || 0) > 30000) eu.sinc(); });

  // dentro do Instagram e do Facebook o Google recusa entrar
  eu.entrar = async () => { if (/FBAN|FBAV|Instagram|TikTok|musical_ly|; wv\)/i.test(navigator.userAgent)) { avisa('Abra o jogo no Safari ou no Chrome para entrar com o Google.', 6); return; } const n = sorteia(), s = sorteia(); poe(IDA, { n, s, t: Date.now() }); location.assign(`${G}?${new URLSearchParams({ client_id: P.google, redirect_uri: aqui, response_type: 'id_token', scope: 'openid email profile', nonce: await resumo(n), state: s, prompt: 'select_account', hl: 'pt-BR' })}`); };
  // voltou da tela do Google
  const volta = async () => { const h = new URLSearchParams((window.dzVolta || location.hash).slice(1)), s = h.get('state'); if (!s || !(h.get('id_token') || h.get('error'))) return; const ida = le(IDA); poe(IDA, null); if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    if (h.get('error')) { if (h.get('error') !== 'access_denied') avisa(`O Google não deixou entrar (${h.get('error').slice(0, 40)}).`, 6); return; } if (!ida || ida.s !== s || Date.now() - ida.t > 36e5) { avisa('A entrada demorou demais. Tente entrar de novo.', 5); return; }
    try { diz('Entrando...'); const r = await manda(`${A}accounts:signInWithIdp?key=${P.chave}`, { postBody: new URLSearchParams({ id_token: h.get('id_token'), providerId: 'google.com', nonce: ida.n }).toString(), requestUri: 'http://localhost', returnSecureToken: true, returnIdpCredential: true }); if (!r.idToken) throw new Error(r.errorMessage || 'sem resposta');
      vale = { t: r.idToken, ate: Date.now() + r.expiresIn * 1000 }; eq = { uid: r.localId, r: r.refreshToken, nome: String(r.firstName || r.displayName || '').split(' ')[0].slice(0, 20), base: null, indo: null }; eu.dentro = true; eu.nome = eq.nome; guarda(); diz('Guardando...'); const ok = await eu.sinc(); avisa(ok ? 'Conta ligada! Seu progresso está guardado.' : 'Entrou, mas ainda não consegui guardar. Tento de novo sozinho.', 5);
    } catch (e) { eu.erro = e.message; diz(''); avisa(e instanceof TypeError ? 'Sem internet para entrar. Tente de novo.' : `Não deu para entrar (${String(e.message).slice(0, 70)}).`, 8); } };
  eu.token = () => eq ? chave() : Promise.resolve(''); // comprovante para o servidor do jogo saber de quem é a conta (src/google.js)
  eu.sair = async () => { if (fazendo) await fazendo; if (!await eu.sinc()) return false; clearTimeout(tempo); tempo = 0; sai(); return true; };
  eu.apagar = async () => { if (fazendo) await fazendo; const t = await chave(); await pega(folha(), { method: 'DELETE', headers: { Authorization: 'Bearer ' + t } }); let r = true; try { await manda(`${A}accounts:delete?key=${P.chave}`, { idToken: t }); } catch { r = false; } clearTimeout(tempo); tempo = 0; sai(); diz(''); return r; };
  eu.comeca = () => volta().then(() => { window.dzVolta = ''; if (eq && !(eq.t > nasci)) return eu.sinc(); return eu.dentro; });
  // de quem é um link de presente: o resumo do código com o e-mail da conta que está dentro
  eu.presente = async c => { const e = JSON.parse(atob((await chave()).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email || ''; return resumo(c + ':' + e.toLowerCase()); }; return eu;
};
