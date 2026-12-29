// A central: contas (apelido único e número), amigos, conversas, lista de salas, equipes (duo, trio e quarteto), a voz da equipe na tela inicial e a fila do Battle Royale. É um objeto só, com banco próprio (SQLite), e todo mundo com o jogo aberto fica ligado nela.
// Cada recado do jogo vem como { t: o que é, r: número do pedido, ... }; a resposta volta com o mesmo r. Se deu errado vem { erro: 'motivo' }.
import { DurableObject } from 'cloudflare:workers';
import { comDono, idDe, limpa, objeto, resumo, semAcento, sorteia } from './comum.js';
import { deQuem } from './google.js';

// ---- o que mexer ----
const MODOS = { x1: 2, '2x2': 4, '3x3': 6, '4x4': 8 }, ROUNDS = [7, 12, 15];
const BR = { max: 50, sozinho: 8000, lobby: 20000, fecha: 2500 }; // quanto um só espera na tela inicial até abrir o lobby; quanto dura o lobby; com quanto falta ninguém mais entra
const CABE = { 1: 50, 2: 50, 3: 48, 4: 48 }, EQUIPE = { sumiu: 45000, erros: 8 }; // pessoas na ilha para cada tamanho de equipe; quanto a vaga de quem caiu fica guardada
const MAX = { amigos: 200, pedidos: 50, papo: 60, geral: 60, texto: 100, contasDia: 400 /* por internet: no 4G muita gente divide o mesmo endereço */, salas: 60 }, POR_SEGUNDO = 12, PROIBIDOS = /^(admin|administrador|moderador|suporte|dropzero|jogador|bot|google)/;

export class Central extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.vez = Promise.resolve(); this.novasDe = new Map(); this.erros = new Map(); this.ritmo = new Map(); this.avisaSalas = 0;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS gente(id INTEGER PRIMARY KEY, google TEXT UNIQUE, aparelho TEXT UNIQUE, nome TEXT NOT NULL, chave TEXT NOT NULL UNIQUE, codigo TEXT NOT NULL, nivel INTEGER NOT NULL DEFAULT 1, criou INTEGER, viu INTEGER);
      CREATE TABLE IF NOT EXISTS amigo(a INTEGER, b INTEGER, lido INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(a, b)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS pedido(de INTEGER, para INTEGER, quando INTEGER, PRIMARY KEY(para, de)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS fala(n INTEGER PRIMARY KEY AUTOINCREMENT, par TEXT NOT NULL, de INTEGER NOT NULL, txt TEXT NOT NULL, quando INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS fala_par ON fala(par, n);
      CREATE TABLE IF NOT EXISTS sala(id TEXT PRIMARY KEY, nome TEXT NOT NULL, busca TEXT NOT NULL, modo TEXT NOT NULL, regra TEXT NOT NULL, senha TEXT NOT NULL, dono INTEGER NOT NULL, gente INTEGER NOT NULL DEFAULT 0, jogando INTEGER NOT NULL DEFAULT 0, criou INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS equipe(codigo TEXT PRIMARY KEY, lider INTEGER NOT NULL, tam INTEGER NOT NULL, criou INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS membro(id INTEGER PRIMARY KEY, codigo TEXT NOT NULL, entrou INTEGER NOT NULL, pronto INTEGER NOT NULL DEFAULT 0, roupa TEXT NOT NULL DEFAULT '{}', saiu INTEGER NOT NULL DEFAULT 0, mi INTEGER NOT NULL DEFAULT 0, fo INTEGER NOT NULL DEFAULT 1);
      CREATE INDEX IF NOT EXISTS membro_equipe ON membro(codigo, entrou);`);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('oi', 'oi'));
  }

  async fetch(pedido) {
    const [cliente, ws] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(ws); ws.serializeAttachment({ id: 0, ip: pedido.headers.get('x-ip') || '' }); return new Response(null, { status: 101, webSocket: cliente });
  }

  // ---------- quem está ligado ----------
  de(ws) { return ws.deserializeAttachment() || { id: 0 }; }
  marca(ws, x) { const a = { ...this.de(ws), ...x }; ws.serializeAttachment(a); return a; }
  ligados(id) { return this.ctx.getWebSockets().filter(w => { const a = this.de(w); return a.id === id && !a.fora; }); }
  manda(ws, x) { try { ws.send(JSON.stringify(x)); } catch { /* já caiu */ } }
  paraQuem(id, x) { for (const w of this.ligados(id)) this.manda(w, x); }
  todos(x) { const s = JSON.stringify(x); for (const w of this.ctx.getWebSockets()) if (this.de(w).id) try { w.send(s); } catch { /* já caiu */ } }
  linha(q, ...v) { return this.sql.exec(q, ...v).toArray()[0] || null; }
  onde(id) { const l = this.ligados(id); return !l.length ? '' : l.map(w => this.de(w).onde).find(Boolean) || 'inicio'; }

  // ---------- amigos ----------
  ehAmigo(a, b) { return !!this.linha('SELECT 1 x FROM amigo WHERE a=? AND b=?', a, b); }
  amigos(id) {
    const l = this.sql.exec('SELECT g.id, g.nome, g.nivel, m.lido FROM amigo m JOIN gente g ON g.id=m.b WHERE m.a=? ORDER BY g.nome COLLATE NOCASE', id).toArray().map(g => { const u = this.linha('SELECT count(*) q, max(n) m FROM fala WHERE par=? AND de=? AND n>?', this.par(id, g.id), g.id, g.lido); return { id: g.id, nome: g.nome, nivel: g.nivel, onde: this.onde(g.id), novas: u?.q || 0 }; });
    return { t: 'amigos', l, pedidos: this.sql.exec('SELECT g.id, g.nome, g.nivel FROM pedido p JOIN gente g ON g.id=p.de WHERE p.para=? ORDER BY p.quando DESC', id).toArray() };
  }
  par(a, b) { return a < b ? `${a}:${b}` : `${b}:${a}`; }
  mostra(id) { if (this.ligados(id).length) this.paraQuem(id, this.amigos(id)); }
  avisaAmigos(id) { const onde = this.onde(id), x = { t: 'onde', id, onde }; for (const { b } of this.sql.exec('SELECT b FROM amigo WHERE a=?', id).toArray()) this.paraQuem(b, x); }
  liga(a, b) { for (const [x, y] of [[a, b], [b, a]]) { this.sql.exec('INSERT OR IGNORE INTO amigo(a,b) VALUES(?,?)', x, y); this.sql.exec('DELETE FROM pedido WHERE de=? AND para=?', x, y); } this.mostra(a); this.mostra(b); }
  cheio(id) { return this.linha('SELECT count(*) q FROM amigo WHERE a=?', id).q >= MAX.amigos; }

  // ---------- equipes do Battle Royale: quem convida ou gera o código é o líder; os outros aparecem na tela inicial dele e ele na deles ----------
  membro(id) { return this.linha('SELECT * FROM membro WHERE id=?', id); }
  membros(codigo) { return this.sql.exec('SELECT m.*, g.nome, g.nivel FROM membro m JOIN gente g ON g.id=m.id WHERE m.codigo=? ORDER BY m.entrou, m.id', codigo).toArray(); }
  equipe(codigo) { const e = codigo && this.linha('SELECT * FROM equipe WHERE codigo=?', codigo); if (!e) return { t: 'equipe', c: '' }; return { t: 'equipe', c: e.codigo, tam: e.tam, lider: e.lider, l: this.membros(codigo).map(m => ({ id: m.id, nome: m.nome, nivel: m.nivel, pronto: m.pronto, onde: m.saiu ? '' : this.onde(m.id), mi: m.mi, fo: m.fo, ...JSON.parse(m.roupa) })) }; }
  mostraEquipe(codigo) { const x = this.equipe(codigo); for (const m of x.l || []) this.paraQuem(m.id, x); return x; }
  saiEquipe(id, avisa = true) {
    const m = this.membro(id); if (!m) return; this.sql.exec('DELETE FROM membro WHERE id=?', id); if (avisa) this.paraQuem(id, { t: 'equipe', c: '' }); const l = this.membros(m.codigo); if (!l.length) { this.sql.exec('DELETE FROM equipe WHERE codigo=?', m.codigo); return; }
    this.sql.exec('UPDATE equipe SET lider=? WHERE codigo=? AND lider=?', l[0].id, m.codigo, id); this.mostraEquipe(m.codigo); }
  semSumidos() { for (const { id } of this.sql.exec('SELECT id FROM membro WHERE saiu>0 AND saiu<?', Date.now() - EQUIPE.sumiu + 500).toArray()) this.saiEquipe(id); }
  roupa(m) { const k = Array.isArray(m.k) ? m.k.slice(0, 6).map(s => typeof s === 'string' && /^[\w-]{0,30}$/.test(s) ? s : '') : [], w = Array.isArray(m.w) ? m.w.slice(0, 4).map(n => Number.isInteger(n) && n > -3 && n < 200 ? n : -2) : []; return JSON.stringify({ k, w }); }
  entraEquipe(a, codigo, m) { this.saiEquipe(a.id, false); this.sql.exec('INSERT INTO membro(id,codigo,entrou,roupa,mi,fo) VALUES(?,?,?,?,?,?)', a.id, codigo, Date.now(), this.roupa(m), m.mi ? 1 : 0, m.fo === 0 ? 0 : 1); return this.mostraEquipe(codigo); }
  tamDe(n) { return [2, 3, 4].includes(n) ? n : 4; }
  async acorda(quando) { const ja = await this.ctx.storage.getAlarm(); if (!ja || ja > quando || ja < Date.now()) await this.ctx.storage.setAlarm(quando); }
  // voz na tela inicial: repassa para a equipe na hora e não guarda nada. Na partida quem repassa é a sala
  voz(ws, som) {
    const a = this.de(ws), seg = Math.floor(Date.now() / 1000), c = ws.contaV; if (!a.id || som.byteLength < 12 || som.byteLength > 1000) return; if (c?.[0] === seg) { if (++c[1] > 14) return; } else ws.contaV = [seg, 1];
    const m = this.membro(a.id); if (!m) return; const x = comDono(a.id, som); for (const q of this.sql.exec('SELECT id FROM membro WHERE codigo=? AND id<>? AND fo=1 AND saiu=0', m.codigo, a.id).toArray()) for (const w of this.ligados(q.id)) if (!this.de(w).onde) try { w.send(x); } catch { /* já caiu */ } }

  // ---------- conta ----------
  ficha(g) { return g && { id: g.id, nome: g.nome, codigo: g.codigo, google: !!g.google }; }
  entrou(ws, g) { this.marca(ws, { id: g.id, nome: g.nome }); this.sql.exec('UPDATE gente SET viu=? WHERE id=?', Date.now(), g.id); this.avisaAmigos(g.id); const m = this.membro(g.id); if (m?.saiu) this.sql.exec('UPDATE membro SET saiu=0 WHERE id=?', g.id); setTimeout(() => { this.manda(ws, this.amigos(g.id)); if (m) this.mostraEquipe(m.codigo); else this.manda(ws, this.equipe('')); }, 0); }
  numero() { for (;;) { const n = 10000000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000000; if (!this.linha('SELECT 1 x FROM gente WHERE id=?', n)) return n; } }
  nomeRuim(nome) { const c = semAcento(nome); return c.length < 3 || !/\p{L}/u.test(c) ? 'curto' : PROIBIDOS.test(c) ? 'proibido' : ''; }

  faz = {
    // entra: g = comprovante do Google (ou nada), k = chave guardada neste aparelho. Sem conta ainda, devolve eu: null e o jogo pergunta o apelido
    entra: async (ws, a, m) => {
      if (!/^[a-f0-9]{32}$/.test(m.k || '')) return { erro: 'chave' }; const aparelho = await resumo('aparelho:' + m.k), uid = m.g ? await deQuem(m.g, this.env) : ''; if (m.g && !uid) return { erro: 'google' };
      const antes = this.de(ws).id; let g = uid ? this.linha('SELECT * FROM gente WHERE google=?', uid) : this.linha('SELECT * FROM gente WHERE aparelho=?', aparelho);
      if (uid && !g) { const v = this.linha('SELECT * FROM gente WHERE aparelho=? AND google IS NULL', aparelho); if (v) { this.sql.exec('UPDATE gente SET google=?, aparelho=NULL WHERE id=?', uid, v.id); g = { ...v, google: uid }; } } // já jogava sem conta neste aparelho: o apelido e os amigos vão junto
      this.marca(ws, { uid, aparelho, id: 0, nome: '' }); if (antes && antes !== g?.id) this.avisaAmigos(antes); if (g) this.entrou(ws, g); return { eu: this.ficha(g), agora: Date.now() };
    },
    nome: async (ws, a, m) => {
      const nome = limpa(String(m.nome || '').replace(/[^\p{L}\p{N} _.-]/gu, ''), 12), ruim = this.nomeRuim(nome); if (!a.aparelho) return { erro: 'entre' }; if (ruim) return { erro: ruim }; const chave = semAcento(nome), dono = this.linha('SELECT id FROM gente WHERE chave=?', chave); if (dono && dono.id !== a.id) return { erro: 'usado' };
      if (a.id) { this.sql.exec('UPDATE gente SET nome=?, chave=? WHERE id=?', nome, chave, a.id); for (const w of this.ligados(a.id)) this.marca(w, { nome }); for (const { b } of this.sql.exec('SELECT b FROM amigo WHERE a=?', a.id).toArray()) this.mostra(b); { const m = this.membro(a.id); if (m) this.mostraEquipe(m.codigo); } return { eu: this.ficha(this.linha('SELECT * FROM gente WHERE id=?', a.id)) }; }
      const dia = Math.floor(Date.now() / 864e5), n = this.novasDe.get(a.ip); if (n?.dia === dia && n.q >= MAX.contasDia && a.ip) return { erro: 'muitas' }; this.novasDe.set(a.ip, { dia, q: n?.dia === dia ? n.q + 1 : 1 }); if (this.novasDe.size > 5000) this.novasDe.clear();
      const g = { id: this.numero(), nome, codigo: sorteia(3), google: a.uid || null }; this.sql.exec('INSERT INTO gente(id,google,aparelho,nome,chave,codigo,criou,viu) VALUES(?,?,?,?,?,?,?,?)', g.id, g.google, a.uid ? null : a.aparelho, nome, chave, g.codigo, Date.now(), Date.now()); this.entrou(ws, g); return { eu: this.ficha(g) };
    },
    livre: (ws, a, m) => { const nome = limpa(m.nome, 12), ruim = this.nomeRuim(nome); if (ruim) return { erro: ruim }; const d = this.linha('SELECT id FROM gente WHERE chave=?', semAcento(nome)); return d && d.id !== a.id ? { erro: 'usado' } : { ok: 1 }; },
    apaga: (ws, a) => { this.saiEquipe(a.id); const id = a.id, l = this.sql.exec('SELECT b FROM amigo WHERE a=?', id).toArray(); this.sql.exec('DELETE FROM fala WHERE de=? OR par LIKE ? OR par LIKE ?', id, id + ':%', '%:' + id); this.sql.exec('DELETE FROM amigo WHERE a=? OR b=?', id, id); this.sql.exec('DELETE FROM pedido WHERE de=? OR para=?', id, id); this.sql.exec('DELETE FROM gente WHERE id=?', id); for (const w of this.ligados(id)) this.marca(w, { id: 0, nome: '' }); for (const { b } of l) this.mostra(b); return { ok: 1 }; },
    onde: (ws, a, m) => { const onde = ['', 'sala', 'partida'].includes(m.v) ? m.v : ''; if ((a.onde || '') !== onde) { this.marca(ws, { onde }); this.avisaAmigos(a.id); const q = this.membro(a.id); if (q) this.mostraEquipe(q.codigo); } const nv = m.nv | 0; if (nv > 0 && nv < 1000) this.sql.exec('UPDATE gente SET nivel=? WHERE id=? AND nivel<>?', nv, a.id, nv); return { ok: 1 }; },

    // ---------- amigos ----------
    busca: (ws, a, m) => { const q = limpa(m.q, 20), c = semAcento(q); let l = []; if (/^\d{8}$/.test(q)) l = this.sql.exec('SELECT id,nome,nivel FROM gente WHERE id=?', +q).toArray(); if (!l.length && c.length >= 2) l = this.sql.exec('SELECT id,nome,nivel FROM gente WHERE chave>=? AND chave<? ORDER BY length(chave), chave LIMIT 12', c, c + '\uffff').toArray(); return { l: l.filter(g => g.id !== a.id).map(g => ({ ...g, onde: this.onde(g.id), amigo: this.ehAmigo(a.id, g.id), pedi: !!this.linha('SELECT 1 x FROM pedido WHERE de=? AND para=?', a.id, g.id) })) }; },
    pede: (ws, a, m) => { const id = m.id | 0; if (id === a.id || !this.linha('SELECT 1 x FROM gente WHERE id=?', id)) return { erro: 'quem' }; if (this.ehAmigo(a.id, id)) return { ja: 1 }; if (this.cheio(a.id) || this.cheio(id)) return { erro: 'cheio' }; if (this.linha('SELECT 1 x FROM pedido WHERE de=? AND para=?', id, a.id)) { this.liga(a.id, id); return { virou: 1 }; } // ele já tinha pedido: viram amigos na hora
      if (this.linha('SELECT count(*) q FROM pedido WHERE para=?', id).q >= MAX.pedidos) return { erro: 'cheio' }; this.sql.exec('INSERT OR IGNORE INTO pedido(de,para,quando) VALUES(?,?,?)', a.id, id, Date.now()); this.paraQuem(id, { t: 'pediu', id: a.id, nome: a.nome }); this.mostra(id); return { ok: 1 }; },
    aceita: (ws, a, m) => { const id = m.id | 0; if (!this.linha('SELECT 1 x FROM pedido WHERE de=? AND para=?', id, a.id)) return { erro: 'quem' }; if (this.cheio(a.id) || this.cheio(id)) return { erro: 'cheio' }; this.liga(a.id, id); this.paraQuem(id, { t: 'aceitou', id: a.id, nome: a.nome }); return { ok: 1 }; },
    recusa: (ws, a, m) => { this.sql.exec('DELETE FROM pedido WHERE de=? AND para=?', m.id | 0, a.id); this.mostra(a.id); return { ok: 1 }; },
    larga: (ws, a, m) => { const id = m.id | 0; this.sql.exec('DELETE FROM amigo WHERE (a=? AND b=?) OR (a=? AND b=?)', a.id, id, id, a.id); this.sql.exec('DELETE FROM fala WHERE par=?', this.par(a.id, id)); this.mostra(a.id); this.mostra(id); return { ok: 1 }; },
    link: (ws, a, m) => { const [, id, cod] = /^(\d{8})-([a-f0-9]{6})$/.exec(m.c || '') || [], g = id && this.linha('SELECT id,nome,codigo FROM gente WHERE id=?', +id); if (!g || g.codigo !== cod) return { erro: 'link' }; if (g.id === a.id) return { erro: 'eu' }; if (this.ehAmigo(a.id, g.id)) return { ja: 1, nome: g.nome }; if (this.cheio(a.id) || this.cheio(g.id)) return { erro: 'cheio' }; this.liga(a.id, g.id); this.paraQuem(g.id, { t: 'aceitou', id: a.id, nome: a.nome }); return { ok: 1, nome: g.nome }; },

    // ---------- conversas: para = 0 é a geral ----------
    fala: (ws, a, m) => { const txt = limpa(m.txt, MAX.texto), id = m.para | 0, agora = Date.now(); if (!txt) return { erro: 'vazio' }; if (agora - (this.ritmo.get(a.id) || 0) < 700) return { erro: 'calma' }; if (id && !this.ehAmigo(a.id, id)) return { erro: 'amigo' }; if (this.ritmo.size > 5000) this.ritmo.clear(); this.ritmo.set(a.id, agora);
      const par = id ? this.par(a.id, id) : '0', { n } = this.linha('INSERT INTO fala(par,de,txt,quando) VALUES(?,?,?,?) RETURNING n', par, a.id, txt, agora), x = { t: 'fala', n, de: a.id, nome: a.nome, para: id, txt, quando: agora }; if (n % 20 === 0) this.sql.exec('DELETE FROM fala WHERE par=? AND n NOT IN (SELECT n FROM fala WHERE par=? ORDER BY n DESC LIMIT ?)', par, par, id ? MAX.papo : MAX.geral);
      if (id) { this.sql.exec('UPDATE amigo SET lido=? WHERE a=? AND b=?', n, a.id, id); this.paraQuem(id, x); for (const w of this.ligados(a.id)) if (w !== ws) this.manda(w, x); } else this.todos(x); return { ok: 1, n }; },
    papo: (ws, a, m) => { const id = m.com | 0; if (id && !this.ehAmigo(a.id, id)) return { erro: 'amigo' }; const l = this.sql.exec('SELECT f.n, f.de, f.txt, f.quando, g.nome FROM fala f JOIN gente g ON g.id=f.de WHERE f.par=? ORDER BY f.n DESC LIMIT ?', id ? this.par(a.id, id) : '0', id ? MAX.papo : MAX.geral).toArray().reverse(); if (id && l.length) this.sql.exec('UPDATE amigo SET lido=? WHERE a=? AND b=?', l.at(-1).n, a.id, id); return { l }; },
    leu: (ws, a, m) => { this.sql.exec('UPDATE amigo SET lido=max(lido,?) WHERE a=? AND b=?', m.n | 0, a.id, m.com | 0); return { ok: 1 }; },

    // ---------- salas ----------
    cria: async (ws, a, m) => {
      const nome = limpa(m.nome, 20), modo = Object.hasOwn(MODOS, m.modo) ? m.modo : '', senha = limpa(m.senha, 12); if (!modo) return { erro: 'modo' }; if (nome.length < 2) return { erro: 'nome' }; const armas = typeof m.armas === 'string' && /^[01]{1,64}$/.test(m.armas) && m.armas.includes('1') ? m.armas : ''; if (!armas) return { erro: 'armas' };
      if (this.linha('SELECT count(*) q FROM sala WHERE dono=? AND criou>?', a.id, Date.now() - 60000).q >= 4) return { erro: 'calma' };
      let id; do id = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000); while (this.linha('SELECT 1 x FROM sala WHERE id=?', id)); const regra = { armas, gelo: m.gelo ? 1 : 0, rounds: ROUNDS.includes(m.rounds) ? m.rounds : 7 };
      this.sql.exec('INSERT INTO sala(id,nome,busca,modo,regra,senha,dono,criou) VALUES(?,?,?,?,?,?,?,?)', id, nome, semAcento(nome), modo, JSON.stringify(regra), senha ? await resumo(id + senha) : '', a.id, Date.now()); await this.objetoSala(id).abre({ id, modo, max: MODOS[modo] }); return this.bilhete(a, id);
    },
    salas: (ws, a, m) => { const modo = Object.hasOwn(MODOS, m.modo) ? m.modo : '', q = limpa(m.q, 20); this.marca(ws, { vendo: modo, q }); return { l: this.lista(modo, q) }; },
    fecha: ws => { this.marca(ws, { vendo: '', q: '' }); return { ok: 1 }; },
    chega: async (ws, a, m) => {
      const s = this.linha('SELECT * FROM sala WHERE id=?', String(m.id)); if (!s) return { erro: 'acabou' }; if (s.jogando) return { erro: 'jogando' }; if (s.gente >= MODOS[s.modo]) return { erro: 'cheia' };
      if (s.senha && m.convite !== s.senha.slice(0, 16) && s.dono !== a.id) { const e = this.erros.get(a.id) || { t: 0, q: 0 }; if (Date.now() - e.t > 60000) { e.t = Date.now(); e.q = 0; } if (e.q >= 8) return { erro: 'calma' }; if (!m.senha) return { erro: 'senha', falta: 1 }; if (await resumo(s.id + limpa(m.senha, 12)) !== s.senha) { e.q++; this.erros.set(a.id, e); return { erro: 'senha' }; } }
      return this.bilhete(a, s.id);
    },
    convida: (ws, a, m) => { const id = m.id | 0, s = this.linha('SELECT * FROM sala WHERE id=?', String(m.sala)); const eq = this.membro(a.id)?.codigo; if (!s || !this.ehAmigo(a.id, id) && !(eq && this.membro(id)?.codigo === eq)) return { erro: 'quem' }; if (!this.ligados(id).length) return { erro: 'fora' }; this.paraQuem(id, { t: 'convite', de: a.id, nome: a.nome, sala: s.id, modo: s.modo, titulo: s.nome, convite: s.senha.slice(0, 16) }); return { ok: 1 }; }, // o convite já leva a senha

    // ---------- equipes ----------
    eqCria: (ws, a, m) => { this.semSumidos(); const ja = this.membro(a.id); if (ja) return this.equipe(ja.codigo); let c; do c = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000); while (this.linha('SELECT 1 x FROM equipe WHERE codigo=?', c)); this.sql.exec('INSERT INTO equipe(codigo,lider,tam,criou) VALUES(?,?,?,?)', c, a.id, this.tamDe(m.tam), Date.now()); return this.entraEquipe(a, c, m); },
    eqEntra: (ws, a, m) => { this.semSumidos(); const e = this.erros.get('e' + a.id) || { t: 0, q: 0 }; if (Date.now() - e.t > 60000) { e.t = Date.now(); e.q = 0; } if (e.q >= EQUIPE.erros) return { erro: 'calma' }; const c = String(m.c || ''), q = /^\d{6}$/.test(c) && this.linha('SELECT * FROM equipe WHERE codigo=?', c); if (!q) { e.q++; this.erros.set('e' + a.id, e); return { erro: 'codigo' }; }
      if (this.membro(a.id)?.codigo === c) return this.equipe(c); if (this.membros(c).length >= q.tam) return { erro: 'cheia' }; return this.entraEquipe(a, c, m); },
    eqSai: (ws, a) => { this.tiraFila(a.id); this.saiEquipe(a.id, false); for (const w of this.ligados(a.id)) if (w !== ws) this.manda(w, { t: 'equipe', c: '' }); return { t: 'equipe', c: '' }; },
    eqTam: (ws, a, m) => { const q = this.membro(a.id), e = q && this.linha('SELECT * FROM equipe WHERE codigo=?', q.codigo); if (!e) return { erro: 'sem' }; if (e.lider !== a.id) return { erro: 'lider' }; const tam = this.tamDe(m.tam); if (this.membros(e.codigo).length > tam) return { erro: 'gente' }; this.sql.exec('UPDATE equipe SET tam=? WHERE codigo=?', tam, e.codigo); return this.mostraEquipe(e.codigo); },
    eqTira: (ws, a, m) => { const q = this.membro(a.id), o = this.membro(m.id | 0), e = q && this.linha('SELECT * FROM equipe WHERE codigo=?', q.codigo); if (!e || e.lider !== a.id || o?.codigo !== q.codigo || o.id === a.id) return { erro: 'lider' }; this.tiraFila(o.id); this.saiEquipe(o.id, false); this.paraQuem(o.id, { t: 'equipe', c: '', tirou: 1 }); return { ok: 1 }; },
    eqPronto: (ws, a, m) => { const q = this.membro(a.id); if (!q) return { erro: 'sem' }; this.sql.exec('UPDATE membro SET pronto=? WHERE id=?', m.v ? 1 : 0, a.id); if (!m.v) this.tiraFila(a.id); return this.mostraEquipe(q.codigo); },
    eqRoupa: (ws, a, m) => { const q = this.membro(a.id); if (!q) return { erro: 'sem' }; this.sql.exec('UPDATE membro SET roupa=? WHERE id=?', this.roupa(m), a.id); this.mostraEquipe(q.codigo); return { ok: 1 }; },
    eqVoz: (ws, a, m) => { const q = this.membro(a.id); if (!q) return { erro: 'sem' }; const x = { t: 'eqvoz', id: a.id, mi: m.mi ? 1 : 0, fo: m.fo === 0 ? 0 : 1 }; this.sql.exec('UPDATE membro SET mi=?, fo=? WHERE id=?', x.mi, x.fo, a.id); for (const o of this.membros(q.codigo)) if (o.id !== a.id) this.paraQuem(o.id, x); return { ok: 1 }; },
    eqChama: (ws, a, m) => { const id = m.id | 0, q = this.membro(a.id), e = q && this.linha('SELECT * FROM equipe WHERE codigo=?', q.codigo); if (!e || !this.ehAmigo(a.id, id)) return { erro: 'quem' }; if (this.membro(id)?.codigo === e.codigo) return { erro: 'ja' }; if (this.membros(e.codigo).length >= e.tam) return { erro: 'cheia' }; if (!this.ligados(id).length) return { erro: 'fora' }; if (this.onde(id) === 'partida') return { erro: 'ocupado' }; this.paraQuem(id, { t: 'eqconvite', de: a.id, nome: a.nome, c: e.codigo, tam: e.tam }); return { ok: 1 }; },

    // ---------- fila do Battle Royale ----------
    // tam: 1 (solo) a 4. Em equipe só o líder chama, com todo mundo pronto, e todos entram juntos na fila
    fila: (ws, a, m) => {
      this.semSumidos(); const eu = this.membro(a.id), l = eu ? this.membros(eu.codigo) : [], agora = Date.now(); let tam = [1, 2, 3, 4].includes(m.tam) ? m.tam : 1, vao = [ws], gr = '';
      if (l.length > 1) { const e = this.linha('SELECT * FROM equipe WHERE codigo=?', eu.codigo); if (e.lider !== a.id) return { erro: 'lider' }; const falta = l.find(q => q.id !== a.id && (!q.pronto || q.saiu || this.onde(q.id) !== 'inicio')); if (falta) return { erro: 'pronto', nome: falta.nome, onde: falta.saiu ? '' : this.onde(falta.id) }; tam = e.tam; gr = eu.codigo; vao = l.map(q => q.id === a.id ? ws : this.ligados(q.id).at(-1)).filter(Boolean); }
      for (const w of vao) { this.marca(w, { fila: agora, tam, gr }); if (w !== ws) this.manda(w, { t: 'nafila', tam }); } this.anda(); return { ok: 1, agora }; },
    sai: (ws, a) => { this.tiraFila(a.id); return { ok: 1 }; }
  };

  tiraFila(id) { const eu = this.ligados(id).map(w => this.de(w)).find(a => a.fila); if (!eu) return; for (const [w, a] of this.naFila()) if (a.id === id || eu.gr && a.gr === eu.gr) { this.marca(w, { fila: 0, gr: '' }); if (a.id !== id) this.manda(w, { t: 'semfila', nome: eu.nome }); } this.contaFila(); } // um da equipe desistiu: sai todo mundo
  objetoSala(id) { return this.env.SALAS.get(this.env.SALAS.idFromName('nova-' + id)); }
  async bilhete(a, id) { const s = this.linha('SELECT * FROM sala WHERE id=?', id), b = sorteia(); await this.objetoSala(id).libera([[await idDe(b), { id: a.id, nome: a.nome }]]); return { sala: { id: s.id, nome: s.nome, modo: s.modo, dono: s.dono, trava: !!s.senha, ...JSON.parse(s.regra) }, b }; }
  lista(modo, q = '') { // só as que ainda não começaram; a busca é por número ou por nome
    const c = semAcento(q), l = /^\d{6}$/.test(q) ? this.sql.exec('SELECT * FROM sala WHERE id=?', q).toArray() : this.sql.exec(`SELECT * FROM sala WHERE modo=? AND instr(busca,?)>0 AND gente>0 AND jogando=0 ORDER BY criou DESC LIMIT ?`, modo, c, MAX.salas).toArray();
    return l.filter(s => s.gente > 0 && !s.jogando).map(s => ({ id: s.id, nome: s.nome, modo: s.modo, gente: s.gente, max: MODOS[s.modo], trava: !!s.senha, dono: this.linha('SELECT nome FROM gente WHERE id=?', s.dono)?.nome || '', ...JSON.parse(s.regra) }));
  }
  mudaramSalas(modo) { if (this.avisaSalas) { this.quais.add(modo); return; } this.quais = new Set([modo]); this.avisaSalas = setTimeout(() => { this.avisaSalas = 0; for (const w of this.ctx.getWebSockets()) { const a = this.de(w); if (a.vendo && (this.quais.has(a.vendo) || a.q)) this.manda(w, { t: 'salas', modo: a.vendo, q: a.q, l: this.lista(a.vendo, a.q) }); } }, 400); }
  // as salas avisam
  async mudou(id, { gente, jogando }) { const s = this.linha('SELECT modo FROM sala WHERE id=?', id); if (!s) return; this.sql.exec('UPDATE sala SET gente=?, jogando=? WHERE id=?', gente, jogando ? 1 : 0, id); this.mudaramSalas(s.modo); }
  async fechou(id) { const s = this.linha('SELECT modo FROM sala WHERE id=?', id); if (!s) return; this.sql.exec('DELETE FROM sala WHERE id=?', id); this.mudaramSalas(s.modo); }

  // Battle Royale: juntou dois (ou um esperou demais), abre o lobby para todos da fila. Lobby aberto: quem chega entra direto
  naFila() { return this.ctx.getWebSockets().map(w => [w, this.de(w)]).filter(([, a]) => a.id && a.fila).sort((x, y) => x[1].fila - y[1].fila); }
  contaFila() { const l = this.naFila(); for (const [w, a] of l) this.manda(w, { t: 'fila', n: l.filter(([, b]) => (b.tam || 1) === (a.tam || 1)).length }); }
  anda() { return this.vez = this.vez.then(() => this.fila1()).catch(e => { console.error('fila', e); }); }
  // cada tamanho de equipe tem a sua fila e o seu lobby
  async fila1() { for (const tam of [1, 2, 3, 4]) await this.filaDe(tam); }
  // vaga: o número de cada um na partida. De "tam" em "tam" formam uma equipe; o que sobra é dos bots. Amigos que entram juntos ficam só com amigos (e bots); quem veio sozinho divide equipe com quem também veio sozinho
  lugar(b, n) { const cabe = CABE[b.tam], vai = i => { const e = b.eq[i] ||= [0, n > 1 ? 1 : 0], v = i * b.tam + e[0]; e[0] += n; return v; }; if (n === 1) for (let i = 0; i < b.eq.length; i++) if (b.eq[i] && !b.eq[i][1] && b.eq[i][0] < b.tam) return vai(i); return (b.eq.length + 1) * b.tam <= cabe ? vai(b.eq.length) : -1; }
  async filaDe(tam) {
    const l = this.naFila().filter(([, a]) => (a.tam || 1) === tam), agora = Date.now(), chave = tam > 1 ? 'br' + tam : 'br', max = CABE[tam]; if (!l.length) return; const grupos = new Map(); for (const q of l) { const g = q[1].gr || 's' + q[1].id; if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(q); }
    let b = await this.ctx.storage.get(chave); if (!b || agora > b.comeca - BR.fecha || b.n >= max) b = null;
    if (!b) { const falta = l[0][1].fila + BR.sozinho - agora; if (grupos.size < 2 && falta > 0) { this.contaFila(); return this.acorda(agora + falta); } b = { sala: 'br' + sorteia(6), pa: agora % 1e9 * 1000 + Math.floor(Math.random() * 1000), comeca: agora + BR.lobby, n: 0, tam, eq: [] }; await this.objetoSala(b.sala).abre({ id: b.sala, modo: 'br', max, tam }); }
    b.eq ||= []; b.tam ||= tam; const vao = []; let sobra = false; for (const g of grupos.values()) { let v = this.lugar(b, g.length); if (v < 0) { sobra = true; continue; } for (const [w, a] of g) { const k = sorteia(); vao.push([w, a, k, await idDe(k), v++]); } } if (!vao.length) return this.acorda(b.comeca - BR.fecha + 100);
    await this.objetoSala(b.sala).libera(vao.map(([, a, , id, vg]) => [id, { id: a.id, nome: a.nome, ...(tam > 1 ? { vg } : {}) }])); b.n += vao.length; await this.ctx.storage.put(chave, b);
    for (const [w, a, k, , vg] of vao) { if (!this.de(w).fila) continue; /* desistiu bem agora */ this.marca(w, { fila: 0, gr: '' }); if (a.gr) this.sql.exec('UPDATE membro SET pronto=0 WHERE id=?', a.id); this.manda(w, { t: 'br', sala: b.sala, b: k, pa: b.pa, comeca: b.comeca, agora: Date.now(), tam, vg, max }); } if (sobra) await this.acorda(b.comeca - BR.fecha + 100);
  }
  async alarm() { this.semSumidos(); await this.anda(); const { q } = this.linha('SELECT min(saiu) q FROM membro WHERE saiu>0'); if (q) await this.acorda(q + EQUIPE.sumiu); }

  // ---------- recados ----------
  async webSocketMessage(ws, s) {
    if (s instanceof ArrayBuffer) return this.voz(ws, s); if (typeof s !== 'string' || s.length > 4000) return ws.close(4009, ''); let m; try { m = JSON.parse(s); } catch { return; } if (!objeto(m) || typeof m.t !== 'string' || !Object.hasOwn(this.faz, m.t)) return; const seg = Math.floor(Date.now() / 1000), c = ws.conta; if (c?.[0] === seg) { if (++c[1] > POR_SEGUNDO) return; } else ws.conta = [seg, 1];
    const a = this.de(ws); let r; if (!a.id && !['entra', 'nome', 'livre'].includes(m.t)) r = { erro: 'entre' }; else try { r = await this.faz[m.t](ws, a, m); } catch (e) { console.error(m.t, e); r = { erro: 'servidor' }; } this.manda(ws, { r: m.r | 0, ...r });
  }
  webSocketClose(ws) { const a = this.de(ws); if (!a.id || a.fora) return; this.marca(ws, { fora: 1, fila: 0 }); this.avisaAmigos(a.id); if (a.fila) this.contaFila(); const m = this.membro(a.id); if (m && !this.ligados(a.id).length) { this.sql.exec('UPDATE membro SET saiu=?, pronto=0 WHERE id=?', Date.now(), a.id); this.mostraEquipe(m.codigo); this.ctx.waitUntil(this.acorda(Date.now() + EQUIPE.sumiu)); } }
  webSocketError(ws) { this.webSocketClose(ws); }
}
