const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs'),assert=require('node:assert/strict');
const path=process.cwd()+'/Leitor.html';
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const ctx=await browser.newContext({offline:true,acceptDownloads:true});
  const page=await ctx.newPage(),remote=[],errors=[];
  page.setDefaultTimeout(90000);
  page.on('request',r=>{if(/^https?:/i.test(r.url()))remote.push(r.url())});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const base=process.env.RUNNER_TEMP+'/leitor-teste/';
  for(const test of ['demo','maior','incompleto','corrompido']){
   await page.goto(pathToFileURL(path).href);
   await page.locator('#file').setInputFiles(base+test+'.xapk');
   await page.waitForFunction(()=>!busy);
   console.log(test,await page.locator('#phase').innerText());
   if(test==='corrompido'){
    assert.match(await page.locator('#phase').innerText(),/possível ler/);continue
   }
   assert(await page.locator('#result').isVisible());
   const wait=page.waitForEvent('download');await page.click('#download');
   const dl=await wait,info=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));
   assert.equal(dl.suggestedFilename(),'Inventario-XAPK.json');
   const apk=info.componentes.find(e=>e.nome==='demo.apk');
   console.log('pacote',apk.android,'observações',info.avisos);
   assert.equal(apk.android.pacote,'org.exemplo.teste');
   assert.equal(apk.android.versao,'2.4.7');assert.equal(apk.android.codigo,247);
   assert(apk.android.permissoes.includes('android.permission.INTERNET'));
   if(test==='incompleto'){assert(info.avisos.some(m=>m.includes('ausente')));continue}
   assert(info.componentes.every(e=>e.verificacao==='CRC32 conferido'));
   assert.equal(info.avisos.length,0);
   assert(info.arquivos.some(e=>e.caminho==='assets/arena.unity3d'));
   assert(info.componentes.some(e=>e.versoesUnity.includes('2021.3.12f1')));
   assert(!JSON.stringify(info).includes('nao-exportar-conteudo'));
   if(test==='demo'){
    for(let bit=0;bit<2;bit++){
    let copy=page.waitForEvent('download');await page.locator('.extract').nth(bit).click();
    const output=await copy;
    assert(fs.readFileSync(await output.path()).equals(fs.readFileSync(base+'copia-'+output.suggestedFilename().slice(0,-4))));
    }
   }
   console.log('Tamanho do arquivo de teste',info.bytes);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  console.log('Leitura local, manifesto, OBB, CRC e exportação validados sem rede');
  await ctx.close();
  const baseUrl='https://raw.githack.com/'+process.env.GITHUB_REPOSITORY+'/'+process.env.GITHUB_SHA+'/Leitor/Leitor.html';
  try{
   const preview=await browser.newPage();
   preview.setDefaultTimeout(14000);
   const response=await preview.goto(baseUrl,{waitUntil:'domcontentloaded'});
   console.log('Prévia pública',response.status(),await preview.title());
   console.log((await preview.locator('body').innerText()).slice(0,460));
   if(!(await preview.locator('#pick').count())){
    const button=preview.getByRole('button',{name:/continue|proceed|confirm|open|understand|yes/i});
    if(await button.count()===1){await button.click();await preview.waitForTimeout(1800)}
   }
   console.log('Leitor exibido',await preview.locator('#pick').isVisible());
  }catch(e){console.log('Prévia externa indisponível',String(e).slice(0,250))}
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
