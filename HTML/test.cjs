const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const file=pathToFileURL(process.cwd()+'/offline/Vertice.html').href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl']});
 try{
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1100,height:630},hasTouch:mobile,isMobile:mobile,offline:true});
  const page=await context.newPage(),errors=[],external=[];
  page.setDefaultTimeout(18000);
  page.on('request',r=>{if(!r.url().startsWith('data:')&&r.url()!==file)external.push(r.url())});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('console',m=>{if(m.type()==='error')console.log('Console:',m.text())});
  await page.goto(file);
  const action=id=>mobile?page.tap('#'+id):page.click('#'+id);
  const until=f=>page.waitForFunction(f,undefined,{timeout:18000});
  async function shot(name){
   await page.waitForTimeout(230);
   await page.screenshot({path:name+'.png'});
   const jpg=await page.screenshot({type:'jpeg',quality:51});
   console.log('IMG_'+name+'_'+jpg.toString('base64')+'_ENDIMG')
  }
  await until(()=>typeof mode==='string'&&mode==='lobby');
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert(await page.locator('#help').isHidden());
  if(!mobile)await shot('menu');
  await action('drop');
  await action('settings');await action('sound');await action('resume');
  await action('play');
  await until(()=>mode==='play'&&game.units.length===100);
  assert.equal(await page.evaluate(()=>desktop),!mobile);
  if(mobile){await page.tap('#fast')}
  else{
   console.log('Captura do mouse:',await page.evaluate(()=>locked));
   await page.keyboard.down('Shift');
  }
  await until(()=>!game.p.air);
  if(!mobile)await page.keyboard.up('Shift');
  await shot(mobile?'celular':'pc');
  if(mobile){
   await action('mini');await until(()=>expanded);await action('mini');await until(()=>!expanded);
   await action('fire');await until(()=>game.p.ammo[0]<28);
   await action('jump');await action('gun');await until(()=>game.p.gun===1);
   await action('pause');
  }else{
   const pos=await page.evaluate(()=>[game.p.x,game.p.z]);
   await page.keyboard.down('w');await page.waitForTimeout(280);await page.keyboard.up('w');
   assert.notDeepEqual(await page.evaluate(()=>[game.p.x,game.p.z]),pos);
   const yaw=await page.evaluate(()=>game.p.angle);
   await page.mouse.move(542,305);
   await page.mouse.down({button:'right'});await page.mouse.move(578,304,{steps:4});
   await until(()=>game.p.scope);
   await page.mouse.up({button:'right'});await until(()=>!game.p.scope);
   assert.notEqual(await page.evaluate(()=>game.p.angle),yaw);
   await page.mouse.click(550,310);await until(()=>game.p.ammo[0]<28);
   await page.keyboard.press('q');await until(()=>game.p.gun===1);
   await page.keyboard.press('m');await until(()=>expanded);await page.keyboard.press('m');
   await page.keyboard.press('Escape');
  }
  await until(()=>mode==='paused');
  const t=await page.evaluate(()=>game.time);await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>game.time),t);
  await action('resume');await until(()=>mode==='play');
  await page.evaluate(()=>damage(game,game.p,250,null));await until(()=>mode==='over');
  await action('resume');await until(()=>mode==='play'&&game.alive===100);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(mobile?'Toque aprovado':'Teclado e mouse aprovados','sem rede ou requisições externas.');
  await context.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
