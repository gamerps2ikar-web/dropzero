// Battle Royale sozinho com bots, do começo ao fim, sem desenhar (tempo acelerado). uso: node teste/brbots.cjs <pasta> [w h] [fotos]
const {servir,abrir}=require('./foto.cjs');const S=process.argv[2],W=+process.argv[3]||844,H=+process.argv[4]||390,T0=Date.now();
(async()=>{const s=await servir(),{b,c,p}=await abrir(W,H,{hasTouch:true,isMobile:true,ignoreHTTPSErrors:true});p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&console.log('console',m.text().slice(0,300)));
await p.goto(`http://localhost:${s.address().port}/interface/index.html`);await p.waitForFunction(()=>window.lobby,null,{timeout:40000});
await p.evaluate(()=>{document.getElementById('fTela').hidden=true;document.getElementById('fNome').hidden=true;lobby.muda?.('modo','br');lobby.conf.modo='br';});
const foto=n=>p.screenshot({path:`${S}/br_${n}.png`});const est=()=>p.evaluate(()=>{const r=lobby.br,B=jogo.B;return{fase:r.fase,tp:+r.tp.toFixed(1),vivos:r.vivos,total:r.total,pos:[B.pos.x,B.pos.y,B.pos.z].map(v=>+v.toFixed(1)),ceu:B.ceu?.fase||'',ilha:r.ilha.pronta,chao:r.chao.size,vida:Math.round(mapa.duelo.vida)}});
await p.evaluate(()=>lobby.jogar?lobby.jogar():document.querySelector('.jogar').click());await p.waitForTimeout(1500);console.log('busca',JSON.stringify(await est()));await foto('busca');
await p.evaluate(()=>document.getElementById('brTreino').click());await p.waitForTimeout(1500);console.log('treino',JSON.stringify(await est()));await foto('conta');
await p.waitForFunction(()=>lobby.br.fase===1&&lobby.br.tp>3,null,{timeout:60000});console.log('aviao',JSON.stringify(await est()));await foto('aviao');
await p.evaluate(()=>{const r=lobby.br;r.pula()});await p.waitForTimeout(1200);console.log('caindo',JSON.stringify(await est()));await foto('caindo');await p.evaluate(()=>lobby.br.pula());await p.waitForTimeout(1800);console.log('paraquedas',JSON.stringify(await est()));await foto('paraquedas');
console.log((Date.now()-T0)/1000,'s');await b.close();s.close()})().catch(e=>{console.log('FALHOU',e.message);process.exit(1)});
