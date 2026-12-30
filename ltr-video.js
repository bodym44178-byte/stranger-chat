const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--hide-scrollbars','--font-render-hinting=none','--force-color-profile=srgb'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await p.goto(process.env.URL||'http://127.0.0.1:3392/',{waitUntil:'load',timeout:25000});await sleep(1500);
await p.evaluate(()=>document.getElementById('start').click());await sleep(900);
const rec=await p.screencast({path:'/tmp/ltr.webm',ffmpegPath:'/opt/instinct/media/bin/ffmpeg'});
await sleep(9500);await rec.stop();
await b.close();console.log('rec ok');process.exit(0);})().catch(e=>{console.error('FAILED',e.message);process.exit(1);});
