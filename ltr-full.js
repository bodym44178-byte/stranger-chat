const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--hide-scrollbars'],headless:'new'});
for(const t of [1600,3200,5200,7000]){
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await p.goto('http://127.0.0.1:3391/',{waitUntil:'load',timeout:20000});await sleep(1500);
await p.evaluate(()=>document.getElementById('start').click());await sleep(800);
await p.evaluate((t)=>{document.getAnimations().forEach(a=>{a.currentTime=t;a.pause();});},t);await sleep(200);
await p.screenshot({path:'/tmp/lf-'+t+'.png',clip:{x:0,y:250,width:390,height:420}});await p.close();}
await b.close();console.log('ok');process.exit(0);})().catch(e=>{console.error('FAILED',e.message);process.exit(1);});
