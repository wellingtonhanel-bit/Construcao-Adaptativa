'use strict';
const fs=require('fs'),assert=require('assert');
const sim=fs.readFileSync('assets/simulation.js','utf8');
function run(){
 let tests=0;
 function ok(v,msg){assert(v,msg);tests++}
 function base(){
  const g=match(273,1);g.p.air=false;g.p.y=0;g.p.x=g.p.z=0;g.p.pitch=0;
  const b=g.units[1];b.x=0;b.z=-8;b.hp=100;b.shield=0;
  return g
 }
 for(let i=0;i<4;i++){
  const sector=match(182,99,0,1,i);
  for(let k=0;k<275;k++)tick(sector,{},1/60);
  ok(!sector.p.air&&abs(hypot(sector.p.x,sector.p.z)-107.5)<.4,'pouso '+i)
 }
 let g=match(179);
 ok(g.units.length===100&&g.alive===100,'participantes');
 ok(g.units.every(u=>!blocked(g,u.x,u.z)),'pontos iniciais');
 ok(new Set(g.units.map(a=>a.x+','+a.z)).size===100,'sobreposição');
 for(let i=0;i<280;i++)tick(g,{},1/60);
 ok(!g.p.air&&g.p.y===0,'planador');
 ok(zone(30).r===230&&zone(80).r===150&&zone(295).r===0,'zona');
 g=base();
 for(let i=0;i<60;i++)tick(g,{x:1,y:1},1/60);
 ok(abs(hypot(g.p.x,g.p.z)-6)<.001,'velocidade diagonal');
 g=base();let high=0;
 for(let i=0;i<65;i++){tick(g,{jump:i===0},1/60);high=max(high,g.p.y)}
 ok(abs(high-1.4)<.005&&g.p.y===0,'salto');
 tick(g,{jump:true},1/60);tick(g,{jump:true},1/60);ok(g.p.jet===5,'impulso');
 g=base();ability(g,g.p);ok(g.walls.length===1&&!visible(g,g.p,g.units[1]),'barreira');
 shoot(g,g.p);ok(g.units[1].hp===100&&g.p.ammo[0]===27,'impacto bloqueado');
 reload(g,g.p);for(let i=0;i<100;i++)tick(g,{},1/60);
 ok(g.p.ammo[0]===28&&!g.p.load,'recarga');
 g.units[1].ready=40;for(let i=0;i<470;i++)tick(g,{},1/60);
 ok(!g.walls.length,'expiração');
 g=base();g.skill=1;ability(g,g.p);ok(g.p.z< -10&&g.p.cd===8,'avanço');
 g=base();g.skill=2;g.p.hp=40;ability(g,g.p);ok(g.p.hp===80&&g.p.shield===65,'reparo');
 g=base();g.loot=[{x:0,z:0,kind:2}];tick(g,{},1/60);ok(g.p.tier===1,'coleta');
 g=base();g.p.pitch=.08;
 for(let n=0;n<15&&!g.result;n++){g.p.burst=0;shoot(g,g.p)}
 ok(g.result==='won'&&g.alive===1&&g.p.kills===1,'vitória');
 g=base();damage(g,g.p,200,g.units[1]);ok(g.result==='lost'&&g.killer===1,'derrota');
 for(let seed of [781,140,2027]){
  g=match(seed);g.p.id=300;g.p.y=0;g.p.air=false;
  for(let i=0;i<310*60&&!g.result;i++){tick(g,{},1/60);g.events.length=0}
  ok(g.result&&g.alive===1,'fim da partida');
  ok(g.units.filter(a=>a.hp>0).length===1&&g.units.every(a=>Number.isFinite(a.x+a.z+a.hp+a.y)),'estado final');
  console.log('100 agentes em',g.time.toFixed(2),'s de jogo; eliminações:',g.units.reduce((s,a)=>s+a.kills,0))
 }
 console.log(tests+' verificações aprovadas')
}
new Function('assert',sim+'\n('+run.toString()+')()')(assert);
