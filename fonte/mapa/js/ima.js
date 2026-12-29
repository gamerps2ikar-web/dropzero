// Mira que gruda. Só ATIRANDO, com a mira aberta (sem o botão de mirar) ou fechada (com o botão), ela TENTA grudar no corpo (nem sempre consegue). Só mirar, sem atirar, não gruda.
// Gruda primeiro no PEITO; se o peito está longe da mira (ou escondido), no ponto mais perto. A cabeça vem de puxar para cima. Longe de todos, não puxa nada.
// Grudou: acompanha ele e só solta com uma puxada forte. Não grudou: a mira é toda do dedo e a cabeça não segura.
// Grudada, puxar para cima pode levar do peito para a cabeça: depende do tamanho da puxada e também varia de uma para outra.
const T = window.THREE, { atan2, hypot, asin, cos, min, max, abs, exp, PI, random } = Math, volta = a => a - 2 * PI * Math.round(a / (2 * PI));
// força: velocidade com que a mira encosta no ponto; raio: a quantos metros do ponto ela já tenta grudar; peso: quem ganha quando dois estão perto; corpo: tamanho da parte (mira vermelha)
export const PONTOS = [{ nome: 'cabeça', osso: 'cabeca', y: .13, forca: 14, raio: .42, peso: 1.5, corpo: .13 }, { nome: 'peito', osso: 'peito', y: .02, forca: 15.5, raio: 1.05, peso: 1, corpo: .19 }];
for (const s of ['E', 'D']) PONTOS.push({ nome: 'cotovelo', osso: 'ante' + s, y: 0, forca: 9, raio: .48, peso: .72, corpo: .08 }, { nome: 'joelho', osso: 'canela' + s, y: 0, forca: 9.5, raio: .58, peso: .85, corpo: .10 }, { nome: 'pé', osso: 'pe' + s, y: -.03, forca: 9, raio: .52, peso: .80, corpo: .10 });
// ---- o que mexer para deixar mais fácil ou mais difícil ----
export const AJUSTE = {
  gruda: .97,      // chance de grudar em cada tentativa, sem mirar
  direto: .03,     // chance de grudar direto na cabeça, sem puxar, quando ela é o ponto mais perto (senão vai para o peito)
  peito: 1.35,     // até quantos metros do peito ele ganha dos outros pontos
  tenta0: .10,     // se não grudou, segundos até tentar de novo com ele parado
  freia: .30,      // logo que gruda, segundos em que o dedo que veio rápido até ele não arranca a mira
  capa: .50,       // chance de a cabeça segurar uma puxada do tamanho certo
  minima: 14,      // puxada menor que isso (px) é tremida do dedo, não é tentativa de capa
  descansa: .9,    // segundos entre uma tentativa de capa e outra: insistir sem parar não adianta
  segura: .45,     // segundos que a cabeça segura a mira; depois ela desce para o peito
  px: 38,          // quanto de dedo vai do peito até a cabeça
  escapa: 170,     // tamanho da puxada para cima (px, sem parar) que faz a mira passar por cima dele
  passa: .45,      // e quantos metros acima da cabeça ela já escapa
  solta: 700,      // velocidade do dedo para o lado (px por segundo) que arranca a mira
  segue: .97,      // parte do andar dele que a mira acompanha enquanto está grudada
  pulo: .96,       // e parte da subida e da descida, quando ele ou eu estamos no ar
  // ---- jogando de um tiro por vez (toca, anda, toca) ----
  ritmo: .85,      // segundos depois de cada bala em que ela continua grudada, esperando o próximo toque
  procura: .34,    // segundos depois da bala em que ela ainda tenta grudar, mesmo com o dedo já fora do botão
  bala: .55,       // no toque a bala sai antes de a mira encostar: até quantos metros ela já vai para onde a mira está indo
  balaC: .36,      // e quantos metros a mais, se ele ou eu estamos correndo de lado
  // ---- quando ele está passando de lado, correndo (de 1 a 5 m/s vai de nada até tudo) ----
  corre: .95,      // metros a mais, só para os lados, em que ela já tenta grudar
  tenta: .08,      // segundos até tentar de novo (parado é tenta0)
  junto: .99,      // parte do andar dele que a mira acompanha
  // ---- com a mira fechada (botão Mirar), na opção “Precisa”: gruda menos. Estes números multiplicam os de cima ----
  mGruda: .45 / .97, // chance de grudar: mirando fica em 45%
  mRaio: .62,      // distância em que tenta grudar
  mForca: .38,     // velocidade com que a mira encosta nele
  mSegue: .45,     // quanto acompanha ele andando
  mSolta: .60,     // força do dedo para arrancar
  mDedo: .70,      // quanto o dedo fica livre enquanto está grudada (0 = pesado como sem mirar, 1 = solto)
  chega: .22,      // segundos para o grude ganhar força: a mira encosta macia, sem tranco
};

// precisão da mira, como nos jogos do gênero. 0 Padrão: gruda atirando, mirando ou não. 1 Precisa: mirando gruda pouco (os números m… de cima). 2 Controle total: nunca gruda
export const PADRAO = { mGruda: 1, mRaio: 1, mForca: 1.05, mSegue: 1, mSolta: 1.05, mDedo: 0 };

export function criarIma({ cena, jogador, bot, cmd }) {
  const ima = { modo: 0, vale: true, ponto: null, sobre: false, grudada: false, capa: false, sorte: random }, A = AJUSTE, gira = cena.girar, lista = PONTOS.map(p => ({ ...p, v: new T.Vector3(), rel: new T.Vector3(9, 9, 9) })), cabeca = lista[0], peito = lista[1], f = new T.Vector3(), d = new T.Vector3();
  let sx = 0, sy = 0, vx = 0, vs = 0, lat = 0, mov = 0, aq = null, quem = null, tenta = 0, solta = 0, subindo = 9, antesTiro = false, ay = null, ah = null, tiros = 0, voltou = true, semTiro = 9, puxou = 0, cego = 0, desde = 0, tentou = false, descanso = 0, naCabeca = 0, desce = 9, calmo = 0; const N = k => (ima.modo ? A : PADRAO)[k], M = k => 1 + (N(k) - 1) * (cena.perto || 0); // com a mira fechada vale o número m…, no meio do caminho mistura
  const larga = t => { ima.grudada = false; ima.ponto = null; ima.capa = false; solta = t; };
  cena.girar = (dx, dy) => {
    sx += dx; sy += dy; if (!ima.grudada || !ima.ponto || cena.livre) return gira(dx, dy); const dist = ima.ponto.d;
    if (-dy > 0 && abs(dy) > abs(dx) * .8) { // puxada para cima: a mesma distância de dedo, de perto ou de longe
      if (subindo > .25) { puxou = 0; tentou = false; if (ima.ponto !== cabeca) ima.capa = false; } subindo = 0; puxou -= dy;
      if (!tentou && puxou > A.minima && ima.ponto !== cabeca) { tentou = true; ima.capa = descanso <= 0 && ima.sorte() < A.capa; if (descanso <= 0) descanso = A.descansa; } // uma chance por puxada, e com descanso entre elas
      // chegou na cabeça (ou ela não segurou e a mira já saiu do peito): o dedo pesa mais, para a mira não escapar se ele continuar puxando
      const p = ima.ponto, alem = p === cabeca || !ima.capa && -p.ex * p.d > .10, mirando = 1 - (cena.luneta ? 1 - .75 / cena.luneta : .5) * (cena.perto || 0), /* mirando o dedo vale menos: aqui compensa, para a capa ser igual nos dois jeitos */ k = min(1, .42 / (A.px * .0055 * dist * mirando)); return gira(dx * min(.5, 1.5 / dist) * .5, dy * k * (alem ? .28 : 1)); }
    let k = min(.38, 1.15 / dist); k += (1 - k) * N('mDedo') * (cena.perto || 0); gira(dx * k, dy * k); // grudada, o dedo devagar quase não tira a mira
  };
  ima.passo = dt => {
    vx += ((abs(sx) > abs(sy) * 1.3 ? abs(sx) : 0) / max(dt, .004) - vx) * (1 - exp(-dt / .05)); vs += (sx / max(dt, .004) - vs) * (1 - exp(-dt / .05)); sx = sy = 0; subindo += dt; tenta -= dt; solta -= dt; descanso -= dt; desce += dt; calmo = vx < 140 ? calmo + dt : 0;
    const O = bot.b.O, cam = cena.cam; if (cena.livre || !jogador.atual || jogador.atual === 'gelo' || dt <= 0) { larga(0); ima.sobre = false; ay = ah = null; return; }
    const atira = cmd.tiro && !jogador.recarga; // recarregando não está atirando
    if (atira && !antesTiro && !ima.grudada) { tenta = 0; voltou = true; } antesTiro = atira; semTiro = atira ? 0 : semTiro + dt; const F = jogador.ficha[jogador.atual], bala = F?.pente && !jogador.recarga ? jogador.tiroT : 9, firme = ima.modo !== 2 && (atira || bala < A.procura || F?.pente && jogador.fila || ima.grudada && (semTiro < .2 || bala < A.ritmo)); // entre um toque e outro também é estar atirando
    // quanto ele está passando de lado para mim (vale o meu andar também)
    const by = atan2(bot.B.pos.x - jogador.pos.x, bot.B.pos.z - jogador.pos.z), longe = hypot(bot.B.pos.x - jogador.pos.x, bot.B.pos.z - jogador.pos.z); if (quem !== bot.B) { quem = bot.B; aq = ay = ah = null; lat = 0; } const anda = aq === null ? 0 : volta(by - aq); aq = by; if (abs(anda) < .2) lat += (anda / dt * longe - lat) * (1 - exp(-dt / .12)); mov = max(min(1, max(0, (abs(lat) - 1) / 4)), mov - dt * 1.5); // quando ele inverte o rumo, não some de uma vez
    bot.b.raiz.updateMatrixWorld(true); cam.getWorldDirection(f); const gy = atan2(f.x, f.z), gx = asin(max(-1, min(1, f.y)));
    const mede = p => { d.copy(p.v).sub(cam.position); p.d = d.length(); p.ey = volta(atan2(d.x, d.z) - gy); p.ex = asin(d.y / p.d) - gx; const lado = abs(p.ey * cos(gx)) * p.d; p.perto = hypot(max(0, lado - A.corre * mov), p.ex * p.d); return p.longe = hypot(lado, p.ex * p.d); }, B = bot.B.pos, liso = 1 - exp(-dt / (.30 - .20 * mov));
    ima.sobre = false; for (const p of lista) { // a mira segue a posição alisada: sem copiar o balanço do passo, do pulo e do braço dele
      p.v.set(0, p.y, 0).applyMatrix4(O[p.osso].matrixWorld); if (mede(p) < p.corpo + .02 && p.d < 60 && !ima.sobre && (ima.sobre = ve(p))) ima.parte = p.nome; p.v.set(0, p.y, 0).applyMatrix4(O[p.osso].matrixWorld); d.copy(p.v).sub(B); d.y = p.v.y; if (p.rel.distanceTo(d) > 2) p.rel.copy(d); else p.rel.lerp(d, liso); p.v.set(B.x + p.rel.x, p.rel.y, B.z + p.rel.z); mede(p); }
    if (ima.sobre || calmo > .08) voltou = true; // encostou nele de novo, ou o dedo sossegou perto dele
    if (!firme) { larga(0); ay = ah = null; return; }
    const chega = ima.grudada && ima.ponto && vs * ima.ponto.ey < 0 && abs(ima.ponto.ey) * ima.ponto.d > .15; // o dedo ainda está levando a mira até ele: isso não arranca
    if (ima.grudada && !chega && vx > A.solta * M('mSolta') * (desde < A.freia ? 2.4 : 1) * (vs * -lat > 0 ? 1 + 1.2 * mov : 1)) { // acompanhar com o dedo para o mesmo lado que ele corre não arranca
      larga(.25); voltou = false; } // arrancou para o lado; só gruda de novo quando a mira encostar nele outra vez ou o dedo sossegar
    const puxando = subindo < .16, acima = -cabeca.ex * cabeca.d; if (ima.grudada && puxando && (acima > A.passa || puxou > A.escapa)) { larga(.45); voltou = false; } // puxou demais: passou por cima

    // escolhe o ponto: a cabeça só entra se ela segurou a puxada, ou se a mira já estava nela
    naCabeca = ima.grudada && ima.ponto === cabeca ? naCabeca + dt : 0; if (naCabeca > A.segura && ve(peito)) { ima.ponto = peito; ima.capa = false; tentou = true; naCabeca = desce = 0; descanso = A.descansa; } // só a cabeça aparecendo: aí continua nela
    let m = null, n = 1e9; const fica = ima.grudada && ima.ponto; if (fica && !(ima.capa && puxando && fica !== cabeca) && fica.perto < fica.raio * 2.4 + min(.4, fica.d * .012) && (cego = ve(fica) ? 0 : cego + dt) < .35) m = fica; // continua sempre no mesmo ponto
    else if (solta <= 0 && voltou) for (const p of lista) { const cab = p === cabeca; if (p.d > 55 || abs(p.ey) > .6 || cab && ima.grudada && ima.ponto !== p && !ima.capa) continue;
      const r = ima.grudada ? (cab && ima.ponto !== p ? (acima > 0 ? A.passa : .28) : p.raio * 1.9 + min(.3, p.d * .008)) : (p.raio + min(.80, p.d * .020)) * M('mRaio'); if (p.perto > r) continue; const q = ima.grudada ? p.longe / r / p.peso : p.longe; if (q < n && ve(p)) { n = q; m = p; } }
    if (!m) { larga(solta); ay = ah = null; return; }
    if (!ima.grudada) { // tentativa de grudar
      if (tenta > 0) { ay = ah = null; return; } tenta = A.tenta0 + (A.tenta - A.tenta0) * mov; if (ima.sorte() > A.gruda * M('mGruda')) { ay = ah = null; return; } ima.grudada = true; cego = desde = 0; tiros = jogador.tiros; if (m === cabeca ? ima.sorte() > A.direto : peito.perto < A.peito) { if (ve(peito)) m = peito; } }
    ima.ponto = m; if (m === cabeca) ima.capa = true;

    desde += dt; const macio = min(1, .25 + .75 * desde / A.chega), forca = m.forca * M('mForca') * macio * (1 + 1.2 * mov) * (puxando && m !== cabeca && ima.capa ? .08 : 1), k = 1 - exp(-dt * forca), lim = 2 * dt; let vy = max(-lim, min(lim, m.ey * k)), folga = (m === cabeca ? .05 : .11) / m.d, volta1 = (subindo < .7 || desce < .6) && m !== cabeca, vz = puxando || volta1 ? max(-lim, min(lim, m.ex * (volta1 && (!puxando || desce < .6) ? 1 - exp(-dt * 14) : k))) : // a cabeça não segurou: volta para o peito
      abs(m.ex) < folga ? 0 : max(-lim, min(lim, (m.ex - Math.sign(m.ex) * folga) * k * .6)); // na altura tem uma folga, para a câmera não ficar subindo e descendo
    if (ay !== null) { const a = volta(by - ay); if (abs(a) < .2) vy += a * (A.segue + (A.junto - A.segue) * mov) * M('mSegue'); } ay = by; // acompanha o corpo andando, e não a perna, senão a mira balançaria com a passada
    // no pulo (meu ou dele) acompanha também a subida e a descida: sem isso a mira ficava para trás e saía do corpo
    const bh = atan2(B.y - cam.position.y, max(.5, longe)); if (ah !== null && (jogador.voando || bot.B.voando)) { const a = bh - ah; if (abs(a) < .2) vz += a * A.pulo * M('mSegue'); } ah = bh;
    const q = jogador.tiros - tiros; tiros = jogador.tiros; if (q > 0 && q < 4) vz -= q * (jogador.ficha[jogador.atual]?.sobe || 0) * .8 * M('mSegue'); // grudada, a mira quase não sobe com o coice
    cena.giroY += vy; cena.giroX = max(cena.gxMin(), min(1.25, cena.giroX - vz));
  };
  // a bala do toque: sai para onde a mira está indo encostar. Se já ia pegar nele, não muda nada (na cabeça continua na cabeça)
  const px = new T.Vector3(); let ultima = 0;
  ima.bala = (dir, agora = performance.now()) => {
    const F = jogador.ficha[jogador.atual], solto = agora - ultima > 240; ultima = agora; if (!ima.vale || ima.modo === 2 || !F?.pente || !(F.modo === 'um' || solto)) return; ima.passo(1 / 500); if (!ima.grudada || !ima.ponto || ima.sobre) return;
    const p = ima.ponto; d.copy(p.v).sub(cena.cam.position); const l = d.length(); d.divideScalar(l); px.copy(d).sub(dir); const falta = px.length() * l, ate = (A.bala + A.balaC * mov) * (cena.luneta && cena.perto > .5 ? .4 : 1); if (falta > 1e-4) dir.addScaledVector(px, min(1, ate / falta)).normalize();
  };
  const ve = p => { d.copy(p.v).sub(cena.cam.position).divideScalar(p.d); return cena.mundo.visada(cena.cam.position, d, p.d, jogador.pos) > p.d - .15; };
  return ima;
}
