const { chromium }=require('playwright');
const {pathToFileURL}=require('node:url'),assert=require('node:assert');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl']});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',err=>{errors.push(err.message);console.log('ERROR',err.message)});
  page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())});
  await page.goto(pathToFileURL(process.cwd()+'/assets/index.html').href);
  async function shot(name){
   await page.waitForTimeout(250);
   await page.screenshot({path:name+'.png'});
   const jpeg=await page.screenshot({type:'jpeg',quality:56});
   console.log('IMG_'+name+'_'+jpeg.toString('base64')+'_ENDIMG')
  }
  await shot('menu');assert(await page.locator('#help').isHidden());
  await page.tap('#play',{timeout:4000});await shot('voo');
  await page.waitForFunction(()=>!game.p.air,undefined,{timeout:30000});
  assert(await page.evaluate(()=>game.units.length===100));
  await shot('partida');
  await page.evaluate(()=>{game.p.hp=510;game.p.shield=70});
  await page.tap('#mini');assert(await page.evaluate(()=>expanded));await page.tap('#mini');await page.tap('#jump');await page.tap('#fire');await page.tap('#skill');await page.tap('#gun');
  await page.waitForFunction(()=>game.p.gun===1);
  await page.tap('#pause');await page.waitForTimeout(150);
  const t=await page.evaluate(()=>game.time);
  await page.waitForTimeout(225);assert.equal(t,await page.evaluate(()=>game.time));
  await page.tap('#resume');
  await page.evaluate(()=>damage(game,game.p,1500,null));
  await page.waitForFunction(()=>mode==='over');
  await page.tap('#resume');await page.waitForFunction(()=>mode==='play'&&game.alive===100);
  await page.tap('#pause');await page.tap('#back');
  await page.tap('#settings');await page.tap('#assist');await page.tap('#resume');
  assert(await page.evaluate(()=>mode==='lobby'&&!assist));
  assert.deepEqual(errors,[]);
  console.log('Controles, pausa, derrota e reinício aprovados.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
