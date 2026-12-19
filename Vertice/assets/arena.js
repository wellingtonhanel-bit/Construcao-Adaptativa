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
 gl_Position=vec4(dot(v,right)*focal/aspect,dot(v,up)*focal,1.00024*z-.16,z);
 world=position;shade=mix(color,vec3(.78,.9,.96),smoothstep(15.,300.,length(v))*.84);
}`);
shader(gl.FRAGMENT_SHADER,`precision mediump float;
varying vec3 shade,world;
float noise(vec2 p){
 vec3 n=fract(floor(p).xyx*vec3(.1031,.1030,.0973));
 n+=dot(n,n.yzx+33.33);return fract((n.x+n.y)*n.z);
}
void main(){
 vec3 c=shade;
 if(abs(world.y)<.002){
  c+=.068*(noise(world.xz*.66)-.5)+.04*(noise(world.xz*5.)-.5);
 }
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
  if(i%3===0)box(x,65+rand()*55,z,40+rand()*65,3+rand()*5,55,0xfaffff,a)
 }
 cone(0,0,0,239,0,0xd6be89,128);cone(0,.003,0,233,0,0x8dc47a,120);
 for(let i=0;i<850;i++){
  const a=rand()*TAU,r=rand()*225,x=cos(a)*r,z=sin(a)*r;
  cone(x,.006,z,1+rand()*10,0,i%2?0x7abd74:0xa0ca74,7)
 }
 for(let i=0;i<4;i++){
  let a=i*PI/4;
  box(0,.009,0,7,.014,412,0x879ca5,a);
  for(const s of [-1,1])box(cos(a)*3.2*s,.019,sin(a)*3.2*s,.12,.005,410,0xdde3dc,a);
  for(let j=-32;j<=32;j++)box(-sin(a)*j*6,.021,cos(a)*j*6,.115,.008,2.8,0xffca52,a)
 }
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
function pilot(u,detail,home=false){
 const isBot=u.id!==0,sa=sin(u.angle),ca=cos(u.angle),swing=u.y>0 ? .45:sin(u.step)*u.pace;
 const navy=0x192840,metal=0x36536a,white=u.pain?0xff7059:0xeef3ec;
 const trim=isBot?[0xf76146,0xffaf30,0xad79fa,0xf0325d][u.id%4]:[0x14cebb,0xff942d,0xb98aff][home?role:game.skill];
 const glow=isBot?0xffdc58:0x62ffef;
 const point=(x,y,z)=>[u.x+x*ca-z*sa,u.y+y,u.z+x*sa+z*ca];
 function part(x,y,z,w,h,d,c,t=0){box(...point(x,y,z),w,h,d,c,u.angle,t)}
 function joint(a,b,r,c,n=5){rod(point(...a),point(...b),r,c,n)}
 const shadowH=u.y<.06?u.y+.049:.049;
 cone(u.x,shadowH,u.z,.52,0,0x506578,10);
 if(!detail){
  part(0,.51,0,.39,1,.28,navy);part(0,1.26,0,.64,.68,.42,trim);part(0,1.76,0,.38,.37,.39,white);
  part(.23,1.27,-.46,.22,.18,.72,navy);return
 }
 const breath=home?sin(performance.now()*.002)*.014:0;
 for(const s of [-1,1]){
  const k=swing*s,X=s*.154;
  const knee=[X,.51+.12*abs(k),-.24*k-.04],foot=[X,.16+.19*max(0,k),-.41*k+.05];
  joint([X*.78,.99,0],knee,.134,navy,7);
  joint(knee,foot,.103,metal,7);
  part(...knee,.224,.18,.244,white,-k*.37);
  part(X,foot[1]-.048,foot[2]-.049,.236,.18,.346,navy);
  part(X,foot[1]+.07,foot[2],.21,.08,.23,trim);
  part(s*.258,.9,0,.11,.25,.25,metal);
 }
 part(0,.942,0,.45,.22,.33,navy);
 part(0,1.144,0,.445,.34,.32,metal);
 part(0,1.335+breath,0,.573,.39,.393,navy);
 part(0,1.377+breath,-.132,.52,.23,.19,white,-.18);
 part(0,1.342+breath,-.241,.217,.068,.044,trim);
 part(0,1.224,.21,.45,.51,.21,metal);
 part(0,1.335,.325,.27,.214,.046,navy);
 for(const s of [-1,1]){
  part(s*.092,1.338,.355,.038,.11,.02,glow);
  part(s*.21,1.24,.25,.108,.46,.17,trim);
  part(s*.21,1.027,.25,.09,.065,.13,glow);
 }
 part(0,1.544+breath,0,.414,.141,.435,trim,.07);
 const head=1.758+breath;
 part(0,head,0,.39,.372,.38,navy);
 part(0,head+.121,0,.421,.165,.423,white,-.095);
 part(0,head+.116,-.214,.27,.041,.085,trim);
 part(0,head+.014,-.195,.384,.101,.07,0x123551);
 part(0,head+.011,-.236,.31,.038,.013,glow);
 part(0,head-.097,-.171,.193,.11,.107,metal,.2);
 for(const s of [-1,1]){
  part(.191*s,head,-.024,.061,.197,.235,metal);
  part(.209*s,head,-.012,.05,.104,.09,trim);
  const shoulder=[s*.33,1.42+breath,0],elbow=[s*.376,1.174+breath,s===1 ? .04:-.17];
  const hand=s===1?[.27,1.244+breath,-.377]:[.16,1.29+breath,-.671];
  if(u.air){elbow[0]*=1.63;elbow[1]=1.48;hand[0]=s*.79;hand[1]=1.55;hand[2]=-.18}
  joint(shoulder,elbow,.109,navy);joint(elbow,hand,.103,white);
  part(...shoulder,.217,.19,.31,s===1?trim:white,.1);
  part(...hand,.147,.17,.17,navy)
 }
 if(u.air){
  for(let s of [-1,1]){
   const A=point(s*.1,1.9,-.67),B=point(s*3.53,1.61,.89),C=point(s*.11,1.57,1.19),D=point(s*2.43,1.46,1.17);
   tri(A,B,C,navy);tri(B,C,D,trim);joint([s*.19,1.21,.32],[s*1.29,1.8,.04],.039,white);
   rod(A,B,.095,trim);rod(C,D,.042,glow)
  }
  return
 }
 const gunZ=u.flash>0 ? .06:0;
 part(.25,1.383+breath,-.505+gunZ,.166,.192,.686,navy);
 part(.25,1.394+breath,-.635+gunZ,.18,.126,.32,trim);
 part(.25,1.383+breath,-.91+gunZ,.081,.085,u.gun===1 ? .21:.336,metal);
 part(.25,1.5+breath,-.4,.084,.104,.142,metal);
 part(.25,1.228+breath,-.52,.129,.24,.133,navy,-.22);
 if(u.flash>0)part(.25,1.385,-1.11,.149,.156,.238,0xffcf55)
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
 const v=home?{x:0,y:1.12,z:84,yaw:0,pitch:-.045,fov:2.05}:camera(game);
 const sy=sin(v.yaw),cy=cos(v.yaw),cp=cos(v.pitch),sp=sin(v.pitch);
 canvas.style.backgroundPosition='center '+Math.round(50-v.pitch*60)+'%';
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform3f(loc[0],v.x,v.y,v.z);gl.uniform3f(loc[1],sy*cp,-sp,-cy*cp);
 gl.uniform3f(loc[2],cy,0,sy);gl.uniform3f(loc[3],sy*sp,cp,-cy*sp);
 gl.uniform1f(loc[4],ratio);gl.uniform1f(loc[5],v.fov);draw(scenery,fixed);
 if(home){
  const hero=unit(0,.239*ratio*2.5,81.5);hero.angle=PI+.48+.16*sin(ms*.00065);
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
   pilot(u,!u.id||dist(u,p)<(quality?37:24))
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
