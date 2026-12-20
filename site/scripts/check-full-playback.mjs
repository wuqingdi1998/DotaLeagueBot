import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';

/** Record the complete fixture, including every wave, at its normal speed. */
export async function checkFullPlayback(browser,url,directory){
 const results=[];
 for(const [name,label] of [['duel','Дуэль Бастиона · без наград'],['equal','Равный бой · 3 волны']])for(const effects of [true,false]){
  const page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
   await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:label,exact:true}).click();
   const canvas=page.locator('.ab-arena canvas');await canvas.waitFor();
   await page.getByRole('button',{name:'Пауза',exact:true}).click();
   // Restart through the real replay control, then pause before capturing.
   await page.getByRole('button',{name:'Начать запись заново',exact:true}).click();await canvas.waitFor();await page.getByRole('button',{name:'Пауза',exact:true}).click();
   if(!effects)await page.getByRole('button',{name:'Эффекты и полосы включены',exact:true}).click();
   await page.waitForFunction(expected=>document.querySelector('.ab-arena canvas')?.dataset.effectsEnabled===String(expected),effects);
   const duration=Number(await canvas.getAttribute('data-duration'));
   assert.ok(duration>0&&duration<300000);
   await page.evaluate(()=>{
    const canvas=document.querySelector('.ab-arena canvas');window.fullParts=[];window.fullSamples=[];window.fullRecorder=new MediaRecorder(canvas.captureStream(60),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:8000000});
    window.fullRecorder.ondataavailable=event=>window.fullParts.push(event.data);
    window.fullDone=new Promise(resolve=>{window.fullRecorder.onstop=async()=>{const blob=new Blob(window.fullParts),reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob);};});
    window.fullRecorder.start();let last=-1;
    function inspect(){const time=Number(canvas.dataset.replayTime),duration=Number(canvas.dataset.duration);if(time-last>=1000||time>=duration){last=time;window.fullSamples.push({time,checks:Number(canvas.dataset.contactChecks),miss:Number(canvas.dataset.contactPixelMiss),hidden:Number(canvas.dataset.contactHidden),living:JSON.parse(canvas.dataset.livingCounts)});}if(time>=duration){window.fullRecorder.stop();return;}requestAnimationFrame(inspect);}requestAnimationFrame(inspect);
   });
   await page.getByRole('button',{name:'Вернуться в бой',exact:true}).click();
   // Bound each wait to keep progress visible while a long recording runs.
   for(let elapsed=0;elapsed<duration+15000;elapsed+=15000){
    if(await page.evaluate(()=>window.fullRecorder.state==='inactive'))break;
    await page.waitForTimeout(Math.min(15000,duration+15000-elapsed));
    console.log(`${name} ${effects?'effects':'clean'}: recording complete playback`);
   }
   assert.equal(await page.evaluate(()=>window.fullRecorder.state),'inactive','playback must reach its recorded end');
   const encoded=await page.evaluate(()=>window.fullDone),samples=await page.evaluate(()=>window.fullSamples),last=samples.at(-1);
   assert.equal(last.time,duration);assert.ok(last.checks>0);assert.ok(samples.every(sample=>sample.miss<=1&&sample.hidden===0));assert.deepEqual(errors,[]);
   const file=`battle-${name}-full-${effects?'effects':'clean'}.webm`;writeFileSync(new URL(file,directory),Buffer.from(encoded,'base64'));results.push({name,effects,duration,file,samples,errors});
   writeFileSync(new URL('full-playback.json',directory),JSON.stringify(results,null,2));console.log(`${file}: full ${duration}ms passed`);
  }finally{await page.close();}
 }
}
