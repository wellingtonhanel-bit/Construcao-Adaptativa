'use strict';
// Vértice — regras locais de Atol Aurora. Unidades em metros e segundos.
const PI=Math.PI,TAU=2*PI,{sin,cos,sqrt,abs,min,max,hypot,atan2}=Math;
const clamp=(n,a,b)=>min(b,max(a,n)), dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const wrap=a=>atan2(sin(a),cos(a));
function rng(seed){let s=seed>>>0||71;return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
const guns=[
 {name:'ARCO',size:28,delay:.127,damage:19,spread:.012,range:84,reload:1.48,pellets:1},
 {name:'TORÓ',size:6,delay:.72,damage:17,spread:.085,range:28,reload:1.86,pellets:8},
 {name:'FAÍSCA',size:36,delay:.088,damage:13,spread:.023,range:56,reload:1.34,pellets:1}
];
const skills=[{name:'Bastião',use:'Barreira',desc:'Erga uma parede à sua frente por 9 s.',cd:14},
 {name:'Vetor',use:'Avanço',desc:'Avance até 11 m na direção da mira.',cd:8},
 {name:'Pulso',use:'Reparo',desc:'Restaure até 40 de vida e 30 de escudo.',cd:19}];
const phases=[[0,230],[30,230],[80,150],[100,150],[151,83],[168,83],[205,40],[215,40],[250,15],[267,7],[295,0]];
function zone(t){
 for(let i=1;i<phases.length;i++){
  const [end,r]=phases[i],[start,from]=phases[i-1];
  if(t<end)return {r:from+(r-from)*(t-start)/(end-start),shrinking:from!==r,next:end-t}
 }
 return {r:0,shrinking:true,next:0}
}
function unit(id,x,z){
 return {id,x,z,y:0,vy:0,angle:0,pitch:0,hp:100,shield:35,kills:0,gun:0,ammo:[28,6,36],tier:0,burst:0,load:0,flash:0,step:0,pace:0,jet:0,cd:0,air:false,think:0,target:null,strafe:id%2?1:-1,mood:0,pain:0,hit:0,frags:0,heal:0}
}
function wall(x,z,w,d,h,type,paint=0){return {x,z,w:w/2,d:d/2,h,type,paint,ttl:Infinity}}
function makeMap(){
 const list=[],r=rng(191);
 function put(...a){list.push(wall(...a))}
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const X=35*sx,Z=35*sz,t=sx===sz?1:0;
  put(X,Z,15,9,6,'hangar',t);
  put(X+sx*13,Z-sz*6,5,5,9,'tower',1-t);
  put(X-sx*8,Z+sz*12,9,4,3,'hangar',1-t);
  put(X-sx*14,Z-sz*7,3,3,2.65,'case',t);
  put(X,Z+sz*9,3,3,2.65,'case',1-t);
  put(65*sx,20*sz,8,16,5,'hangar',t);
  put(66*sx,33*sz,4,4,4,'case',t);
  put(18*sx,68*sz,13,7,4,'hangar',1-t);
  put(6*sx,12*sz,3.3,2.4,2.4,'case',t);
  put(12*sx,6*sz,2.8,2.8,7,'tower',t);
 }
 for(let i=0;i<49;i++){
  let a=i*2.4,rad=50+r()*54,x=cos(a)*rad,z=sin(a)*rad;
  if(abs(x)<7||abs(z)<5||list.some(o=>abs(x-o.x)<o.w+5&&abs(z-o.z)<o.d+5))continue;
  if(i%3===1)put(x,z,3.3,3.3,2.3,'stone');
  else put(x,z,.8,.8,5.4,'tree',i%2)
 }
 return list
}
const map=makeMap();
for(const b of map){b.x*=1.65;b.z*=1.65}
for(let i=0;i<16;i++){
 const a=i*TAU/16+.12,x=sin(a)*191,z=cos(a)*191;
 map.push(wall(x,z,13,8,5,'hangar',i%2),wall(x+9,z+10,4,4,3,'case',1-i%2),wall(x-11,z-8,.9,.9,6,'tree',i%2))
}
for(let i=0;i<12;i++){
 const a=i*TAU/12+.24;
 map.push(wall(sin(a)*40,cos(a)*40,3.6,3.6,2.7,i%2?'case':'stone',0))
}
const LIMIT=233;
const sectors=new Map();
for(const b of map){
 for(let i=Math.floor((b.x-b.w-2)/16);i<=Math.floor((b.x+b.w+2)/16);i++)
 for(let j=Math.floor((b.z-b.d-2)/16);j<=Math.floor((b.z+b.d+2)/16);j++){
  const key=i*100+j;if(!sectors.has(key))sectors.set(key,[]);sectors.get(key).push(b)
 }
}
const empty=[];

function blocked(g,x,z,y=0,pad=.37){
 if(x*x+z*z>LIMIT*LIMIT)return true;
 for(const b of sectors.get(Math.floor(x/16)*100+Math.floor(z/16))||empty)if(y<b.h&&abs(x-b.x)<b.w+pad&&abs(z-b.z)<b.d+pad)return true;
 for(const b of g.walls)if(y<b.h&&abs(x-b.x)<b.w+pad&&abs(z-b.z)<b.d+pad)return true;
 return false
}
// Distance along a ray to the first rectangular obstacle.
function trace(g,x,y,z,dx,dy,dz,limit,pad=0){
 const ix=1/(dx||1e-8),iy=1/(dy||1e-8),iz=1/(dz||1e-8);
 for(const b of g.objects){
  const ax=(b.x-b.w-pad-x)*ix,bx=(b.x+b.w+pad-x)*ix;
  const az=(b.z-b.d-pad-z)*iz,bz=(b.z+b.d+pad-z)*iz;
  let t=max(0,min(ax,bx),min(az,bz));
  if(t>=limit||t>min(max(ax,bx),max(az,bz)))continue;
  const ay=-y*iy,by=(b.h+pad-y)*iy;
  t=max(t,min(ay,by));
  if(t<=min(max(ax,bx),max(az,bz),max(ay,by)))limit=min(limit,t)
 }
 return limit
}
function match(seed=48,count=99,skill=0,level=1,sector=0){
 const rand=rng(seed),p=unit(0,-Math.round(sin(sector*PI/2))*143,Math.round(cos(sector*PI/2))*143);p.angle=sector*PI/2;
 const g={p,units:[p],time:0,rand,level,skill,objects:map.slice(),walls:[],frame:0,loot:[],effects:[],events:[],result:'',zone:zone(0),alive:count+1,assist:true,killer:-1,notify:'',until:0,incoming:0,hitSide:0,shake:0};
 p.y=24;p.air=true;p.pitch=.27;
 function spot(radius,space){
  for(let i=0;i<200;i++){
   const a=rand()*TAU,d=radius*(.28+rand()*.72);
   let v={x:d*sin(a),z:d*cos(a)};
   if(!blocked(g,v.x,v.z,0,1.7)&&g.units.every(u=>dist(v,u)>space))return v
  }
  return {x:2,z:-16}
 }
 for(let i=1;i<=count;i++){
  const v=spot(216,20),u=unit(i,v.x,v.z);
  u.angle=rand()*TAU;u.gun=i%4===0?2:0;u.ready=6+rand()*28;u.think=rand()*.6;u.mood=rand()*3;g.units.push(u)
 }
 for(let i=0;i<168;i++){const v=spot(218,1.5);g.loot.push({...v,kind:i%3})}
 for(const z of [106,74,47,29,4,-20])for(const s of [-1,1]){g.loot.push({x:0,z:z*s,kind:z===106?2:1});g.loot.push({x:z*s,z:0,kind:z===106?2:1})}
 return g
}
function say(g,msg){g.notify=msg;g.until=g.time+1.65}
function walk(g,u,vx,vz,dt){
 const x=u.x,z=u.z;
 if(!blocked(g,x+vx*dt,z,u.y))u.x+=vx*dt;
 if(!blocked(g,u.x,z+vz*dt,u.y))u.z+=vz*dt;
 const d=hypot(u.x-x,u.z-z);u.step+=d*2.55;
 u.pace+=(min(1,d/(dt*4))-u.pace)*min(1,14*dt);
 return d
}
function camera(g){
 const p=g.p,sa=sin(p.angle),ca=cos(p.angle),sp=sin(p.pitch),cp=cos(p.pitch);
 const dx=sa*cp,dy=-sp,dz=-ca*cp,shoulder=p.air?0:p.scope ? .34:.68;
 const arm=p.air?6:p.scope?1.72:3.74;
 const ax=ca*shoulder-dx*arm,ay=-dy*arm+.2,az=sa*shoulder-dz*arm,L=hypot(ax,ay,az);
 const k=clamp((trace(g,p.x,p.y+1.54,p.z,ax/L,ay/L,az/L,L,.12)-.12)/L,0,1);
 return {x:p.x+ax*k,y:p.y+1.54+ay*k,z:p.z+az*k,dx,dy,dz,yaw:p.angle,pitch:p.pitch,fov:p.scope?2.82:1.56,arm:k*arm}
}
function ability(g,u){
 if(u.cd>0||u.air)return;
 const i=u.id?u.id%3:g.skill;
 if(i===0){
  const a=u.angle,x=Math.round((u.x+sin(a)*3)/2)*2,z=Math.round((u.z-cos(a)*3)/2)*2;
  const wide=abs(cos(a))>abs(sin(a));
  const b=wall(x,z,wide?4:.34,wide ? .34:4,2.4,'shield',u.id?1:0);
  if(hypot(x,z)>LIMIT||g.objects.some(o=>abs(o.x-x)<o.w+b.w&&abs(o.z-z)<o.d+b.d)||g.units.some(o=>o.hp>0&&abs(o.x-x)<b.w+.42&&abs(o.z-z)<b.d+.42)){
    if(!u.id)say(g,'Sem espaço para a barreira');return
  }
  b.ttl=9;g.objects.push(b);g.walls.push(b)
 }else if(i===1){
  const from={x:u.x,y:u.y+.9,z:u.z};
  for(let j=0;j<44;j++)if(walk(g,u,sin(u.angle)*15,-cos(u.angle)*15,1/60)<.01)break;
  g.effects.push({a:from,b:{x:u.x,y:u.y+.9,z:u.z},ttl:.23,c:0x70ffe8})
 }else{
  if(u.hp===100&&u.shield>=75){if(!u.id)say(g,'Proteção completa');return}
  u.hp=min(100,u.hp+40);u.shield=min(75,u.shield+30);u.heal=.5
 }
 u.cd=skills[i].cd;if(!u.id)g.events.push('skill')
}
function damage(g,u,n,from){
 if(u.hp<=0)return;
 if(from){
  if(u.shield>0){const s=min(n,u.shield);u.shield-=s;n-=s}
  if(!from.id)from.hit=.15;
  if(!u.id){g.incoming=.75;g.hitSide=atan2(from.x-u.x,u.z-from.z);g.events.push('hurt')}
  if(u.id&&(!u.target||dist(u,from)<dist(u,u.target))){u.target=from;u.think=.42}
 }
 u.hp=max(0,u.hp-n);u.pain=.18;
 if(u.hp<=0){
  g.alive--;
  if(from){
   from.kills++;
   if(!from.id){say(g,'Eliminação  •  '+from.kills);g.events.push('kill');from.frags=.36}
  }
  if(!u.id){g.killer=from?from.id:-1;g.result='lost';return}
  g.loot.push({x:u.x,z:u.z,kind:u.id%3});
  if(g.alive===1)g.result='won'
 }
}
function reload(g,u){
 if(u.ammo[u.gun]<guns[u.gun].size&&!u.load){
  u.load=guns[u.gun].reload;if(!u.id)g.events.push('reload')
 }
}
function swap(u,i){if(!u.air){u.gun=i;u.load=0;u.burst=.14}}
function visible(g,u,v){
 return trace(g,u.x,u.y+1.36,u.z,v.x-u.x,v.y-u.y-.25,v.z-u.z,1)>=.999
}
function aim(g,cam,dot=.997){
 let target=null;
 for(const u of g.units){
  if(!u.id||!u.hp||u.y>8)continue;
  const vx=u.x-cam.x,vy=u.y+1.14-cam.y,vz=u.z-cam.z,d=hypot(vx,vy,vz);
  if(d>guns[g.p.gun].range+4)continue;
  const k=(vx*cam.dx+vy*cam.dy+vz*cam.dz)/d;
  if(k>dot&&visible(g,g.p,u)){dot=k;target=u}
 }
 return target
}
function shoot(g,u,target){
 if(u.air||u.load>0||u.burst>0)return;
 const gun=guns[u.gun];
 if(!u.ammo[u.gun]){reload(g,u);return}
 u.ammo[u.gun]--;u.burst=gun.delay;u.flash=.07;
 const x=u.x,y=u.y+1.38,z=u.z,rand=g.rand;
 let ax,ay,az;
 if(!u.id){
  const v=camera(g);
  let d=trace(g,v.x,v.y,v.z,v.dx,v.dy,v.dz,gun.range+v.arm);
  if(v.dy<0)d=min(d,-v.y/v.dy);
  const lock=g.assist?aim(g,v,u.scope ? .9985:.996):null;
  if(lock){
   ax=lock.x;ay=lock.y+1.13;az=lock.z;
   const head=v.y+v.dy*hypot(ax-v.x,ay-v.y,az-v.z);
   if(head>lock.y+1.53&&head<lock.y+1.97)ay=lock.y+1.7
  }else{
   for(const t of g.units)if(t.id&&t.hp){
    const depth=(t.x-v.x)*v.dx+(t.y+1-v.y)*v.dy+(t.z-v.z)*v.dz;
    if(depth>0&&depth<d&&hypot(v.x+v.dx*depth-t.x,v.z+v.dz*depth-t.z)<.5&&abs(v.y+v.dy*depth-t.y-1)<1)d=depth
   }
   ax=v.x+v.dx*d;ay=v.y+v.dy*d;az=v.z+v.dz*d
  }
  g.events.push('shot');g.shake=.05;u.pitch=max(-.82,u.pitch-(u.scope ? .003:.006))
 }else{
  if(!target)return;
  const spread=(g.level===0?2.2:g.level===1?1.48:1.05)*(.49+dist(u,target)*.021);
  ax=target.x+(rand()-.5)*spread*2;az=target.z+(rand()-.5)*spread*2;ay=target.y+1.09+(rand()-.5)*spread*1.8;
  u.burst*=g.level===0?4.8:g.level===1?3.3:2.2;
  if(dist(g.p,u)<38)g.events.push('near')
 }
 for(let j=0;j<gun.pellets;j++){
  const L=max(.01,hypot(ax-x,ay-y,az-z)),noise=()=>gun.spread*(rand()-.5)*L*(u.scope ? .48:1);
  let dx=ax-x+noise(),dy=ay-y+noise(),dz=az-z+noise(),D=max(.01,hypot(dx,dy,dz));
  dx/=D;dy/=D;dz/=D;
  let distance=trace(g,x,y,z,dx,dy,dz,gun.range);
  if(dy<0)distance=min(distance,-y/dy);
  let victim=null,head=false;
  for(const v of g.units){
   if(!v.hp||v===u)continue;
   const t=((v.x-x)*dx+(v.z-z)*dz)/max(.0001,dx*dx+dz*dz);
   if(t<0||t>=distance)continue;
   const h=y+t*dy-v.y;
   if(h>0&&h<1.98&&hypot(v.x-x-t*dx,v.z-z-t*dz)<(h>1.56 ? .34:.45)){
    victim=v;distance=t;head=h>1.56
   }
  }
  if(j<3)g.effects.push({a:{x:x+cos(u.angle)*.3,y:y-.04,z:z+sin(u.angle)*.3},b:{x:x+dx*distance,y:y+dy*distance,z:z+dz*distance},ttl:.072,c:u.id?0xff7239:0xffec8b});
  if(victim)damage(g,victim,Math.round(gun.damage*(head?1.6:1)*(1+u.tier*.1)*(u.id?(victim.id ? .34:.74):1)),u)
 }
 if(!u.ammo[u.gun])reload(g,u)
}

function robot(g,u,dt){
 const r=g.rand,far=dist(u,g.p)>85;
 u.think-=dt;u.mood-=dt;
 const outside=hypot(u.x,u.z)>g.zone.r-6;
 if(u.think<=0||u.target&&!u.target.hp){
  u.think=(far ? .48:.19)+r()*.21;u.target=null;
  let best=g.time<70?30:45;
  for(const v of g.units){
   if(v===u||!v.hp||v.air)continue;
   if(abs(v.x-u.x)>best||abs(v.z-u.z)>best)continue;
   const d=hypot(v.x-u.x,v.z-u.z);
   if(d<best&&visible(g,u,v)){u.target=v;best=d}
  }
 }
 if(u.mood<=0){
  u.mood=1.5+r()*2.2;u.strafe=r()>.5?1:-1;
  const a=r()*TAU,rad=(.23+r()*.55)*g.zone.r;
  u.tx=u.x*.72+sin(a)*rad*.28;u.tz=u.z*.72+cos(a)*rad*.28
 }
 const t=u.target;
 let dir=atan2(-u.x,u.z),speed=5.4;
 if(t&&t.hp){
  const d=dist(u,t);
  u.angle=atan2(t.x-u.x,u.z-t.z);
  if(!outside){
   dir=u.angle+(d<9?2.25:d<22?1.53:.36)*u.strafe;
   speed=d<22?2.25:4.2
  }
  if((g.time>(u.ready||6)||u.pain>0)&&d<guns[u.gun].range&&u.burst<=0&&visible(g,u,t))shoot(g,u,t);
  if(!far&&u.hp<74&&u.cd<=0&&u.pain>0)ability(g,u)
 }else{
  if(!outside&&u.tx!=null){dir=atan2(u.tx-u.x,u.z-u.tz);speed=3.35}
  u.angle=dir
 }
 if(u.avoid>0){dir=u.detour;u.avoid-=dt}
 const moved=walk(g,u,sin(dir)*speed,-cos(dir)*speed,dt);
 if(moved<.05*speed*dt){
  u.avoid=.8+r();u.detour=dir+u.strafe*(1.3+r()*.55);
  if(u.jet<=0){u.vy=11.8;u.jet=6}
 }
}
function tick(g,input,dt){
 if(g.result)return;
 g.frame++;g.time+=dt;g.zone=zone(g.time);
 const p=g.p;
 for(const k of ['shake','incoming'])g[k]=max(0,g[k]-dt);
 for(let i=g.effects.length-1;i>=0;i--)if((g.effects[i].ttl-=dt)<=0)g.effects.splice(i,1);
 for(let i=g.walls.length-1;i>=0;i--){
  const b=g.walls[i];
  if((b.ttl-=dt)<=0){g.walls.splice(i,1);g.objects.splice(g.objects.indexOf(b),1)}
 }
 for(const u of g.units){
  if(!u.hp)continue;
  let h=dt;
  if(u.id){
   u.acc=(u.acc||0)+dt;
   const skip=(abs(u.x-p.x)>80||abs(u.z-p.z)>80)?6:2;
   if((g.frame+u.id)%skip&&u.acc<.12)continue;
   h=u.acc;u.acc=0
  }
  for(const k of ['burst','flash','jet','cd','pain','hit','frags','heal'])if(u[k]>0)u[k]=max(0,u[k]-h);
  if(u.load>0&&(u.load=max(0,u.load-h))===0)u.ammo[u.gun]=guns[u.gun].size;
  if(hypot(u.x,u.z)>g.zone.r||g.zone.r===0){
   damage(g,u,(g.zone.r>15?5:g.zone.r>0?12:32)*h,null);
   if(g.result)return;
   if(!u.hp)continue
  }
  if(!u.id){
   let x=input.x||0,y=input.y||0;
   const l=max(1,hypot(x,y)),sa=sin(p.angle),ca=cos(p.angle);
   p.scope=!!input.scope&&!p.air;
   if(p.air){
    p.y=max(0,p.y-dt*(input.fast?12:5.4));
    const f=8+y*5;
    walk(g,p,(sa*f+ca*x*8),(sa*x*8-ca*f),dt);
    if(blocked(g,p.x,p.z,p.y)){for(const b of g.objects)if(abs(p.x-b.x)<b.w+.37&&abs(p.z-b.z)<b.d+.37)p.y=max(p.y,b.h);p.air=false;p.pitch=.115}
    if(p.y===0){p.air=false;p.pitch=.115;say(g,'Pouso concluído');g.events.push('land')}
   }else{
    if(input.jump){
     if(p.y===0||(!p.vy&&blocked(g,p.x,p.z,p.y-.01)))p.vy=Math.sqrt(56);
     else if(!p.jet){p.vy=10.2;p.jet=5;g.events.push('skill')}
    }
    if(input.skill)ability(g,p);
    if(input.reload)reload(g,p);
    if(input.swap)swap(p,(p.gun+1)%guns.length);
    const vel=(p.scope?3.65:6)/l;
    walk(g,p,(ca*x+sa*y)*vel,(sa*x-ca*y)*vel,dt);
    if(input.fire)shoot(g,p,null)
   }
  }else robot(g,u,h);
  if(g.result)return;
  if(!u.air&&(u.y>0||u.vy)){
   const prev=u.y;
   u.y=max(0,prev+u.vy*h-10*h*h);u.vy-=20*h;
   if(u.vy<0&&blocked(g,u.x,u.z,u.y)){
    let top=0;
    for(const b of g.objects)if(abs(u.x-b.x)<b.w+.37&&abs(u.z-b.z)<b.d+.37)top=max(top,b.h);
    if(u.y<top){u.y=top;u.vy=0}
   }
   if(u.y<=0)u.vy=0
  }
  if(u.y<1.6&&(!u.id||(g.frame+u.id)%12===0)){
   for(let i=g.loot.length-1;i>=0;i--){
    const b=g.loot[i];
    if(abs(u.x-b.x)>1.65||abs(u.z-b.z)>1.65||dist(b,u)>1.65)continue;
    if(b.kind===0&&u.hp<100)u.hp=min(100,u.hp+40);
    else if(b.kind===1&&u.shield<75)u.shield=min(75,u.shield+35);
    else if(b.kind===2&&u.tier<3)u.tier++;
    else continue;
    if(!u.id){say(g,['Kit médico','Escudo reforçado','Arsenal +10%'][b.kind]);g.events.push('loot')}
    g.loot.splice(i,1)
   }
  }
 }
}
