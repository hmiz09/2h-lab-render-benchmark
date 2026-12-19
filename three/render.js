// Stage 1: Three.js PBR frames via headless Chrome + puppeteer.
// Usage: node render.js <sceneIdx> <durSec> [shardIdx shardCount]
const http=require('http'),fs=require('fs'),path=require('path');
const puppeteer=require('puppeteer');
const ROOT=__dirname;
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json'};
const server=http.createServer((req,res)=>{
  const p=decodeURIComponent(req.url.split('?')[0]);
  const file=path.join(ROOT,p==='/'?'index.html':p);
  if(!file.startsWith(ROOT)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const port=server.address().port;
  const browser=await puppeteer.launch({headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--window-size=1080,1920']});
  const page=await browser.newPage();
  await page.setViewport({width:1080,height:1920,deviceScaleFactor:1});
  page.on('pageerror',e=>console.log('[pageerror]',e.message));
  await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'networkidle0',timeout:60000});
  await page.waitForFunction('window.__ready===true',{timeout:30000});
  const t0=Date.now();
  const idx=+process.argv[2],dur=+process.argv[3];
  const shard=+(process.argv[4]||0),shards=+(process.argv[5]||1);
  const total=Math.round(dur*30);
  const dir=path.join(ROOT,'..','footage',`scene${idx+1}`);
  fs.mkdirSync(dir,{recursive:true});
  let n=0;
  for(let f=0;f<total;f++){
    if(f%shards!==shard)continue;
    await page.evaluate((i,tt,d)=>window.renderScene(i,tt,d),idx,f/30,dur);
    await page.screenshot({path:path.join(dir,`frame_${String(f).padStart(4,'0')}.jpg`),type:'jpeg',quality:87});
    n++;if(n%60===0)console.log(`scene${idx+1} shard${shard} ${n} frames ${((Date.now()-t0)/1000).toFixed(0)}s`);
  }
  console.log(`scene${idx+1} shard${shard}/${shards}: ${n} frames in ${((Date.now()-t0)/1000).toFixed(1)}s`);
  await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
