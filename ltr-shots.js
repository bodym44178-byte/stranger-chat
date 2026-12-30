const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const times=(process.env.TIMES||'1200,3000,4400,5600,6600').split(',').map(Number);
const OUT=process.env.OUT||'/tmp/ltr';
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--font-render-hinting=none','--force-color-profile=srgb','--hide-scrollbars'],headless:'new'});
for(const t of times){
  const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.goto('http://127.0.0.1:'+process.env.PORT+'/',{waitUntil:'load',timeout:20000});
  await sleep(900);
  await p.evaluate(()=>document.getElementById('start').click());
  await p.waitForFunction(()=>!document.getElementById('view-search').hidden,{timeout:8000});
  await sleep(300);
  await p.evaluate((t)=>{document.getAnimations().forEach(a=>{a.currentTime=t;a.pause();});},t);
  await sleep(200);
  await p.screenshot({path:OUT+'-'+t+'.png',clip:{x:0,y:120,width:390,height:220}});
  await p.close();
}
await b.close();console.log('shots ok');process.exit(0);})().catch(e=>{console.error('FAILED',e.message);process.exit(1);});
