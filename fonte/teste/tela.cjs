// abre o site num celular emulado e fotografa
const {devices}=require('playwright'),{servir,abrir}=require('./foto.cjs');const S=process.argv[2];
(async()=>{const s=await servir(),u=`http://localhost:${s.address().port}/site/index.html`;
for(const [nome,op] of [['retrato',devices['iPhone 13']],['paisagem',devices['iPhone 13 landscape']]]){const{b,p}=await abrir(390,844,{...op,deviceScaleFactor:1,ignoreHTTPSErrors:true});await p.goto(u);await p.waitForFunction(()=>window.jogo,null,{timeout:90000});await p.waitForTimeout(1500);await p.screenshot({path:`${S}/t_${nome}1.png`});
await p.waitForTimeout(500);await p.tap('#bArma');await p.waitForTimeout(1800);await p.tap('#bMira');await p.waitForTimeout(900);await p.screenshot({path:`${S}/t_${nome}2.png`});console.log(nome,await p.evaluate(()=>({agora:document.querySelector('.agora')?.textContent,arma:jogo.B.atual,rola:document.documentElement.scrollWidth-innerWidth})));await b.close()}
s.close()})()
