const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--hide-scrollbars'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await p.goto(process.env.URL||'http://127.0.0.1:3415/',{waitUntil:'load',timeout:20000});await sleep(1500);
await p.evaluate(()=>document.getElementById('start').click());await sleep(800);
await p.evaluate((t)=>{document.getAnimations().forEach(a=>{a.currentTime=t;a.pause();});},Number(process.env.T||7200));await sleep(250);
await p.screenshot({path:process.env.OUT||'/tmp/full390.png'});
const r=await p.evaluate(()=>{const e=document.querySelector('.meet');const b=e.getBoundingClientRect();return {x:Math.round(b.x),w:Math.round(b.width)};});
console.log(JSON.stringify(r));await b.close();process.exit(0);})().catch(e=>{console.error('FAILED',e.message);process.exit(1);});
