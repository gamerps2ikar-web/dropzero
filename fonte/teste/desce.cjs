// varre o mapa: onde a câmera abaixa ou a mira aponta para baixo sem motivo? <cena.js> <mapa.js> opcionais (versão antiga)
const {servir,abrir}=require('./foto.cjs'),fs=require('fs'),[,,A,M]=process.argv;
(async()=>{const s=await servir(),{b,p}=await abrir(390,664,{ignoreHTTPSErrors:true});for(const[n,f]of[['cena',A],['mapa',M]])if(f)await p.route(`**/js/${n}.js`,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f,'utf8')}));
await p.goto(`http://localhost:${s.address().port}/mapa/index.html`);await p.waitForFunction(()=>window.mapa,null,{timeout:40000});
console.log(await p.evaluate(()=>{window.requestAnimationFrame=()=>0;const c=jogo.cena,W=c.mundo,f=new THREE.Vector3(),P=new THREE.Vector3(),L=[];let n=0;c.ombro=1;
const mede=(x,z,y,g)=>{c.giroY=g;c.giroX=.09;P.set(x,y,z);for(let i=0;i<30;i++)c.seguir(P,y+.93,1/20,null);c.cam.getWorldDirection(f);return[Math.asin(f.y)*57.3,c.cam.position.y-y]};
const livre=mede(0,-28,0,Math.PI);
for(let x=-30;x<=30;x+=1.5)for(let z=-30;z<=30;z+=1.5){const o={nx:0,nz:0},q={x,z};if(W.bater(q,.3,1.74,.27,o)&&Math.hypot(q.x-x,q.z-z)>.7)continue;if(W.chao(q.x,q.z,.3,.2)>.3)continue;if(W.teto(q.x,q.z,.9,1.6)<4)continue; // embaixo ou na beira de telhado é normal
let esc=false;for(const s of W.S)if(s.de!==undefined&&q.x>s.x0-6&&q.x<s.x1+6&&q.z>s.z0-6&&q.z<s.z1+6)esc=true;if(esc)continue;for(let k=0;k<4;k++){n++;const r=mede(q.x,q.z,0,k*Math.PI/2+.3),dp=livre[0]-r[0],dy=livre[1]-r[1];if(dp>4||dy>.45)L.push([Math.max(dp,dy*10),q.x,q.z,dp,dy])}}
L.sort((a,b)=>b[0]-a[0]);const car=[];for(const [x,z,g] of [[9.6,-19.6,0],[9.6,-22.4,Math.PI],[9.6,-19.6,Math.PI],[12.5,-21,-Math.PI/2],[6.7,-21,Math.PI/2],[10,-19.6,.8]]){const r=mede(x,z,0,g);car.push(`${(livre[0]-r[0]).toFixed(0)}°/${((livre[1]-r[1])*100).toFixed(0)}cm`)}
return `no carro (quanto a mira aponta para baixo / a câmera desce): ${car.join('  ')}\nno mapa: ${L.length} de ${n} posições com problema. Piores: ${L.slice(0,7).map(l=>`(${l[1].toFixed(0)},${l[2].toFixed(0)}) ${l[3].toFixed(0)}° ${(l[4]*100).toFixed(0)}cm`).join('  ')}`}));await b.close();s.close()})()
