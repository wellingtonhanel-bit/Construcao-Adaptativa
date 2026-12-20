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
   await page.locator('#result>details summary').click();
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

  require('node:child_process').execFileSync('python3',['cenario_teste.py',base]);
  await page.goto(pathToFileURL(path).href);
  await page.locator('#file').setInputFiles(base+'stage.xapk');
  await page.waitForFunction(()=>!busy);
  console.log('Cenário',await page.locator('#phase').innerText(),await page.locator('#scanMsg').innerText());

  assert.equal(await page.locator('#texPick option').count(),5);
  await page.selectOption('#texPick','1');
  await page.waitForFunction(()=>!busy);
  assert.equal(await page.locator('#picture').isVisible(),true);
  assert.match(await page.locator('#texMsg').innerText(),/level8/);
  await page.selectOption('#texPick','0');
  await page.waitForFunction(()=>!busy);
  assert.match(await page.locator('#texMsg').innerText(),/worldmap/);
  console.log('Texturas selecionadas a partir de dois arquivos em memória');
  const scene3d = await page.evaluate(()=>({
   active:active3d?.name, count:models3d.length, info:get('meshMsg').textContent, points:surface3d?.positions?.length
  }));
  console.log('Leitura 3D',scene3d);
  assert.equal(scene3d.count,12);assert.equal(scene3d.active,'TestSlope');assert.equal(scene3d.points,12);
  await page.waitForFunction(()=>get('modelView').width>200,{},{timeout:4000});
  const painted=await page.evaluate(()=>{
   const c=get('modelView');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.filter((n,i)=>i%4===3&&n>0).length
  });
  assert(painted>500);
  await page.click('#wire');assert.equal(await page.getAttribute('#wire','aria-pressed'),'true');
  await page.click('#topView');
  await page.locator('#modelView').press('ArrowLeft');
  assert((await page.evaluate(()=>camera.spin))<0);
  await page.click('#near');assert((await page.evaluate(()=>camera.zoom))>1);
  const waitGlb=page.waitForEvent('download');await page.click('#glb');
  const g=await waitGlb,bin=fs.readFileSync(await g.path());
  assert.equal(g.suggestedFilename(),'TestSlope.glb');
  assert.equal(bin.toString('ascii',0,4),'glTF');assert.equal(bin.readUInt32LE(4),2);assert.equal(bin.readUInt32LE(8),bin.length);
  const headerSize=bin.readUInt32LE(12),model=JSON.parse(bin.toString('utf8',20,20+headerSize));
  assert.equal(model.accessors[0].count,4);assert.deepEqual(model.accessors[0].min,[-1,0,-1]);
  assert.equal(model.accessors[1].count,6);assert.equal(model.buffers[0].byteLength,72);
  assert.equal(bin.readFloatLE(headerSize+28),1);
  assert.deepEqual([...new Uint32Array(bin.buffer,bin.byteOffset+headerSize+28+48,6)],[0,1,2,1,3,2]);
  await page.locator('#modelPick').selectOption({label:await page.locator('#modelPick option').filter({hasText:'PackedSlope'}).first().innerText()});
  await page.waitForFunction(()=>!busy);
  assert.equal(await page.evaluate(()=>active3d?.name),'PackedSlope');
  assert.deepEqual(await page.evaluate(()=>[...surface3d.indices]),[0,2,1,1,2,3]);
  const heightTest=await page.evaluate(()=>{
   const a=new Uint8Array(32),d=view(a);d.setUint32(0,4,true);d.setUint16(6,32767,true);
   d.setUint32(12,2,true);d.setUint32(16,2,true);
   [2,5,3].forEach((val,i)=>d.setFloat32(20+4*i,val,true));
   const leaf=(name,len,kids=[])=>({name,len,kids});
   const schema=leaf('',-1,[leaf('m_Heightmap',-1,[
    leaf('m_Heights',-1,[{arr:true,kids:[{},leaf('data',2)]}]),
    leaf('m_Width',4),leaf('m_Height',4),leaf('m_Scale',12)])]);
   const model=height2018(new Cursor(a,true),schema);
   let refused=0;
   for(const fn of [()=>height2018(new Cursor(a,true),null),()=>mesh2018(new Cursor(a,true),[]),()=>boundedMesh(new Float32Array(9),new Uint32Array([0,1,4]))])try{fn()}catch{refused++}
   return [model.hi,model.indices.length,refused,halfNumber(0x3c00),halfNumber(0xc000)]
  });
  assert.deepEqual(heightTest,[[2,5,3],6,3,1,-2]);
  await page.locator('#modelPick').selectOption({label:await page.locator('#modelPick option').filter({hasText:'BrokenMesh'}).first().innerText()});
  await page.waitForFunction(()=>!busy);
  assert.equal(await page.isVisible('#glb'),false);
  assert.equal(await page.evaluate(()=>surface3d),null);
  console.log('Testes 3D de vértices, índices, alturas, leitura parcial, rotação e exportação GLB passaram');

  const waitMap=page.waitForEvent('download');await page.click('#mapSave',{timeout:5000});
  const dlMap=await waitMap,map=JSON.parse(fs.readFileSync(await dlMap.path(),'utf8'));
  console.log('Objetos',map.objetos,'Formatos',map.formatos,'Diagnóstico',map.arquivos.map(e=>[e.caminho,e.erro,e.avisos,e.texturas]));
  assert.equal(dlMap.suggestedFilename(),'Mapa-Unity.json');
  assert.equal(map.objetos.Mesh,12);assert.equal(map.objetos.Transform,4);
  assert.equal(map.objetos.Texture2D,4);assert.equal(map.objetos.GameObject,4);
  assert.equal(map.arquivos[0].serializados[0].transformacoesLocais[0].nome,'Example');
  assert.deepEqual(map.arquivos[0].serializados[0].transformacoesLocais[0].posicao,[12.5,6.25,-2]);
  assert.equal(map.arquivos[0].imagemExibida,true);
  assert.deepEqual(map.arquivos[0].compressao,['LZMA']);
  assert(map.arquivos.some(e=>e.compressao?.includes('LZ4')));
  assert(map.arquivos.some(e=>e.erro?.includes('CRC')));
  assert(!JSON.stringify(map).includes('private contents'));
  const reading=page.waitForEvent('download');await page.click('#docSave');
  const fileMd=await reading;assert.equal(fileMd.suggestedFilename(),'Relatorio-Cenario.md');
  const md=fs.readFileSync(await fileMd.path(),'utf8');
  assert.match(md,/x1_z2 \| 1 \| 1/);assert.match(md,/2\.4\.7/);assert.match(md,/Mesh · 12/);
  assert(!md.includes('private contents'));
  assert(map.arquivos.some(x=>x.caminho.endsWith('vehicles/item')));
  assert(map.arquivos.some(x=>x.caminho.endsWith('outdoors/single/asset')));
  assert.equal(map.setores.length,3);
  assert.equal(await page.locator('#grid .tile').count(),1);
  await page.locator('#grid .indoors').click();
  assert.match(await page.locator('#sector').innerText(),/x1_z2_room/);
  assert.deepEqual(await page.evaluate(()=>[...get('art').getContext('2d').getImageData(0,0,1,1).data]),[255,0,0,255]);
  const savePng=page.waitForEvent('download');await page.click('#png',{timeout:5000});
  assert.equal((await savePng).suggestedFilename(),'TestCard.png');
  await page.click('#clips button:first-child');await page.waitForFunction(()=>!busy);
  assert.match(await page.locator('#log').innerText(),/cabeçalho/);
  await page.click('#browser summary');await page.fill('#find','<script>');
  assert.equal(await page.locator('#matches script').count(),0);
  const innerDl=page.waitForEvent('download');await page.click('#matches button');
  assert.equal(fs.readFileSync(await (await innerDl).path(),'utf8'),'test');
  const codecs=await page.evaluate(()=>{
   const a=new Uint8Array(16);a[0]=127;
   return [[...pixels({w:4,h:4,data:a,fmt:47}).slice(0,4)],
    [...lz4(new Uint8Array([0x32,97,98,99,3,0,0x50,100,101,102,103,104]),14)],
    [()=>lz4(new Uint8Array([0,0,0]),4),()=>lzma(new Uint8Array(3),2),()=>fit(a,10,7)].every(f=>{try{f();return false}catch{return true}})]
  });
  assert.deepEqual(codecs,[[2,2,2,127],[...Buffer.from('abcabcabcdefgh')],true]);
  await page.locator('#file').setInputFiles(base+'incompleto.xapk');
  await page.waitForFunction(()=>!busy);
  assert.equal(await page.locator('#art').isVisible(),false);
  assert.equal(await page.locator('#grid button').count(),0);assert.equal(await page.locator('#meshPanel').isVisible(),false);
  console.log('Cenário, grade, índice, LZMA, LZ4, transformações locais, textura e PNG validados');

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
