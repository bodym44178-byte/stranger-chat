const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--hide-scrollbars'],headless:'new'});
for(const t of (process.env.TIMES||'7200').split(',').map(Number)){
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await p.goto(process.env.URL||'http://127.0.0.1:3407/',{waitUntil:'load',timeout:20000});await sleep(1500);
await p.evaluate(()=>document.getElementById('start').click());await sleep(800);
await p.evaluate((t)=>{document.getAnimations().forEach(a=>{a.currentTime=t;a.pause();});},t);await sleep(250);
await p.screenshot({path:'/tmp/one-'+t+'.png',clip:{x:0,y:280,width:390,height:220}});await p.close();}
await b.close();console.log('ok');process.exit(0);})().catch(e=>{console.error('FAILED',e.message);process.exit(1);});
