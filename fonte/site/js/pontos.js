// Os 14 pontos de movimento: ficam em cima das juntas e o dedo arrasta cada uma, com limite de corpo de gente.
import { V, Q, G, clamp } from './corpo.js';
const T = window.THREE, { max, abs } = Math, lado = { E: 'esquerdo', D: 'direito' }, ladoA = { E: 'esquerda', D: 'direita' };

export function criarPontos(B, cena, camada, etiqueta) {
  const C = B.corpo, { raiz } = B, lista = [{ id: 'cabeca', nome: 'Cabeça', osso: 'cabeca', y: .10 }, { id: 'quadril', nome: 'Virilha (centro)', osso: 'quadril', y: -.055, z: .06 }];
  for (const s of ['E', 'D']) lista.push(
    { id: 'ombro' + s, nome: 'Ombro ' + lado[s], osso: 'braco' + s, fim: 'ante' + s, base: 'peito', s }, { id: 'cotov' + s, nome: 'Cotovelo ' + lado[s], osso: 'ante' + s, fim: 'mao' + s, cima: 'braco' + s, m: C.braco[s], s }, { id: 'punho' + s, nome: 'Punho ' + lado[s], osso: 'mao' + s, s },
    { id: 'viril' + s, nome: 'Virilha ' + ladoA[s], osso: 'coxa' + s, fim: 'canela' + s, base: 'quadril', s }, { id: 'joelho' + s, nome: 'Joelho ' + lado[s], osso: 'canela' + s, fim: 'pe' + s, cima: 'coxa' + s, m: C.perna[s], s }, { id: 'torn' + s, nome: 'Tornozelo ' + lado[s], osso: 'pe' + s, s });
  const v = V(), u = V(), w = V(), dir = V(), cima = V(), q = Q(), r = Q(); let pego = null, sinal = 1, visivel = true;
  for (const p of lista) { const e = document.createElement('button'); e.className = 'ponto'; e.setAttribute('aria-label', p.nome + '. Use as setas para mexer.'); camada.append(e); p.e = e; e.onkeydown = k => { const d = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] }[k.code]; if (!d) return; k.preventDefault(); k.stopPropagation(); pegar(p); mexer(...d); soltar(); }; }

  // quanto passou do limite do ombro (no peito) ou da virilha (no quadril)
  const passou = (p, d) => { const k = p.s === 'E' ? 1 : -1, x = d.x * k; return p.base === 'peito' ? max(0, -.82 - d.z) + max(0, -.72 - x) + max(0, d.y - .97) : max(0, d.y - .5) + max(0, -.57 - d.z) + max(0, x - .87) + max(0, -.42 - x); };
  const eixosDaTela = () => { const e = cena.cam.matrixWorld.elements, g = -B.vira; dir.set(e[0], e[1], e[2]).applyAxisAngle(Y, g); cima.set(e[4], e[5], e[6]).applyAxisAngle(Y, g); };
  const pegar = p => { pego = p; p.e.classList.add('pego'); if (p.id === 'cabeca') { eixosDaTela(); sinal = u.set(1, 0, 0).applyQuaternion(C.W.peito).dot(dir) < 0 ? -1 : 1; } mostrar(); };
  const soltar = () => { pego?.e.classList.remove('pego'); pego = null; etiqueta.textContent = ''; };
  const mostrar = () => { const p = pego, a = C.aj?.[p.id]; etiqueta.textContent = p.nome + ' ' + valor(p, a); };
  const valor = (p, a) => p.id === 'quadril' ? `altura ${Math.round((a?.[1] || 0) * 100)} cm` : p.id === 'cabeca' ? `lado ${Math.round(a?.[0] || 0)}°, cima ${Math.round(a?.[1] || 0)}°` : p.base ? Math.round(a ? 2 * Math.acos(clamp(abs(a.w), 0, 1)) / G : 0) + '°' : p.m ? Math.round(clamp((C.dobra?.[p.id] || 0) + (a || 0), 0, 148)) + '°' : Math.round(a || 0) + '°';

  function mexer(dx, dy) {
    const p = pego; if (!p) return; const aj = C.aj = C.aj || {}; eixosDaTela();
    const m = 2 * v.copy(cena.alvo).distanceTo(cena.cam.position) * Math.tan(cena.cam.fov * Math.PI / 360) / cena.h, sx = dx * m, sy = -dy * m;
    if (p.id === 'quadril') { const a = aj.quadril = aj.quadril || [0, 0, 0]; a[0] = clamp(a[0] + dir.x * sx, -.17, .17); a[2] = clamp(a[2] + dir.z * sx, -.17, .17); a[1] = clamp(a[1] + sy, -.42, .03); }
    else if (p.id === 'cabeca') { const a = aj.cabeca = aj.cabeca || [0, 0]; a[0] = clamp(a[0] + dx * .5 * sinal, -75, 75); a[1] = clamp(a[1] - dy * .5, -50, 45); }
    else if (p.base) { // junta que gira para todo lado: o osso segue o dedo
      const Wb = C.W[p.base]; u.subVectors(C.P[p.fim], C.P[p.osso]); w.copy(u).addScaledVector(dir, sx * 1.25).addScaledVector(cima, sy * 1.25); u.normalize(); w.normalize(); r.copy(Wb).invert();
      const antes = passou(p, v.copy(u).applyQuaternion(r)); if (passou(p, v.copy(w).applyQuaternion(r)) > antes + 1e-5) return mostrar();
      q.setFromUnitVectors(u, w); aj[p.id] = r.multiply(q).multiply(Wb).multiply(aj[p.id] || Q()).normalize().clone();
    } else {
      let eixo, braco; const Wo = C.W[p.osso];
      if (p.m) { eixo = u.copy(p.m.h).applyQuaternion(C.W[p.cima]); braco = w.subVectors(C.P[p.fim], C.P[p.osso]); }
      else if (p.osso.startsWith('mao')) { const b = C.maoBind[p.s]; eixo = u.crossVectors(b.N, b.D).applyQuaternion(Wo); braco = w.copy(b.D).multiplyScalar(.11).applyQuaternion(Wo); }
      else { eixo = u.set(-1, 0, 0).applyQuaternion(Wo); braco = w.set(0, 0, .13).applyQuaternion(Wo); }
      const L = braco.length(); v.crossVectors(eixo, braco); const a = v.dot(dir), b = v.dot(cima), n = a * a + b * b;
      const g = (n > .16 * L * L ? (sx * a + sy * b) / n : sy / L) / G; let x = (aj[p.id] || 0) + clamp(g, -25, 25);
      if (p.m) { const f = C.dobra?.[p.id] || 0; x = clamp(x, 1 - f, 145 - f); } else x = p.osso.startsWith('mao') ? clamp(x, -70, 70) : clamp(x, -50, 30); aj[p.id] = x;
    }
    mostrar();
  }
  return {
    lista, mexer, soltar, get pego() { return pego; }, get mudou() { return !!C.aj && Object.keys(C.aj).length > 0; },
    mostrar: s => { visivel = s; camada.hidden = !s; if (!s) soltar(); },
    zerar: () => { C.aj = null; },
    pegarEm: (x, y) => { if (!visivel) return false; let m = null, md = 27; for (const p of lista) { const d = Math.hypot(p.x - x, p.ty - y) + (p.tras ? 7 : 0); if (d < md) { md = d; m = p; } } if (m) pegar(m); return !!m; },
    texto: () => 'Pose do boneco: ' + (lista.filter(p => C.aj?.[p.id]).map(p => p.nome + ' ' + valor(p, C.aj[p.id])).join('; ') || 'sem ajustes'),
    guardar: () => C.aj && Object.fromEntries(Object.entries(C.aj).map(([k, a]) => [k, a.isQuaternion ? { q: a.toArray() } : a])),
    abrir: d => { if (d) C.aj = Object.fromEntries(Object.entries(d).map(([k, a]) => [k, a.q ? Q().fromArray(a.q) : a])); },
    desenhar: () => {
      if (!visivel) return; const meio = v.copy(C.P.peito).applyMatrix4(raiz.matrixWorld).distanceTo(cena.cam.position);
      for (const p of lista) { v.copy(C.P[p.osso]); if (p.y) v.add(u.set(0, p.y, p.z || 0).applyQuaternion(C.W[p.osso])); v.applyMatrix4(raiz.matrixWorld); const tras = v.distanceTo(cena.cam.position) > meio + .07; v.project(cena.cam); p.x = (v.x + 1) / 2 * cena.w; p.ty = (1 - v.y) / 2 * cena.h; if (v.z > 1) p.x = p.ty = -9999; if (tras !== p.tras) { p.tras = tras; p.e.classList.toggle('tras', tras); } p.e.style.transform = `translate(${p.x.toFixed(1)}px,${p.ty.toFixed(1)}px)`; }
      if (pego) etiqueta.style.transform = `translate(${clamp(pego.x, 100, cena.w - 100).toFixed(1)}px,${max(24, pego.ty - 46).toFixed(1)}px) translate(-50%,-50%)`;
    },
  };
}
const Y = V(0, 1, 0);
