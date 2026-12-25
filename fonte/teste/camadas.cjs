// quanto custa cada camada do desenho, tamanho e triângulos de cada uma
const {servir,abrir}=require('./foto.cjs');
(async()=>{const s=await servir(),{b,p}=await abrir(390,844,{ignoreHTTPSErrors:true});await p.goto(`http://localhost:${s.address().port}/mapa/index.html`);await p.waitForFunction(()=>window.mapa,null,{timeout:40000});await p.waitForTimeout(1500);
console.log(await p.evaluate(async()=>{window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,300));const {B,cena:c}=jogo,g=c.r.getContext(),px=new Uint8Array(4),sai=[];for(let i=0;i<60;i++)c.seguir(B.pos,.93,1/60,null);
const R=()=>{c.r.render(c.s,c.cam);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)},mede=()=>{R();const v=[];for(let i=0;i<5;i++){const t=performance.now();R();v.push(performance.now()-t)}return v.sort((a,b)=>a-b)[2].toFixed(0)+' ms'};
sai.push('pr '+c.pr+' canvas '+c.r.domElement.width+'x'+c.r.domElement.height+' tudo '+mede()+' calls '+c.r.info.render.calls+' tri '+c.r.info.render.triangles);
const L=[];c.s.traverse(o=>{if(o.isMesh&&o.visible)L.push(o)});L.sort((a,b)=>(b.geometry.index?.count||b.geometry.attributes.position.count)-(a.geometry.index?.count||a.geometry.attributes.position.count));
for(const o of L.slice(0,11)){const n=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);const at=Object.entries(o.geometry.attributes).map(([k,a])=>k+':'+a.array.constructor.name.replace('Array','')+a.itemSize).join(' ');o.visible=false;sai.push(`sem ${o.type} ${o.material.type} tri ${n|0} sombra ${o.castShadow?1:0}/${o.receiveShadow?1:0}: ${mede()}  ${at}`);o.visible=true}
c.r.shadowMap.enabled=true;c.r.shadowMap.autoUpdate=false;sai.push('sem refazer sombra: '+mede());return sai.join('\n')}));await b.close();s.close()})()
