'use strict';
const $=id=>document.getElementById(id),canvas=$('scene'),gl=canvas.getContext('webgl',{antialias:true,alpha:true});
function failed(t){$('help').textContent=t;$('help').hidden=false;throw Error(t)}
if(!gl)failed('Este dispositivo precisa de WebGL ativo no Android System WebView.');
const program=gl.createProgram();
function shader(kind,src){
 const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))failed(gl.getShaderInfoLog(s));
 gl.attachShader(program,s)
}
shader(gl.VERTEX_SHADER,`
attribute vec3 position,color;
uniform vec3 eye,forward,right,up;
uniform float aspect,focal;
varying vec3 world;
varying vec3 shade;
void main(){
 vec3 v=position-eye;
 float z=dot(v,forward);
 gl_Position=vec4(dot(v,right)*focal/aspect,dot(v,up)*focal,1.00048*z-.32,z);
 world=position;shade=color;
}`);
shader(gl.FRAGMENT_SHADER,`precision highp float;
uniform vec3 eye;
varying vec3 shade,world;
float noise(vec2 p){
 vec3 n=fract(floor(p).xyx*vec3(.1031,.1030,.0973));
 n+=dot(n,n.yzx+33.33);return fract((n.x+n.y)*n.z);
}
void main(){
 vec3 c=shade;
 float d=length(world-eye);
 if(abs(world.y-.003)<.0009){
  vec2 p=world.xz;
  c+=.062*(noise(p*1.65)-.5)+.042*(noise(p*9.)-.5)+.025*sin(p.x*.42+p.y*.57);
  float line=min(min(abs(p.x),abs(p.y)),min(abs(p.x+p.y),abs(p.x-p.y))*.7071);
  if(line<3.58&&length(p)<208.){
   c=vec3(.41,.49,.54)+.048*(noise(p*12.)-.5);
   if(abs(line-3.22)<.069)c=vec3(.96,.93,.82);
   if(line<.085&&mod(length(p),6.)<2.8)c=vec3(.96,.72,.28);
  }
  if(length(p)<16.)c=mix(c,vec3(.55,.61,.64),.76);
 }
 if(world.y>48. && d>210.)c+=.085*clamp((world.y-48.)/40.,0.,1.);
 c=mix(c,vec3(.78,.90,.96),smoothstep(12.,342.,d)*.79);
 gl_FragColor=vec4(c,1.);
}`);
gl.linkProgram(program);
if(!gl.getProgramParameter(program,gl.LINK_STATUS))failed('Falha ao iniciar a cena 3D.');
gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
const uniform=n=>gl.getUniformLocation(program,n),loc=['eye','forward','right','up','aspect','focal'].map(uniform);
const pos=gl.getAttribLocation(program,'position'),col=gl.getAttribLocation(program,'color');
gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(col);
let verts=new Float32Array(524288),cursor=0,seed=800;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function tri(a,b,c,t,f=1){
 const r=(t>>16)*f/255,g=(t>>8&255)*f/255,h=(t&255)*f/255;
 if(cursor+18>verts.length){const old=verts;verts=new Float32Array(old.length*2);verts.set(old)}
 for(const v of [a,b,c]){verts[cursor++]=v[0];verts[cursor++]=v[1];verts[cursor++]=v[2];verts[cursor++]=r;verts[cursor++]=g;verts[cursor++]=h}
}
function quad(a,b,c,d,t,f){tri(a,b,c,t,f);tri(a,c,d,t,f)}
function box(x,y,z,w,h,d,t,ang=0,tilt=0){
 let p=[],ca=Math.cos(ang),sa=Math.sin(ang),ct=Math.cos(tilt),st=Math.sin(tilt);
 for(let i=0;i<8;i++){
  const X=((i&1) ? .5:-.5)*w,Y=((i&2) ? .5:-.5)*h,Z=((i&4) ? .5:-.5)*d,B=Z*ct+Y*st;
  p.push([x+X*ca-B*sa,y+Y*ct-Z*st,z+X*sa+B*ca])
 }
 function face(a,b,c,d,f){quad(p[a],p[b],p[c],p[d],t,f)}
 face(0,1,3,2,.78);face(4,5,7,6,.89);face(0,4,6,2,.71);face(1,5,7,3,.98);face(2,3,7,6,1.12);face(0,1,5,4,.57)
}
function cone(x,y,z,r,h,t,n=8){
 const p=a=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r];
 for(let i=0;i<n;i++)tri(p(i*6.283185/n),p((i+1)*6.283185/n),[x,y+h,z],t,.83+.16*Math.cos(i*6.283185/n))
}
function band(radius,y,width,t){
 for(let i=0;i<180;i++){
  const pt=(a,r,h)=>[r*Math.cos(a*Math.PI/90),h,r*Math.sin(a*Math.PI/90)];
  quad(pt(i,radius,y),pt(i+1,radius,y),pt(i+1,radius+width,y),pt(i,radius+width,y),t)
 }
}

function rod(a,b,r,t,n=5){
 const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],L=hypot(X,Y,Z)||1,M=hypot(X,Z)||1;
 let u=X===0&&Z===0?[1,0,0]:[Z/M,0,-X/M];
 const v=[Y*u[2]/L,(Z*u[0]-X*u[2])/L,-Y*u[0]/L];
 function ring(p,f){return [p[0]+r*(cos(f)*u[0]+sin(f)*v[0]),p[1]+r*sin(f)*v[1],p[2]+r*(cos(f)*u[2]+sin(f)*v[2])]}
 for(let i=0;i<n;i++){
  let f=i*TAU/n,k=(i+1)*TAU/n;
  quad(ring(a,f),ring(a,k),ring(b,k),ring(b,f),t,.85+.15*cos(f))
 }
}
function structure(b){
 const {x,z,h,type,paint}=b,w=b.w*2,d=b.d*2;
 const white=0xe7f0ec,dark=0x293e58,trim=paint?0xff7448:0x1cbdbe;
 if(type==='shield'){
  box(x,h/2,z,w,h,d,dark);
  for(let i=0;i<=5;i++)box(x,.1+i*.445,z,w+.04,.074,d+.04,paint?0xff6640:0x4affda);
  for(const s of [-1,1])box(x+s*(w-.3)/2,h/2,z+s*(d-.3)/2,.36,h+.11,.36,white);return
 }
 const shade=0x628d69;
 quad([x-w*.5,.041,z+d/2],[x+w*.5,.041,z+d/2],[x+w*.5-h*.59,.041,z+d/2+h*.33],[x-w*.5-h*.59,.041,z+d/2+h*.33],shade);
 quad([x-w*.5,.041,z-d/2],[x-w*.5,.041,z+d/2],[x-w*.5-h*.59,.041,z+d/2+h*.33],[x-w*.5-h*.59,.041,z-d/2+h*.33],shade);
 if(type==='tree'){
  box(x,2,z,.63,4,.66,0x795541);
  for(let i=0;i<3;i++)cone(x,1.6+i*1.19,z,2.6-i*.49,3+i*.02,[0x207567,0x289866,0x58b966][i],8);
  return
 }
 if(type==='stone'){
  cone(x,0,z,2.52,h+.7,0x778691,6);cone(x+1.25,0,z+.4,1.5,1.3,0x93a5a7,5);return
 }
 if(type==='case'){
  box(x,h*.5,z,w,h,d,dark);box(x,h*.52,z,w+.024,h*.71,d+.024,trim);
  for(let s of [-1,1]){
   box(x+s*w*.36,h*.5,z,.22,h+.04,d+.08,white);
   box(x,h*.48,z+s*d*.5,w*.37,.28,.08,dark)
  }
  return
 }
 if(type==='tower'){
  box(x,h*.5,z,w*.84,h,d*.84,dark);box(x,h*.42,z,w*.87,h*.66,d*.87,white);
  box(x,h-.68,z,w,1.1,d,trim);box(x,h-.64,z,w+.05,.29,d+.05,0xbafff9);
  box(x,h+.9,z,.15,2,.15,white);box(x,h+2,z,.28,.32,.28,0xff6c48);return
 }
 box(x,h*.5,z,w,h,d,white);
 box(x,h*.14,z,w+.1,h*.28,d+.1,dark);
 box(x,h*.72,z,w+.05,h*.27,d+.05,0x1a425a);
 box(x,h*.8,z,w+.07,.08,d+.07,0x78e1e2);
 box(x,h-.15,z,w+.36,.32,d+.36,trim);
 for(const s of [-1,1]){
  for(const a of [-1,1])box(x+s*(w/2-.4),h*.5,z+a*(d/2-.35),1,h,.95,dark);
  box(x,h*.35,z+s*d*.5,min(w*.55,4),h*.69,.18,0x34445a);
  for(let j=1;j<5;j++)box(x,h*.12*j,z+s*(d/2+.1),min(w*.52,3.75),.052,.06,0x608191);
  for(const side of [-1,1])box(x+side*(w*.32),h*.5,z+s*d/2,.33,h,.21,trim);
  box(x+w*.5*s,h*.38,z,.16,h*.43,d*.4,trim);
  box(x+w*.5*s,h*.38,z,.19,.24,d*.27,white)
 }
}
function terrain(){
 // Lagoa, recifes, nuvens e encostas.
 quad([-470,-1,-470],[470,-1,-470],[470,-1,470],[-470,-1,470],0x1a9ec2);
 for(let i=0;i<112;i++){
  const a=rand()*TAU,r=298+rand()*110,x=cos(a)*r,z=sin(a)*r;
  const h=18+rand()**2*89;
  cone(x,-3,z,32+rand()*31,h,0x456689,7);
  if(h>61)cone(x,h*.69-3,z,13,h*.32,0xe8f5ff,7);
  if(i%4===0){
   const sky=61+rand()*51;
   for(let n=0;n<6;n++){
    const X=x+n*10,sz=8+rand()*19;
    cone(X,sky,z,sz,sz*.54,0xffffff,8);cone(X,sky,z,sz,-sz*.18,0xb7e2ee,8)
   }
  }
 }
 band(232.5,-.01,7,0xd6be89);cone(0,.003,0,233,0,0x8dc47a,120);
 for(let i=0;i<10500;i++){
  const a=rand()*TAU,r=rand()*231,x=cos(a)*r,z=sin(a)*r;
  if(abs(sin(4*a))*r<16)continue;
  const h=.16+rand()*.4;
  tri([x-.18,.015,z],[x+.12,.015,z+.13],[x+.17,h,z],i%8?0x4d995b:0xfcc84b);
  tri([x,.015,z-.16],[x,.015,z+.2],[x-.04,h*.8,z+.1],0x72ac55)
 }
 for(const b of map)structure(b);
 for(let i=0;i<55;i++){
  const a=i*TAU/55,r=240;
  structure(wall(sin(a)*r,cos(a)*r,1,1,6,'tree'));
  if(i%3===0){
   const x=sin(a)*254,z=cos(a)*254;
   box(x,10,z,1.1,22,1.1,0xe4eeee);
   for(let j=0;j<3;j++)rod([x,21,z],[x+sin(j*TAU/3)*10,21+cos(j*TAU/3)*10,z],.52,0xf4ffff);
  }
 }
 band(232,.05,.85,0xf6e187)
}
// Superfícies de revolução com perfil variável, em coordenadas do personagem.
function pilot(u,detail,home=false){
 const isBot=u.id!==0,sa=sin(u.angle),ca=cos(u.angle);
 const navy=0x19263c,armor=0x384961,metal=0x62758a,white=u.pain?0xff8275:0xf1ede2;
 const trim=isBot?[0xf74639,0xf89535,0x9853fc,0xf23f70][u.id%4]:[0x04bfae,0xeb6932,0x945afa][home?role:game.skill];
 const glow=isBot?0xffd675:0x79fff2,scarf=isBot?trim:0xff733a;
 const point=(x,y,z)=>[u.x+x*ca-z*sa,u.y+y,u.z+x*sa+z*ca];
 function part(x,y,z,w,h,d,c,t=0){box(...point(x,y,z),w,h,d,c,u.angle,t)}
 function joint(a,b,r,c,n=6){rod(point(...a),point(...b),r,c,n)}
 const high=home||!isBot;
 function shell(rings,color,n=high?12:6){
  let top;
  for(let i=0;i<rings.length;i++){
   let [x,y,z,w,d,c]=rings[i],row=[];
   for(let j=0;j<n;j++){
    const a=j*TAU/n;row.push(point(x+sin(a)*w,y,z-cos(a)*d))
   }
   if(i)for(let j=0;j<n;j++){
    const k=(j+1)%n,a=(j+.5)*TAU/n;
    const f=.86+.17*cos(a-.73)+.1*sin(a*3+.6)+(rings[i-1][3]>w ? .12:0);
    quad(top[j],top[k],row[k],row[j],c??color,f)
   }
   top=row
  }
 }
 function oval(x,y,z,w,h,d,c,n){
  shell([[x,y-h,z,0,0],[x,y-h*.62,z,w*.8,d*.83],[x,y,z,w,d],[x,y+h*.69,z,w*.8,d*.78],[x,y+h,z,0,0]],c,n)
 }
 const breath=home?sin(performance.now()*.0028)*.008:0;
 const swing=u.y>0 ? .45:sin(u.step)*u.pace,run=abs(swing);
 const sway=sin(u.step)*.034*u.pace,cy=breath-.035*run;
 const shadowH=u.y<.06?u.y+.071:.071;
 cone(u.x,shadowH,u.z,.43,0,0x516275,12);
 if(!detail){
  for(const s of [-1,1])joint([.13*s,.02,-s*.22*swing],[s*.076,.95,0],.102,navy,4);
  shell([[0,.84,0,.19,.15],[0,1.12,0,.19,.14],[0,1.39,0,.33,.16,trim],[0,1.55,0,.16,.12,trim]],navy);
  oval(0,1.71,0,.155,.192,.16,white,5);part(.2,1.33,-.46,.11,.11,.63,navy);return
 }
 for(const s of [-1,1]){
  const k=swing*s,X=.14*s,footX=home?s*.216:X,slope=home ? .123*s:0;
  const ky=.505+.097*abs(k),kz=-.235*k-.09+slope,fy=.122+.19*max(0,-k),fz=-.395*k+.042+slope;
  shell([[X,ky,kz,.082,.094],[X*1.06,ky+.115,kz*.74,.112,.115],[X,.775+cy,kz*.43,.127,.133,armor],[X*.8,.93+cy,0,.118,.121,navy],[X*.8,1.01+cy,0,.068,.082]],navy,8);
  shell([[footX,fy,fz,.081,.083],[footX,fy+.079,fz,.084,.102,metal],[X,ky-.087,kz*.65+fz*.35,.105,.116,armor],[X,ky,kz,.085,.093]],navy,8);
  oval(X,ky,kz-.059,.093,.118,.09,white,7);
  part(X,ky-.015,kz-.143,.103,.035,.028,trim);
  shell([[footX,fy-.117,fz-.05,.097,.166],[footX,fy-.063,fz-.05,.1,.17],[footX,fy+.035,fz,.088,.111,armor],[footX,fy+.105,fz,.079,.09,trim]],navy,8);
  part(s*.243,.801+cy,.012,.079,.177,.131,navy);
  part(s*.25,.843+cy,.012,.081,.039,.135,metal)
 }
 shell([[0,.845+cy,0,.18,.124],[0,.948+cy,0,.237,.153],[0,1.008+cy,0,.21,.139,metal],[sway,1.075+cy,0,.178,.132],[sway,1.24+cy,-.018,.198,.149,armor],[sway,1.38+cy,-.026,.264,.16,white],[sway,1.454+cy,-.033,.25,.145,white],[sway,1.49+cy,-.025,.145,.122]],navy);
 part(0,.99+cy,-.152,.112,.061,.04,trim);
 for(let s of [-1,1]){
  joint([.08*s+sway,1.209+cy,-.144],[s*.199+sway,1.448+cy,-.134],.021,metal);
  part(.174*s,.977+cy,.113,.087,.098,.101,navy)
 }
 const head=1.711+cy,off=-.053-.035*run;
 shell([[sway,head-.184,off,.09,.092],[sway,head-.125,off-.018,.138,.157],[sway,head-.037,off,.164,.189,armor],[sway,head+.092,off,.166,.194,navy],[sway,head+.146,off+.02,.137,.16,white],[sway,head+.179,off+.02,.082,.101,white],[sway,head+.188,off+.012,0,0,white]],navy,high?16:8);
 shell([[sway,head-.047,off-.065,.108,.131],[sway,head-.007,off-.046,.159,.164],[sway,head+.062,off-.04,.159,.173,0x175879],[sway,head+.077,off-.044,.154,.165,glow]],0x112543,high?16:8);
 part(sway,head-.1,off-.169,.11,.068,.046,navy,-.3);
 for(const s of [-1,1]){
  oval(s*.153+sway,head-.014,off+.026,.032,.084,.077,metal,8);
  part(s*.178+sway,head-.01,off+.024,.025,.083,.043,trim);
  joint([s*.062+sway,head+.177,off],[s*.057+sway,head+.106,off-.155],.014,trim);
  joint([s*.165+sway,head+.042,off+.046],[s*.174+sway,head+.137,off+.117],.017,navy)
 }
 shell([[sway,1.43+cy,-.018,.197,.179],[sway,1.479+cy,-.026,.219,.195],[sway,1.537+cy,-.026,.216,.191,scarf],[sway,1.587+cy,-.021,.158,.159,scarf]],0xb73f32);
 const wind=.047*sin(performance.now()*.005)+.047*swing;
 quad(point(-.05,1.48+cy,.12),point(-.195,1.55+cy,.098),point(-.355+wind,1.37+cy,.382),point(-.256+wind,1.25+cy,.365),scarf);
 tri(point(-.355+wind,1.37+cy,.382),point(-.256+wind,1.25+cy,.365),point(-.48+wind,1.14+cy+run*.13,.573),0xf74e2b);
 part(sway,1.254+cy,.194,.315,.374,.161,navy);
 part(sway,1.277+cy,.275,.183,.26,.071,armor);
 for(const s of [-1,1]){
  let X=s*.144+sway;
  shell([[X,1.033+cy,.224,.066,.065],[X,1.13+cy,.22,.078,.078],[X,1.16+cy,.22,.08,.077,glow],[X,1.36+cy,.22,.086,.084,trim],[X,1.431+cy,.22,.068,.064,white],[X,1.45+cy,.22,.01,.015,metal]],metal,7);
  if(u.jet>4.44)cone(...point(X,1.055+cy,.22),.061,-.25,glow,7);
  const shoulder=[s*.275+sway,1.395+cy,-.013],elbow=[s*.346+sway,1.165+cy,s===1 ? .041:-.18],hand=s===1?[.233,1.22+cy,-.347]:[.143,1.287+cy,-.595];
  if(u.air){elbow[0]*=1.63;elbow[1]=1.48;hand[0]=s*.79;hand[1]=1.55;hand[2]=-.18}
  joint(shoulder,elbow,.085,navy,7);joint(elbow,hand,.071,white,7);
  oval(...shoulder,.123,.117,.144,s===1?trim:white,8);
  oval(...elbow,.087,.088,.086,metal,7);oval(...hand,.074,.084,.09,navy,7)
 }
 part(sway,1.266+cy,.316,.037,.161,.02,glow);
 if(u.air){
  for(let s of [-1,1]){
   const A=point(s*.1,1.9,-.67),B=point(s*3.53,1.61,.89),C=point(s*.11,1.57,1.19),D=point(s*2.43,1.46,1.17);
   const J=point(s*2.4,1.63,.43),K=point(s*1.98,1.52,1.17);
   tri(A,B,C,navy);tri(B,C,D,trim);rod(A,C,.035,0xf3eedd);rod(J,K,.05,glow);rod(B,D,.051,trim);joint([s*.19,1.21,.32],[s*1.29,1.8,.04],.039,white);
   rod(A,B,.095,trim);rod(C,D,.042,glow)
  }
  return
 }
 const gunZ=u.flash>0 ? .06:0;
 part(.25,1.336+cy,-.505+gunZ,.166,.192,.686,navy);
 part(.25,1.347+cy,-.635+gunZ,.18,.126,.32,trim);
 part(.25,1.336+cy,-.91+gunZ,.081,.085,u.gun===1 ? .21:.336,metal);
 part(.25,1.471+cy,-.4,.084,.104,.142,metal);
 part(.25,1.209+cy,-.52,.129,.24,.133,navy,-.22);
 if(u.flash>0)part(.25,1.34+cy,-1.11,.149,.156,.238,0xffcf55)
}

function upload(buf,usage){
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,verts.subarray(0,cursor),usage);
 const count=cursor/6;cursor=0;return count
}
function draw(buf,n){
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(col,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,n)
}
terrain();
const scenery=gl.createBuffer(),fixed=upload(scenery,gl.STATIC_DRAW),dynamic=gl.createBuffer();
function render(ms){
 const scale=min(devicePixelRatio,1.75,(quality?1680:1000)/innerWidth);
 if(canvas.width!==Math.round(innerWidth*scale)||canvas.height!==Math.round(innerHeight*scale)){
  canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale);gl.viewport(0,0,canvas.width,canvas.height)
 }
 const home=mode==='lobby',ratio=canvas.width/canvas.height;
 const v=home?{x:0,y:1.035,z:84,yaw:0,pitch:-.045,fov:2.05}:camera(game);
 const sy=sin(v.yaw),cy=cos(v.yaw),cp=cos(v.pitch),sp=sin(v.pitch);
 canvas.style.backgroundPosition='center '+Math.round(50-v.pitch*60)+'%';
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform3f(loc[0],v.x,v.y,v.z);gl.uniform3f(loc[1],sy*cp,-sp,-cy*cp);
 gl.uniform3f(loc[2],cy,0,sy);gl.uniform3f(loc[3],sy*sp,cp,-cy*sp);
 gl.uniform1f(loc[4],ratio);gl.uniform1f(loc[5],v.fov);draw(scenery,fixed);
 if(home){
  const hero=unit(0,.239*ratio*2.5,81.5);hero.angle=PI-.66+.16*sin(ms*.00065);
  pilot(hero,true,true)
 }else{
  const inView=(a,d,pad=3)=>{
   const X=a.x-v.x,Z=a.z-v.z;
   return X*X+Z*Z<d*d && X*sy-Z*cy+pad>abs(X*cy+Z*sy)*v.fov/(ratio*1.5)
  };
  const g=game,p=g.p;
  for(const u of g.units){
   if(!u.hp)continue;
   if(u.id&&!inView(u,120,8))continue;
   if(!u.id&&v.arm<1.08)continue;
   pilot(u,!u.id||dist(u,p)<(quality?26:15))
  }
  for(const b of g.walls)structure(b);
  for(const b of g.loot)if(inView(b,67)){
   const c=[0xff4458,0x40e2ff,0xb662ff][b.kind],y=.42+.09*sin(ms*.003+b.x);
   box(b.x,.1,b.z,.66,.18,.66,0x20334c);box(b.x,y,b.z,.47,.36,.47,c,ms*.001);
   box(b.x,y,b.z,.48,.07,.48,0xffffff,ms*.001);
   box(b.x,y+.6,b.z,.04,.72,.04,c)
  }
  for(const e of g.effects)rod([e.a.x,e.a.y,e.a.z],[e.b.x,e.b.y,e.b.z],e.c===0x70ffe8 ? .17:.023,e.c,3);
  const r=g.zone.r;
  band(r,.071,.52,0x34ccff);
  for(let i=0;i<96;i++){
   const a=i*TAU/96,x=sin(a)*r,z=cos(a)*r;
   if(inView({x,z},113)){
    const h=1.3+sin(ms*.003+i)*.5;
    box(x,h/2,z,.082,h,.082,0x83eaff)
   }
  }
 }
 draw(dynamic,upload(dynamic,gl.DYNAMIC_DRAW))
}
