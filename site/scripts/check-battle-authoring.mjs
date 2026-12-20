import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFileSync} from 'node:fs';

async function saveCanvas(canvas,path){const url=await canvas.evaluate(canvas=>canvas.toDataURL('image/png'));writeFileSync(path,Buffer.from(url.split(',')[1],'base64'));}

export async function checkBattleAuthoring(browser,url,directory){
 const results=[],selected=process.argv.find(value=>value.startsWith('--case='))?.slice(7);
 const cases=[['duel','Дуэль Бастиона · без наград',2],['crowd','Плотный бой · без наград',10],['last-enemy','Пятеро против последнего · без наград',6],['equal','Равный бой · 3 волны',10]];
 for(const [name,label,count] of cases.filter(([name])=>(!process.argv.includes('--equal-only')||name==='equal')&&(!selected||name===selected))){
  const page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  try{
   await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:label,exact:true}).click();
   const canvas=page.locator('.ab-arena canvas');await canvas.waitFor();
   await page.waitForFunction(()=>Number(document.querySelector('.ab-arena canvas')?.dataset.replayTime)>1500);
   const initial=JSON.parse(await canvas.getAttribute('data-living-counts'));assert.equal(initial.reduce((a,b)=>a+b),count);if(name==='last-enemy')assert.deepEqual(initial,[5,1]);
   if(process.argv.includes('--performance-only')){
    if(process.argv.includes('--late-performance'))await page.waitForFunction(()=>Number(document.querySelector('.ab-arena canvas')?.dataset.replayTime)>=14000,{},{timeout:20000});
    const timing=await page.evaluate(()=>new Promise(resolve=>{const intervals=[];let last;const start=performance.now();function frame(time){if(last!==undefined)intervals.push(time-last);last=time;if(time-start<4000)requestAnimationFrame(frame);else{intervals.sort((a,b)=>a-b);resolve({frames:intervals.length,median:intervals[Math.floor(intervals.length*.5)],p95:intervals[Math.floor(intervals.length*.95)],p99:intervals[Math.floor(intervals.length*.99)],over50:intervals.filter(t=>t>50).length,over100:intervals.filter(t=>t>100).length});}}requestAnimationFrame(frame);}));
    timing.renderer=await canvas.getAttribute('data-renderer');timing.browser=process.argv.includes('--native-performance')?'native-window':'headless';timing.interval=process.argv.includes('--late-performance')?'14–18 seconds':'opening';timing.comparison=process.argv.includes('--baseline-action-search')?'before event-search indexing, same current art and routes':'current event-search index';writeFileSync(new URL(`battle-performance-${process.argv.includes('--gpu-renderer')?'gpu':process.argv.includes('--baseline-action-search')?'before':'after'}-${name}.json`,directory),JSON.stringify(timing,null,2));console.log(name,'playback performance',JSON.stringify(timing));if(!process.argv.includes('--baseline-action-search'))assert.ok(timing.median<20&&timing.p99<35&&timing.over100===0,'60 Hz desktop playback budget: median <20ms, p99 <35ms, no >100ms stalls');continue;
   }
   await page.evaluate(()=>{const c=document.querySelector('.ab-arena canvas');window.reviewVideoParts=[];window.reviewVideo=new MediaRecorder(c.captureStream(60),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:8000000});window.reviewVideo.ondataavailable=e=>window.reviewVideoParts.push(e.data);window.reviewVideo.start();});
   const timings=[];
   for(const speed of ['1','0.25','2']){
    await page.getByRole('button',{name:'Пауза',exact:true}).click();await page.getByRole('combobox',{name:'Темп просмотра боя'}).selectOption(speed);await page.getByRole('button',{name:'Вернуться в бой',exact:true}).click();
    timings.push(await page.evaluate(()=>new Promise(resolve=>{const intervals=[];let last;const start=performance.now();function frame(time){if(last!==undefined)intervals.push(time-last);last=time;if(time-start<3000)requestAnimationFrame(frame);else{intervals.sort((a,b)=>a-b);resolve({frames:intervals.length,median:intervals[Math.floor(intervals.length*.5)],p99:intervals[Math.floor(intervals.length*.99)],over50:intervals.filter(t=>t>50).length});}}requestAnimationFrame(frame);})));
   }
   await page.getByRole('button',{name:'Пауза',exact:true}).click();
   const video=await page.evaluate(()=>new Promise(resolve=>{window.reviewVideo.onstop=async()=>resolve(Array.from(new Uint8Array(await new Blob(window.reviewVideoParts).arrayBuffer())));window.reviewVideo.stop();}));writeFileSync(new URL(`battle-${name}-speeds.webm`,directory),Buffer.from(video));
   await page.getByRole('combobox',{name:'Темп просмотра боя'}).selectOption('1');await page.getByRole('button',{name:'Вернуться в бой',exact:true}).click();
   const profiler=process.argv.includes('--cpu')?await page.context().newCDPSession(page):undefined;if(profiler){await profiler.send('Profiler.enable');await profiler.send('Profiler.start');}
   const playbackTiming=await page.evaluate(()=>new Promise(resolve=>{const intervals=[];let last;const start=performance.now();function frame(time){if(last!==undefined)intervals.push(time-last);last=time;if(time-start<3000)requestAnimationFrame(frame);else{intervals.sort((a,b)=>a-b);resolve({frames:intervals.length,median:intervals[Math.floor(intervals.length*.5)],p99:intervals[Math.floor(intervals.length*.99)],over50:intervals.filter(t=>t>50).length});}}requestAnimationFrame(frame);}));
   if(profiler){const profile=await profiler.send('Profiler.stop');writeFileSync(new URL(`battle-${name}.cpuprofile`,directory),JSON.stringify(profile.profile));await profiler.detach();}
   if(name==='equal')await page.waitForFunction(()=>Number(document.querySelector('.ab-arena canvas')?.dataset.replayTime)>=22000,{},{timeout:30000});
   await page.getByRole('button',{name:'Пауза',exact:true}).click();await page.waitForTimeout(100);
   const time=await canvas.getAttribute('data-replay-time');
   for(const appearance of ['color','gray','silhouette']){
    await page.getByRole('combobox',{name:'Вид фигур боя'}).selectOption(appearance);
    if(appearance==='color')await saveCanvas(canvas,fileURLToPath(new URL(`battle-${name}-effects.png`,directory)));
    const effects=page.getByRole('button',{name:'Эффекты и полосы включены',exact:true});if(await effects.count())await effects.click();
    await page.waitForFunction(a=>document.querySelector('.ab-arena canvas')?.dataset.appearance===a&&document.querySelector('.ab-arena canvas')?.dataset.effectsEnabled==='false',appearance);
    assert.equal(await canvas.getAttribute('data-effect-layers-visible'),'false','disabled inspection effects must hide existing paused numbers too');
    assert.equal(await canvas.getAttribute('data-replay-time'),time,'inspection must preserve the paused combat frame');
    await saveCanvas(canvas,fileURLToPath(new URL(`battle-${name}-${appearance}.png`,directory)));
   }
   const state=await canvas.evaluate(c=>({time:Number(c.dataset.replayTime),pixelMiss:Number(c.dataset.contactPixelMiss),hidden:Number(c.dataset.contactHidden??0),pixelWorst:c.dataset.contactPixelWorst,checks:Number(c.dataset.contactChecks),shields:Number(c.dataset.shieldCount),objects:Number(c.dataset.sceneObjects),living:JSON.parse(c.dataset.livingCounts)}));
   assert.ok(state.checks>0);assert.equal(state.hidden,0,`${name}: contact hidden by a turn drawing`);assert.ok(state.pixelMiss<=1,`${name}: ${state.pixelWorst}`);assert.deepEqual(errors,[]);

   results.push({name,state,timings,playbackTiming,errors});console.log(name,JSON.stringify({state,playbackTiming}));
  }catch(error){await page.screenshot({path:fileURLToPath(new URL(`battle-${name}-failure.png`,directory))});throw error;}finally{await page.close();}
 }
 if(!process.argv.includes('--performance-only'))writeFileSync(new URL('battle-authoring.json',directory),JSON.stringify(results,null,2));console.log('Battle authoring',JSON.stringify(results));
}
