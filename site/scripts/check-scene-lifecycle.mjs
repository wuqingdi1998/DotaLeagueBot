import {openCampaign} from './battle-navigation.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

/** Isolated fixture: visibility events exercise app cleanup without touching a player. */
export async function checkSceneLifecycle(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[],metrics={};
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>{
  const probe=window.sceneProbe={contexts:[],sources:new Set(),frames:[],longTasks:[],scheduled:0};
  const Native=window.AudioContext;
  window.AudioContext=class extends Native{
   constructor(...args){super(...args);probe.contexts.push(this);}
   createOscillator(){return track(super.createOscillator());}
   createBufferSource(){return track(super.createBufferSource());}
  };
  function track(source){const start=source.start.bind(source);source.start=(...args)=>{probe.scheduled++;probe.sources.add(source);source.addEventListener('ended',()=>probe.sources.delete(source),{once:true});return start(...args);};return source;}
  const native=window.requestAnimationFrame.bind(window);let last=0;
  window.requestAnimationFrame=callback=>native(time=>{if(last&&time!==last)probe.frames.push(time-last);last=time;callback(time);});
  new PerformanceObserver(list=>probe.longTasks.push(...list.getEntries().map(entry=>({duration:entry.duration,start:entry.startTime})))).observe({entryTypes:['longtask']});
 });
 async function sample(name){
  await page.evaluate(()=>{window.sceneProbe.frames=[];window.sceneProbe.longTasks=[];});
  await page.waitForTimeout(1800);
  metrics[name]=await page.evaluate(()=>{const p=window.sceneProbe,frames=p.frames.filter(value=>value>0).sort((a,b)=>a-b);return {samples:frames.length,medianFrameMs:frames[Math.floor(frames.length*.5)],p95FrameMs:frames[Math.floor(frames.length*.95)],longTasks:p.longTasks.length,renderer:document.querySelector('.ab-arena canvas')?.dataset.renderer??'Canvas2D',activeSources:[...p.sources].filter(source=>source.context.state!=='closed').length,openAudioContexts:p.contexts.filter(context=>context.state!=='closed').length};});
  assert.ok(metrics[name].samples>=10,'Scene must keep rendering');assert.ok(metrics[name].activeSources<=24);assert.ok(metrics[name].openAudioContexts<=1);
 }
 async function visibility(isHidden){
  await page.evaluate(value=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>value});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>value?'hidden':'visible'});document.dispatchEvent(new Event('visibilitychange'));},isHidden);
 }
 async function hiddenSound(){
  await visibility(true);await page.waitForTimeout(150);
  const before=await page.evaluate(()=>window.sceneProbe.scheduled);await page.waitForTimeout(350);
  assert.equal(await page.evaluate(()=>window.sceneProbe.scheduled),before,'Hidden tab must not schedule new voices');
  assert.equal(await page.evaluate(()=>window.sceneProbe.sources.size),0,'Voices must stop on hiding');
  await visibility(false);await page.waitForTimeout(150);
 }
 try{
  await page.goto(url);
  for(let index=0;index<4;index++){
   await page.getByRole('button',{name:'Призыв',exact:true}).click();await page.locator('.ab-shrine-stage canvas').waitFor();
   if(index===0)await sample('summonIdle');
   await openCampaign(page);
   assert.equal(await page.locator('canvas').count(),0);
   await page.waitForFunction(()=>window.sceneProbe.contexts.every(context=>context.state==='closed'));
  }
  await page.getByRole('button',{name:'Призыв',exact:true}).click();await page.getByRole('button',{name:'Призвать 10 · 10 оск.',exact:true}).click();
  await page.locator('.ab-summon-slot.is-opening').waitFor();await sample('summonOpening');await hiddenSound();
  await page.getByRole('button',{name:'Пропустить и открыть все',exact:true}).click();
  await page.getByRole('button',{name:'Продолжить',exact:true}).click();
  await openCampaign(page);
  await page.waitForFunction(()=>window.sceneProbe.contexts.every(context=>context.state==='closed'));
  for(let index=0;index<3;index++){
   await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:'Образец анимаций · 3 волны',exact:true}).click();
   await page.locator('.ab-arena canvas').waitFor();await page.locator('.ab-arena canvas').click();
   if(index===0){await page.waitForFunction(()=>document.querySelector('.ab-arena')?.getAttribute('data-battle-phase')==='fight');await page.waitForTimeout(1500);await sample('battle');await hiddenSound();}
   await openCampaign(page);
   await page.waitForFunction(()=>window.sceneProbe.contexts.every(context=>context.state==='closed'));
   assert.equal(await page.locator('canvas').count(),0);
  }
  await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>[...window.sceneProbe.sources].filter(source=>source.context.state!=='closed').length),0);assert.deepEqual(errors,[]);
  writeFileSync(new URL('desktop-performance.json',directory),JSON.stringify({viewport:[1920,1080],visibility:'synthetic visibilitychange; not OS minimization',environment:'Playwright Chromium automated fixture; not target hardware certification',metrics},null,2));
  console.log('Desktop lifecycle: repeated scenes, canvas/audio cleanup, simulated tab visibility and frame timings verified',JSON.stringify(metrics));
 }catch(error){await page.screenshot({path:fileURLToPath(new URL('scene-lifecycle-failure.png',directory))});throw error;}finally{await page.close();}
}
