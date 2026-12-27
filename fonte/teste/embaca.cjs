// a definição da tela: não cai por engasgo, cai devagar se ficar lento mesmo, e volta sozinha. uso: embaca.cjs <a|b>
const {servir,abrir}=require('./foto.cjs'),Q=process.argv[2]||'a';let ruim=0;const ok=(v,k,x='')=>{if(!v)ruim++;console.log(v?'ok ':'ERRADO',k,typeof x==='string'?x:JSON.stringify(x))};
(async()=>{const s=await servir(),{b,p}=await abrir(844,390,{ignoreHTTPSErrors:true,deviceScaleFactor:3,isMobile:true,hasTouch:true});p.on('pageerror',e=>ok(false,'erro',e.message));await p.goto(`http://localhost:${s.address().port}/mapa/index.html`);await p.waitForFunction(()=>window.mapa,null,{timeout:40000});await p.waitForTimeout(500);
await p.evaluate(()=>{window.requestAnimationFrame=f=>{window.F=f;return 0}});await p.waitForTimeout(500);
await p.evaluate(()=>{window.T0=performance.now()+100;const c=jogo.cena;c.r.render=()=>{};mapa.bot.mandar('parado');window.modo=()=>document.querySelector('#grafico [aria-pressed=true]').dataset.g;
window.vive=(seg,ms)=>{const l=[];let t=0,u=c.pr+modo(),i=0;while(t<seg*1000){const q=typeof ms==='function'?ms(c.pr,modo(),i++,t/1000):ms;T0+=q;t+=q;F(T0);const a=c.pr+modo();if(a!==u){l.push([+(t/1000).toFixed(1),+c.pr.toFixed(2),modo()]);u=a}}return{pr:+c.pr.toFixed(2),modo:modo(),mudou:l}};window.zera=()=>{localStorage.removeItem('dz_lento');localStorage.removeItem('dz_manual');document.querySelector('#grafico [data-g=leve]').click();localStorage.removeItem('dz_manual')}});
const v=(seg,ms)=>p.evaluate(([seg,ms])=>vive(seg,typeof ms==='string'?eval(ms):ms),[seg,ms]),zera=()=>p.evaluate(()=>zera());let r;
if(Q==='a'){await zera();r=await v(20,16.7);ok(r.pr===1.25&&r.modo==='leve'&&!r.mudou.length,'60 fps: não mexe',r);
r=await v(30,'(pr,m,i)=>i%200<8?90:16.7');ok(r.pr===1.25&&!r.mudou.length,'engasgos soltos: não mexe',r);
await v(5,16.7);r=await v(1.6,50);const r2=await v(5,16.7);ok(r.pr===1.25&&r2.pr===1.25&&!r.mudou.length&&!r2.mudou.length,'1,6 s a 20 fps (notificação): não mexe',[r,r2]);
await zera();await v(5,16.7);r=await v(5,38);const r3=await v(45,16.7);ok(r.pr>=1&&r3.pr===1.25&&r3.modo==='leve','5 s lento e depois normal: volta tudo',[r,r3]);
await zera();await v(5,16.7);r=await v(9,38);const r4=await v(45,16.7);ok(r.pr>=1&&r4.pr===1.25&&r4.modo==='leve','9 s lento e depois normal: volta tudo',[r,r4]);
await zera();r=await v(60,33.4);ok(r.pr===1.25&&r.modo==='leve','preso em 30 (economia de energia): fica nítido',r);
await zera();await p.evaluate(()=>{jogo.cena.limite=30});r=await v(30,33.4);ok(r.pr===1.25&&!r.mudou.length,'escolheu limite de 30: não mexe',r)}
else{await zera();r=await v(150,'pr=>12+11*Math.pow(pr/1.25,2)');ok(r.pr===1&&r.modo==='leve'&&r.mudou.length<=5,'aguenta 1,00 mas não 1,25: assenta e quase não fica trocando',r);
await zera();r=await v(120,'(pr,m)=>m==="turbo"?15:30');ok(r.modo==='turbo'&&r.mudou.length<=7,'celular fraco de verdade: vai para o bem leve e fica',r);const n=await p.evaluate(()=>localStorage.getItem('dz_lento'));ok(+n.split(',')[0]===2,'aprendeu na segunda vez',n);
await zera();r=await v(60,'(pr,m)=>(m==="turbo"?14:30)+30*pr*pr');ok(r.pr<=.75,'muito fraco: ainda baixa até o fim',r);
await p.evaluate(()=>{localStorage.setItem('dz_fraco','1');localStorage.setItem('dz_lento','0,0')});await p.reload();await p.waitForFunction(()=>window.mapa,null,{timeout:40000});r=await p.evaluate(()=>({m:document.querySelector('#grafico [aria-pressed=true]').dataset.g,pr:jogo.cena.pr}));ok(r.m==='leve'&&r.pr===1.25,'marca antiga de aparelho fraco não vale mais',r)}
console.log(ruim?'RUIM '+ruim:'tudo certo');await b.close();s.close()})().catch(e=>{console.log('PAROU',e.message.slice(0,400));process.exit(1)});
