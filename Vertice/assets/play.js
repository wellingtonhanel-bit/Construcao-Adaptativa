'use strict';
let sector=0,expanded=false,role=0,mode='lobby',game=null,quality=true,sound=true,assist=true,level=1,sensitivity=1;
let input={},keys={},last=0,acc=0,control=new Map(),audio=null,noise=null;
const ui=(id,s)=>{const e=$(id);if(e.textContent!==String(s))e.textContent=s};
const icons={
 settings:'M4 6h5m4 0h7M4 12h10m4 0h2M4 18h2m4 0h10M9 4h4v4H9zM14 10h4v4h-4zM6 16h4v4H6z',
 jump:'M4 13l8-9 8 9M12 5v14M4 20h4m8 0h4',
 scope:'M12 2v6m0 8v6M2 12h6m8 0h6M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 fire:'M5 17l-2 4 4-2 12-12 1-4-4 1zM5 17l2 2M14 6l4 4M8 14l3 3',
 reload:'M5 7a8 8 0 1 1-1 8M5 3v5h5',
 skill0:'M3 6l9-3 9 3v9l-9 6-9-6zM12 3v18M3 11l9 4 9-4',
 skill1:'M3 4l9 8-9 8m9-16 9 8-9 8',
 skill2:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'
};
function icon(id,k=id){
 if($(id).dataset.icon===k)return;
 $(id).dataset.icon=k;
 $(id).innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
}
for(const k of ['settings','fire','jump','scope','reload'])icon(k);
function pick(i){
 role=i;document.querySelectorAll('#roles button').forEach(b=>b.classList.toggle('chosen',+b.dataset.i===i));
 ui('desc',skills[i].desc)
}
for(const b of document.querySelectorAll('#roles button'))b.onclick=()=>pick(+b.dataset.i);
pick(0);
function unlock(){
 try{
  if(!audio){
   audio=new AudioContext();
   noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.26),audio.sampleRate);
   const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  if(audio.state==='suspended')audio.resume()
 }catch(e){}
}
function sfx(name){
 if(!sound||!audio||audio.state!=='running')return;
 const t=audio.currentTime;
 function tone(f,end,d,vol,type='sine'){
  const a=audio.createGain(),o=audio.createOscillator();o.type=type;
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d);
  a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(a);a.connect(audio.destination);o.start(t);o.stop(t+d)
 }
 if(name==='shot'||name==='near'||name==='hurt'){
  const v=name==='near' ? .044:.21,b=audio.createBufferSource(),f=audio.createBiquadFilter(),a=audio.createGain();
  b.buffer=noise;f.frequency.value=name==='shot'?4900:1300;
  a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0001,t+.21);
  b.connect(f);f.connect(a);a.connect(audio.destination);b.start();tone(170,42,.17,v)
 }else if(name==='kill'||name==='won'){tone(520,1060,.32,.09);tone(660,1560,.44,.06)}
 else if(name==='lost')tone(240,58,.6,.11);
 else if(name==='land')tone(125,48,.18,.18);
 else if(name==='reload')tone(780,280,.085,.04,'triangle');
 else tone(320,890,.2,.075,'triangle')
}
function reset(){
 expanded=false;$('mini').classList.remove('big');
 input={};keys={};control.clear();$('thumb').style.transform='none';
 for(const b of document.querySelectorAll('.held'))b.classList.remove('held')
}
$('drop').onclick=()=>{sector=(sector+1)%4;ui('drop','⌖　POUSO • '+['SUL','OESTE','NORTE','LESTE'][sector]+'　›')};
$('mini').onclick=()=>{expanded=!expanded;$('mini').classList.toggle('big',expanded)};
function begin(){
 reset();unlock();game=match(Math.floor(Math.random()*2147483647),99,role,level,sector);
 game.assist=assist;mode='play';last=acc=0;
 $('lobby').hidden=true;$('modal').hidden=true;$('hud').hidden=false;
 sfx('skill');syncHUD()
}
function options(){
 ui('assist','Ajuda de mira · '+(assist?'Sim':'Não'));ui('sound','Som · '+(sound?'Sim':'Não'));
 ui('quality','Gráficos · '+(quality?'Alto':'Leve'));ui('difficulty','Bots · '+['Fácil','Normal','Difícil'][level]);
 ui('sensitivity','Sensibilidade · '+['Baixa','Média','Alta'][sensitivity])
}
$('assist').onclick=()=>{assist=!assist;if(game)game.assist=assist;options()};
$('sound').onclick=()=>{sound=!sound;unlock();sfx('loot');options()};
$('quality').onclick=()=>{quality=!quality;options()};
$('sensitivity').onclick=()=>{sensitivity=(sensitivity+1)%3;options()};
$('difficulty').onclick=()=>{level=(level+1)%3;if(game)game.level=level;options()};
function panel(state){
 reset();mode=state;
 $('hud').hidden=true;$('modal').hidden=false;
 const over=state==='over';
 $('options').hidden=over;$('summary').hidden=!over;
 $('back').hidden=state==='settings';
 if(over){
  const won=game.result==='won';sfx(game.result);
  ui('title',won?'VITÓRIA':'#'+(game.alive+1)+'  /  100');
  ui('summary',(won?'Último sobrevivente':game.killer<0?'Fora da zona':'Eliminado pelo bot '+game.killer)+'   •   '+game.p.kills+' abates   •   '+format(game.time));
  ui('resume','JOGAR DE NOVO')
 }else{
  options();ui('title',state==='settings'?'AJUSTES':'PAUSA');ui('resume',state==='settings'?'VOLTAR':'CONTINUAR')
 }
}
function pause(){if(mode==='play')panel('paused')}
function lobby(){
 mode='lobby';game=null;reset();$('hud').hidden=true;$('modal').hidden=true;$('lobby').hidden=false
}
$('play').onclick=begin;$('pause').onclick=pause;$('settings').onclick=()=>panel('settings');$('back').onclick=lobby;
$('resume').onclick=()=>{
 if(mode==='over')return begin();
 if(mode==='settings')return lobby();
 unlock();$('modal').hidden=true;$('hud').hidden=false;mode='play';last=acc=0
};
function move(e){
 const d=control.get(e.pointerId);if(!d||mode!=='play')return;
 if(d.act==='move'){
  const b=$('stick').getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
  const r=b.width*.37,L=max(r,hypot(x,y));
  input.x=x/L;input.y=-y/L;
  $('thumb').style.transform='translate('+input.x*r+'px,'+(-input.y*r)+'px)'
 }else if(d.act==='look'||d.act==='fire'){
  const p=game.p,rate=[1.43,2.15,3.17][sensitivity]*(input.scope ? .56:1)/innerHeight;
  p.angle=wrap(p.angle+(e.clientX-d.x)*rate);
  p.pitch=clamp(p.pitch+(e.clientY-d.y)*rate,-.81,1.21);
  d.x=e.clientX;d.y=e.clientY
 }
}
function down(e){
 if(mode!=='play')return;
 const el=e.target.closest('[data-act],#stick,canvas');if(!el||el.id==="mini")return;
 e.preventDefault();el.setPointerCapture(e.pointerId);
 const act=el.dataset.act||(el.id==='stick'?'move':e.pointerType==='mouse'&&e.button===2?'fire':'look');
 control.set(e.pointerId,{act,x:e.clientX,y:e.clientY,el});
 if(act==='scope')input.scope=!input.scope;
 else if(act!=='look'&&act!=='move'){input[act]=true;el.classList.add('held');if(act==='fire')input.tap=true}
 move(e)
}
function release(e){
 const d=control.get(e.pointerId);if(!d)return;
 d.el.classList.remove('held');control.delete(e.pointerId);
 if(d.act==='move'){input.x=input.y=0;$('thumb').style.transform='none'}
 if(d.act==='fire'||d.act==='fast')input[d.act]=false
}
document.addEventListener('pointerdown',down);document.addEventListener('pointermove',move);
for(const ev of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(ev,release);
window.oncontextmenu=e=>e.preventDefault();
window.onkeydown=e=>{
 if(mode!=='play'||e.repeat)return;keys[e.code]=true;
 if(e.code==='Escape')pause();
 if(e.code==='Space')input.jump=true;
 if(e.code==='KeyE')input.skill=true;
 if(e.code==='KeyR')input.reload=true;
 if(e.code==='KeyQ')input.swap=true;
 if(e.code==='KeyF')input.scope=!input.scope
};
window.onkeyup=e=>keys[e.code]=false;
window.onblur=pause;document.onvisibilitychange=()=>{if(document.hidden)pause()};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
function format(s){return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')}
const radar=$('mini').getContext('2d');
function minimap(){
 const c=radar,p=game.p;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,256,256);c.save();c.translate(128,128);
 function ring(x,y,r,fill,stroke){
  c.beginPath();c.arc(x,y,r,0,TAU);
  if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.stroke()}
 }
 if(expanded)c.scale(.52,.52);else{c.rotate(-p.angle);c.scale(1.55,1.55);c.translate(-p.x,-p.z)}
 ring(0,0,233,'#526856');ring(0,0,game.zone.r,'#2f929755','#89ecff');
 c.strokeStyle='#b5c7bd66';c.lineWidth=3;
 for(let i=0;i<4;i++){
  c.beginPath();c.moveTo(sin(i*PI/4)*206,cos(i*PI/4)*206);c.lineTo(-sin(i*PI/4)*206,-cos(i*PI/4)*206);c.stroke()
 }
 for(const b of game.objects){
  c.fillStyle='#dce4db';c.fillRect(b.x-b.w,b.z-b.d,b.w*2,b.d*2)
 }
 for(const b of game.loot)if(dist(b,p)<60)ring(b.x,b.z,1.5,['#ff9993','#66e8ff','#ecacff'][b.kind]);
 for(const u of game.units)if(u.hp&&u.id&&dist(u,p)<60&&(u.flash>0||u.burst>.06||dist(u,p)<13))ring(u.x,u.z,3.1,'#ff592b','#4d2025');
 c.restore();c.save();
 if(expanded){
  c.fillStyle='white';c.textAlign='center';c.font='bold 8px Arial';
  for(const [name,x,y] of [['NORTE',128,29],['LESTE',223,128],['SUL',128,231],['OESTE',30,128],['NÚCLEO',128,129]])c.fillText(name,x,y);
  c.translate(128+p.x*.52,128+p.z*.52);c.rotate(p.angle);c.scale(.54,.54);c.translate(-128,-128)
 }
 c.fillStyle='#78ffe3';c.beginPath();c.moveTo(128,110);c.lineTo(141,144);c.lineTo(128,138);c.lineTo(115,144);c.fill();c.restore();if(expanded)return;
 const len=hypot(p.x,p.z);
 if(len>game.zone.r-10){const a=atan2(-p.x,p.z)-p.angle;ring(128+108*sin(a),128-108*cos(a),8,'#fff')}
}
function syncHUD(){
 const g=game,p=g.p,out=hypot(p.x,p.z)>g.zone.r;
 $('flight').hidden=!p.air;$('ground').hidden=p.air;$('cross').hidden=p.air;
 ui('alt','PLANADOR　'+Math.ceil(p.y)+' m');
 ui('alive',g.alive);ui('kills',p.kills);ui('zone',(g.zone.shrinking?'FECHA ':'ZONA ')+format(Math.ceil(g.zone.next)));
 const deg=(Math.round(p.angle*180/PI)+360)%360;
 ui('heading',['N','NE','L','SE','S','SO','O','NO'][Math.round(deg/45)%8]+'　'+deg+'°');
 $('warn').hidden=!out;ui('warn','FORA DA ZONA　·　Siga o ponto branco');
 $('toast').hidden=g.time>=g.until;ui('toast',g.notify);
 $('hurt').style.opacity=out ? .7:p.pain*5;
 $('arc').hidden=!g.incoming;$('arc').style.transform='translate(-50%,-50%) rotate('+(g.hitSide-p.angle)+'rad)';
 $('marker').hidden=!p.hit&&!p.frags;ui('marker',p.frags?'✦':'×');
 $('hp').style.width=p.hp+'%';$('shield').style.width=p.shield/75*100+'%';
 ui('values','✚ '+Math.ceil(p.hp)+'　　 ◈ '+p.shield);
 ui('weapon',guns[p.gun].name+'  '+['','I','II','III'][p.tier]+' ⇄');
 ui('ammo',p.load>0?p.load.toFixed(1)+' s':p.ammo[p.gun]+' / '+guns[p.gun].size);
 $('scope').classList.toggle('on',!!p.scope);
 if(p.cd>0){$('skill').dataset.icon='';ui('skill',Math.ceil(p.cd)+'s')}else icon('skill','skill'+role);
 $('jump').style.color=p.jet?'#9cb1c3':'#fff';
 minimap()
}
let lastHUD=-200;
function frame(ms){
 if(mode==='play'){
  acc+=last?clamp((ms-last)/1000,0,.15):0;last=ms;
  while(acc>=1/60&&!game.result){
   const v={...input,x:(input.x||0)+Number(!!keys.KeyD)-Number(!!keys.KeyA),y:(input.y||0)+Number(!!keys.KeyW)-Number(!!keys.KeyS),fire:input.fire||input.tap||keys.KeyG};
   tick(game,v,1/60);acc-=1/60;
   input.tap=input.jump=input.skill=input.reload=input.swap=false
  }
  for(const ev of new Set(game.events))sfx(ev);game.events.length=0;
  if(ms-lastHUD>46){syncHUD();lastHUD=ms}
  render(ms);
  if(game.result)panel('over')
 }else if(mode==='lobby')render(ms);
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
