// Servidor do Drop Zero: entrega o jogo (docs/), a central (contas, amigos, conversas, salas e fila) e as salas onde as partidas acontecem.
import { idDe } from './comum.js';
export { Sala } from './sala.js';
export { Central } from './central.js';

const AMIGAS = ['gamerps2ikar-web.github.io', 'dropzero.dzjogo.workers.dev']; // páginas do jogo que podem usar este servidor, além da que ele mesmo entrega

export default {
  async fetch(pedido, env) {
    const u = new URL(pedido.url), m = /^\/(?:sala\/([A-Z0-9]{5})|jogo\/([a-z0-9]{6,20})|central)$/.exec(u.pathname), entrega = u.pathname === '/central' || m?.[1] || m?.[2] && pedido.headers.get('upgrade'); if (!m || !entrega) return env.ASSETS.fetch(pedido);
    if (pedido.headers.get('upgrade') !== 'websocket') return new Response('Aqui só entra o jogo.', { status: 426 });
    let origem = ''; try { origem = new URL(pedido.headers.get('origin')).host; } catch { /* sem origem */ } if (origem !== u.host && !AMIGAS.includes(origem) && !(env.TESTE && /^localhost:/.test(origem))) return new Response('Não pode.', { status: 403 });
    const cab = new Headers(pedido.headers); for (const k of ['x-id', 'x-nova', 'x-ip']) cab.delete(k);
    if (u.pathname === '/central') { cab.set('x-ip', pedido.headers.get('cf-connecting-ip') || ''); return env.CENTRAL.get(env.CENTRAL.idFromName('central')).fetch(new Request(pedido, { headers: cab })); }
    const chave = u.searchParams.get('k') || ''; if (!/^[a-f0-9]{32}$/.test(chave)) return new Response('Faltou a chave.', { status: 400 }); cab.set('x-id', await idDe(chave)); if (m[2]) cab.set('x-nova', '1');
    return env.SALAS.get(env.SALAS.idFromName(m[2] ? 'nova-' + m[2] : m[1])).fetch(new Request(pedido, { headers: cab }));
  }
};
