// Servidor das salas do Drop Zero. Cada código de sala é um objeto separado: ele só repassa o que cada jogador manda
// (posição, tiros, nome, conversa) para os outros da mesma sala. Não guarda nada em banco e não conhece ninguém pelo nome.
import { DurableObject } from 'cloudflare:workers';

const MAX_GENTE = 8, MAX_MSG = 4000, MAX_ESTADO = 6000, POR_SEGUNDO = 60, SUMIU = 45000;
const objeto = x => x && typeof x === 'object' && !Array.isArray(x);

export class Sala extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.gente = new Map();
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a) this.gente.set(ws, { ...a, n: 0, t: 0 }); } // acordou: lembra quem está ligado
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('oi', 'oi'));
  }

  async fetch(pedido) {
    const id = pedido.headers.get('x-id'), [cliente, ws] = Object.values(new WebSocketPair()), agora = Date.now();
    for (const [w, g] of [...this.gente]) { const v = Math.max(g.entrou, this.ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() || 0, g.visto || 0); if (g.id === id || agora - v > SUMIU) this.tira(w, 4001); } // a mesma pessoa voltando, ou alguém que caiu sem avisar
    if (this.gente.size >= MAX_GENTE) { ws.accept(); ws.close(4003, 'cheia'); return new Response(null, { status: 101, webSocket: cliente }); }
    this.ctx.acceptWebSocket(ws); const g = { id, entrou: agora, p: {} }; ws.serializeAttachment(g);
    ws.send(JSON.stringify({ eu: id, g: [...this.gente.values()].map(o => [o.id, o.p]) }));
    this.gente.set(ws, { ...g, n: 0, t: 0 }); this.todos(ws, { p: id, d: {} });
    return new Response(null, { status: 101, webSocket: cliente });
  }

  todos(menos, x) { const s = JSON.stringify(x); for (const w of this.gente.keys()) if (w !== menos) try { w.send(s); } catch { /* já caiu */ } }
  tira(ws, codigo) { const g = this.gente.get(ws); if (!g) return; this.gente.delete(ws); try { ws.close(codigo, ''); } catch { /* já fechou */ } this.todos(null, { s: g.id }); }

  webSocketMessage(ws, m) {
    const g = this.gente.get(ws); if (!g || typeof m !== 'string') return; if (m.length > MAX_MSG) return this.tira(ws, 4009);
    const seg = Math.floor(Date.now() / 1000); if (g.t !== seg) { g.t = seg; g.n = 0; } if (++g.n > POR_SEGUNDO) return; g.visto = Date.now();
    let d; try { d = JSON.parse(m); } catch { return; } if (!objeto(d)) return; const p = { ...g.p }; let guarda = false;
    for (const [k, v] of Object.entries(d)) { if (!/^[a-z]{1,2}$/.test(k)) return; if (v === null) delete p[k]; else p[k] = v; if (k !== 'j' && k !== 'v' && JSON.stringify(v) !== JSON.stringify(g.p[k])) guarda = true; }
    if (JSON.stringify(p).length > MAX_ESTADO) return; g.p = p; if (guarda) { const { j, ...fica } = p; ws.serializeAttachment({ id: g.id, entrou: g.entrou, p: fica }); }
    this.todos(ws, { p: g.id, d });
  }
  webSocketClose(ws) { this.tira(ws, 1000); }
  webSocketError(ws) { this.tira(ws, 1011); }
}

export default {
  async fetch(pedido, env) {
    const u = new URL(pedido.url), m = /^\/sala\/([A-Z0-9]{5})$/.exec(u.pathname); if (!m) return env.ASSETS.fetch(pedido);
    if (pedido.headers.get('upgrade') !== 'websocket') return new Response('Aqui só entra o jogo.', { status: 426 });
    let origem = ''; try { origem = new URL(pedido.headers.get('origin')).host; } catch { /* sem origem */ } if (origem !== u.host) return new Response('Não pode.', { status: 403 });
    const chave = u.searchParams.get('k') || ''; if (!/^[a-f0-9]{32}$/.test(chave)) return new Response('Faltou a chave.', { status: 400 });
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chave))), id = [...h.slice(0, 6)].map(b => b.toString(16).padStart(2, '0')).join(''); // o id que os outros veem não revela a chave
    const cab = new Headers(pedido.headers); cab.set('x-id', id); return env.SALAS.get(env.SALAS.idFromName(m[1])).fetch(new Request(pedido, { headers: cab }));
  }
};
