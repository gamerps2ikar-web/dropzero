// Uma sala: repassa o que cada jogador manda (posição, tiros, roupa) para os outros da mesma sala. Cada código de sala é um objeto separado.
// Sala criada pela central (X1 ao 4x4 e Battle Royale) só abre para quem tem bilhete, e o nome de cada um é o da conta. A de código de 5 letras é a das versões antigas do jogo.
import { DurableObject } from 'cloudflare:workers';
import { comDono, objeto } from './comum.js';

const ANTIGA = { max: 8, msg: 4000, estado: 6000 }, GRANDE = { max: 50, msg: 24000, estado: 40000 }, POR_SEGUNDO = 60, SUMIU = 45000, VAZIA = 90000;
const TIQUE = 100, LONGE = 4, PERTO = 75; // Battle Royale: junta tudo e manda 10 vezes por segundo; quem está a mais de 75 m chega uma vez a cada 4

export class Sala extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.gente = new Map(); this.cfg = null; this.quem = {}; this.relogio = 0; this.volta = this.quieto = 0; this.dito = '';
    ctx.blockConcurrencyWhile(async () => { const g = await ctx.storage.get(['cfg', 'quem']); this.cfg = g.get('cfg') || null; this.quem = g.get('quem') || {}; });
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a) this.gente.set(ws, { ...a, n: 0, t: 0 }); } // acordou: lembra quem está ligado
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('oi', 'oi'));
  }
  get lim() { return this.cfg?.modo === 'br' ? GRANDE : ANTIGA; }

  // ---------- a central chama ----------
  async abre(cfg) { this.cfg = cfg; await this.ctx.storage.put('cfg', cfg); await this.ctx.storage.setAlarm(Date.now() + VAZIA); }
  async libera(lista) { for (const [id, q] of lista) this.quem[id] = q; await this.ctx.storage.put('quem', this.quem); }
  async alarm() { if (this.gente.size) return this.ctx.storage.setAlarm(Date.now() + VAZIA); if (this.cfg) await this.central().fechou(this.cfg.id); this.cfg = null; this.quem = {}; await this.ctx.storage.deleteAll(); }
  central() { return this.env.CENTRAL.get(this.env.CENTRAL.idFromName('central')); }
  conta() { if (!this.cfg || this.cfg.modo === 'br') return; const l = [...this.gente.values()], x = { gente: l.length, jogando: l.some(g => g.p.pa) }, s = JSON.stringify(x); if (s === this.dito) return; this.dito = s; this.ctx.waitUntil(this.central().mudou(this.cfg.id, x).catch(() => { this.dito = ''; })); }

  async fetch(pedido) {
    const id = pedido.headers.get('x-id'), nova = pedido.headers.get('x-nova') === '1', [cliente, ws] = Object.values(new WebSocketPair()), agora = Date.now(), nega = (c, t) => { ws.accept(); ws.close(c, t); return new Response(null, { status: 101, webSocket: cliente }); };
    if (nova && (!this.cfg || !this.quem[id])) return nega(4004, 'sem bilhete');
    for (const [w, g] of [...this.gente]) { const v = Math.max(g.entrou, this.ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() || 0, g.visto || 0); if (g.id === id || agora - v > SUMIU) this.tira(w, 4001); } // a mesma pessoa voltando, ou alguém que caiu sem avisar
    if (this.gente.size >= (this.cfg?.max || this.lim.max)) return nega(4003, 'cheia');
    this.ctx.acceptWebSocket(ws); const q = this.quem[id], g = { id, entrou: agora, p: q ? { n: q.nome, i: q.id, ...(q.vg >= 0 ? { vg: q.vg } : {}) } : {} }; ws.serializeAttachment(g);
    ws.send(JSON.stringify({ eu: id, agora, g: [...this.gente.values()].map(o => [o.id, o.p]) }));
    this.gente.set(ws, { ...g, n: 0, t: 0 }); this.todos(ws, { p: id, d: g.p }); this.conta();
    return new Response(null, { status: 101, webSocket: cliente });
  }

  todos(menos, x) { const s = JSON.stringify(x); for (const w of this.gente.keys()) if (w !== menos) try { w.send(s); } catch { /* já caiu */ } }
  tira(ws, codigo) { const g = this.gente.get(ws); if (!g) return; this.gente.delete(ws); try { ws.close(codigo, ''); } catch { /* já fechou */ } this.todos(null, { s: g.id }); this.conta(); if (this.cfg && !this.gente.size) { clearInterval(this.relogio); this.relogio = 0; this.ctx.waitUntil(this.ctx.storage.setAlarm(Date.now() + VAZIA)); } }

  // voz: vai na hora só para quem é do mesmo time (no X1, para o adversário) e está com o fone ligado; nada é guardado
  juntos(a, b) { const c = this.cfg, t = c.tam || 1; return c.modo === 'br' ? t > 1 && a.vg >= 0 && b.vg >= 0 && Math.floor(a.vg / t) === Math.floor(b.vg / t) : c.modo === 'x1' || (a.e === 1) === (b.e === 1); }
  voz(ws, som) { const g = this.gente.get(ws), seg = Math.floor(Date.now() / 1000); if (!g || !this.cfg || !g.p.i || som.byteLength < 12 || som.byteLength > 1000) return; if (g.tv !== seg) { g.tv = seg; g.nv = 0; } if (++g.nv > 14) return; g.visto = Date.now(); const x = comDono(g.p.i, som); for (const [w, o] of this.gente) if (o !== g && o.p.fo !== 0 && this.juntos(g.p, o.p)) try { w.send(x); } catch { /* já caiu */ } }

  webSocketMessage(ws, m) {
    if (m instanceof ArrayBuffer) return this.voz(ws, m);
    const g = this.gente.get(ws), L = this.lim; if (!g || typeof m !== 'string') return; if (m.length > L.msg) return this.tira(ws, 4009);
    const seg = Math.floor(Date.now() / 1000); if (g.t !== seg) { g.t = seg; g.n = 0; } if (++g.n > POR_SEGUNDO) return; g.visto = Date.now();
    let d; try { d = JSON.parse(m); } catch { return; } if (!objeto(d)) return; if (this.cfg) { delete d.n; delete d.i; delete d.vg; } /* nome, número e vaga são os que a central deu */
    const br = this.cfg?.modo === 'br', p = { ...g.p }; let guarda = false;
    for (const [k, v] of Object.entries(d)) { if (!/^[a-z]{1,2}\d{0,2}$/.test(k)) return; if (v === null) delete p[k]; else p[k] = v; if (k !== 'j' && k !== 'v' && !/\d/.test(k) && JSON.stringify(v) !== JSON.stringify(g.p[k])) guarda = true; }
    if (JSON.stringify(p).length > L.estado) return; const antes = g.p.pa; g.p = p; if (guarda) { const fica = Object.fromEntries(Object.entries(p).filter(([k]) => k !== 'j' && !/\d/.test(k))); try { ws.serializeAttachment({ id: g.id, entrou: g.entrou, p: fica }); } catch { /* grande demais: se o servidor dormir, a pessoa manda de novo */ } } // os bots do Battle Royale não vão junto
    if (p.pa !== antes) this.conta(); if (!br) return this.todos(ws, { p: g.id, d });
    g.novo ||= new Map(); g.velho ||= new Map(); for (const [k, v] of Object.entries(d)) { const s = `"${k}":${JSON.stringify(v)}`, onde = (k === 'j' || k[0] === 'y') && Array.isArray(v) ? [+v[1] || 0, +v[3] || 0] : null; g.novo.set(k, [s, onde]); g.velho.set(k, [s, onde]); } this.relogio ||= setInterval(() => this.tique(), TIQUE);
  }
  // Battle Royale: um pacote só por pessoa em cada tique, com o que mudou
  tique() {
    const geral = ++this.volta % LONGE === 0; let teve = false; const l = []; for (const g of this.gente.values()) { const q = geral ? g.velho : g.novo; if (q?.size) { teve = true; l.push([g, [...q.values()]]); } } if (!teve) { if (geral && ++this.quieto > 30) { clearInterval(this.relogio); this.relogio = 0; } return; } this.quieto = 0;
    for (const [w, eu] of this.gente) { const x = +eu.p.j?.[1] || 0, z = +eu.p.j?.[3] || 0, partes = []; for (const [g, q] of l) { if (g === eu) continue; let s = ''; for (const [t, o] of q) if (geral || !o || Math.abs(o[0] - x) < PERTO && Math.abs(o[1] - z) < PERTO) s += (s ? ',' : '') + t; if (s) partes.push(`{"p":"${g.id}","d":{${s}}}`); } if (partes.length) try { w.send('[' + partes.join() + ']'); } catch { /* já caiu */ } }
    for (const [g] of l) { g.novo.clear(); if (geral) g.velho.clear(); }
  }
  webSocketClose(ws) { this.tira(ws, 1000); }
  webSocketError(ws) { this.tira(ws, 1011); }
}
