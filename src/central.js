// A central: contas (apelido único e número), amigos, conversas, lista de salas e a fila do Battle Royale. É um objeto só, com banco próprio (SQLite), e todo mundo com o jogo aberto fica ligado nela.
// Cada recado do jogo vem como { t: o que é, r: número do pedido, ... }; a resposta volta com o mesmo r. Se deu errado vem { erro: 'motivo' }.
import { DurableObject } from 'cloudflare:workers';
import { idDe, limpa, objeto, resumo, semAcento, sorteia } from './comum.js';
import { deQuem } from './google.js';

// ---- o que mexer ----
const MODOS = { x1: 2, '2x2': 4, '3x3': 6, '4x4': 8 }, ROUNDS = [7, 12, 15];
const BR = { max: 50, sozinho: 8000, lobby: 20000, fecha: 2500 }; // quanto um só espera na tela inicial até abrir o lobby; quanto dura o lobby; com quanto falta ninguém mais entra
const MAX = { amigos: 200, pedidos: 50, papo: 60, geral: 60, texto: 100, contasDia: 400 /* por internet: no 4G muita gente divide o mesmo endereço */, salas: 60 }, POR_SEGUNDO = 12, PROIBIDOS = /^(admin|administrador|moderador|suporte|dropzero|jogador|bot|google)/;

export class Central extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.vez = Promise.resolve(); this.novasDe = new Map(); this.erros = new Map(); this.ritmo = new Map(); this.avisaSalas = 0;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS gente(id INTEGER PRIMARY KEY, google TEXT UNIQUE, aparelho TEXT UNIQUE, nome TEXT NOT NULL, chave TEXT NOT NULL UNIQUE, codigo TEXT NOT NULL, nivel INTEGER NOT NULL DEFAULT 1, criou INTEGER, viu INTEGER);
      CREATE TABLE IF NOT EXISTS amigo(a INTEGER, b INTEGER, lido INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(a, b)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS pedido(de INTEGER, para INTEGER, quando INTEGER, PRIMARY KEY(para, de)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS fala(n INTEGER PRIMARY KEY AUTOINCREMENT, par TEXT NOT NULL, de INTEGER NOT NULL, txt TEXT NOT NULL, quando INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS fala_par ON fala(par, n);
      CREATE TABLE IF NOT EXISTS sala(id TEXT PRIMARY KEY, nome TEXT NOT NULL, busca TEXT NOT NULL, modo TEXT NOT NULL, regra TEXT NOT NULL, senha TEXT NOT NULL, dono INTEGER NOT NULL, gente INTEGER NOT NULL DEFAULT 0, jogando INTEGER NOT NULL DEFAULT 0, criou INTEGER NOT NULL);`);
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

  // ---------- conta ----------
  ficha(g) { return g && { id: g.id, nome: g.nome, codigo: g.codigo, google: !!g.google }; }
  entrou(ws, g) { this.marca(ws, { id: g.id, nome: g.nome }); this.sql.exec('UPDATE gente SET viu=? WHERE id=?', Date.now(), g.id); this.avisaAmigos(g.id); setTimeout(() => this.manda(ws, this.amigos(g.id)), 0); }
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
      if (a.id) { this.sql.exec('UPDATE gente SET nome=?, chave=? WHERE id=?', nome, chave, a.id); for (const w of this.ligados(a.id)) this.marca(w, { nome }); for (const { b } of this.sql.exec('SELECT b FROM amigo WHERE a=?', a.id).toArray()) this.mostra(b); return { eu: this.ficha(this.linha('SELECT * FROM gente WHERE id=?', a.id)) }; }
      const dia = Math.floor(Date.now() / 864e5), n = this.novasDe.get(a.ip); if (n?.dia === dia && n.q >= MAX.contasDia && a.ip) return { erro: 'muitas' }; this.novasDe.set(a.ip, { dia, q: n?.dia === dia ? n.q + 1 : 1 }); if (this.novasDe.size > 5000) this.novasDe.clear();
      const g = { id: this.numero(), nome, codigo: sorteia(3), google: a.uid || null }; this.sql.exec('INSERT INTO gente(id,google,aparelho,nome,chave,codigo,criou,viu) VALUES(?,?,?,?,?,?,?,?)', g.id, g.google, a.uid ? null : a.aparelho, nome, chave, g.codigo, Date.now(), Date.now()); this.entrou(ws, g); return { eu: this.ficha(g) };
    },
    livre: (ws, a, m) => { const nome = limpa(m.nome, 12), ruim = this.nomeRuim(nome); if (ruim) return { erro: ruim }; const d = this.linha('SELECT id FROM gente WHERE chave=?', semAcento(nome)); return d && d.id !== a.id ? { erro: 'usado' } : { ok: 1 }; },
    apaga: (ws, a) => { const id = a.id, l = this.sql.exec('SELECT b FROM amigo WHERE a=?', id).toArray(); this.sql.exec('DELETE FROM fala WHERE de=? OR par LIKE ? OR par LIKE ?', id, id + ':%', '%:' + id); this.sql.exec('DELETE FROM amigo WHERE a=? OR b=?', id, id); this.sql.exec('DELETE FROM pedido WHERE de=? OR para=?', id, id); this.sql.exec('DELETE FROM gente WHERE id=?', id); for (const w of this.ligados(id)) this.marca(w, { id: 0, nome: '' }); for (const { b } of l) this.mostra(b); return { ok: 1 }; },
    onde: (ws, a, m) => { const onde = ['', 'sala', 'partida'].includes(m.v) ? m.v : ''; if ((a.onde || '') !== onde) { this.marca(ws, { onde }); this.avisaAmigos(a.id); } const nv = m.nv | 0; if (nv > 0 && nv < 1000) this.sql.exec('UPDATE gente SET nivel=? WHERE id=? AND nivel<>?', nv, a.id, nv); return { ok: 1 }; },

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
    convida: (ws, a, m) => { const id = m.id | 0, s = this.linha('SELECT * FROM sala WHERE id=?', String(m.sala)); if (!s || !this.ehAmigo(a.id, id)) return { erro: 'quem' }; if (!this.ligados(id).length) return { erro: 'fora' }; this.paraQuem(id, { t: 'convite', de: a.id, nome: a.nome, sala: s.id, modo: s.modo, titulo: s.nome, convite: s.senha.slice(0, 16) }); return { ok: 1 }; }, // o convite já leva a senha

    // ---------- fila do Battle Royale ----------
    fila: (ws, a) => { this.marca(ws, { fila: Date.now() }); this.anda(); return { ok: 1, agora: Date.now() }; },
    sai: (ws, a) => { this.marca(ws, { fila: 0 }); this.contaFila(); return { ok: 1 }; }
  };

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
  contaFila() { const l = this.naFila(); for (const [w] of l) this.manda(w, { t: 'fila', n: l.length }); }
  anda() { return this.vez = this.vez.then(() => this.fila1()).catch(e => { console.error('fila', e); }); }
  async fila1() {
    const l = this.naFila(), agora = Date.now(); if (!l.length) return; let b = await this.ctx.storage.get('br'); if (!b || agora > b.comeca - BR.fecha || b.n >= BR.max) b = null;
    if (!b) { const falta = l[0][1].fila + BR.sozinho - agora; if (l.length < 2 && falta > 0) { this.contaFila(); return this.ctx.storage.setAlarm(agora + falta); } b = { sala: 'br' + sorteia(6), pa: agora % 1e9 * 1000 + Math.floor(Math.random() * 1000), comeca: agora + BR.lobby, n: 0 }; await this.objetoSala(b.sala).abre({ id: b.sala, modo: 'br', max: BR.max }); }
    const vao = []; for (const [w, a] of l.slice(0, BR.max - b.n)) { const k = sorteia(); vao.push([w, a, k, await idDe(k)]); } await this.objetoSala(b.sala).libera(vao.map(([, a, , id]) => [id, { id: a.id, nome: a.nome }])); b.n += vao.length; await this.ctx.storage.put('br', b);
    for (const [w, , k] of vao) { if (!this.de(w).fila) continue; /* desistiu bem agora */ this.marca(w, { fila: 0 }); this.manda(w, { t: 'br', sala: b.sala, b: k, pa: b.pa, comeca: b.comeca, agora: Date.now() }); } if (l.length > vao.length) await this.ctx.storage.setAlarm(agora + 1000);
  }
  async alarm() { await this.anda(); }

  // ---------- recados ----------
  async webSocketMessage(ws, s) {
    if (typeof s !== 'string' || s.length > 4000) return ws.close(4009, ''); let m; try { m = JSON.parse(s); } catch { return; } if (!objeto(m) || typeof m.t !== 'string' || !Object.hasOwn(this.faz, m.t)) return; const seg = Math.floor(Date.now() / 1000), c = ws.conta; if (c?.[0] === seg) { if (++c[1] > POR_SEGUNDO) return; } else ws.conta = [seg, 1];
    const a = this.de(ws); let r; if (!a.id && !['entra', 'nome', 'livre'].includes(m.t)) r = { erro: 'entre' }; else try { r = await this.faz[m.t](ws, a, m); } catch (e) { console.error(m.t, e); r = { erro: 'servidor' }; } this.manda(ws, { r: m.r | 0, ...r });
  }
  webSocketClose(ws) { const a = this.de(ws); if (!a.id || a.fora) return; this.marca(ws, { fora: 1, fila: 0 }); this.avisaAmigos(a.id); if (a.fila) this.contaFila(); }
  webSocketError(ws) { this.webSocketClose(ws); }
}
