import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFileSync} from 'node:fs';
import {desktopViewports} from './desktop-viewports.mjs';

export async function checkMlaPriorities(browser,url,directory){
 const results=[],errors=[];
 for(const chapter of [1,2,3])for(const [width,height]of desktopViewports){
  const page=await browser.newPage({viewport:{width,height}});page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(`${url}?stage-review=${chapter}`);const canvas=page.locator('.ab-arena canvas');await canvas.waitFor();await page.waitForFunction(()=>document.querySelector('.ab-arena')?.dataset.battlePhase==='fight');
   await page.getByRole('button',{name:'Пауза',exact:true}).click();await page.waitForTimeout(160);
   const read=()=>canvas.evaluate(canvas=>({camera:JSON.parse(canvas.dataset.stageCamera),walkers:JSON.parse(canvas.dataset.walkers),time:canvas.dataset.replayTime})),before=await read();
   for(const actor of before.walkers){assert.ok(actor.root.y>=before.camera.ground.far-2&&actor.root.y<=before.camera.ground.near+2,`${chapter}/${width}: ${actor.hero} feet outside painted ground`);if(!actor.isDead&&actor.footError!==undefined)assert.ok(actor.footError<.5,`${actor.hero}: feet not anchored`);}
   await page.getByRole('button',{name:'Продолжить',exact:true}).click();
   const live=await page.evaluate(()=>new Promise(resolve=>{const frames=[];const read=()=>{frames.push(JSON.parse(document.querySelector('.ab-arena canvas').dataset.walkers));if(frames.length>=45)resolve(frames);else requestAnimationFrame(read);};requestAnimationFrame(read);}));
   let drift=0,contacts=0;for(let frame=1;frame<live.length;frame++)for(let actor=0;actor<live[frame].length;actor++){const a=live[frame-1][actor],b=live[frame][actor];if(b.isDead||!b.feet||a.facing!==b.facing)continue;assert.ok(b.footError<.5,`${b.hero}: live IK`);for(let foot=0;foot<2;foot++)if(a.planted[foot]&&b.planted[foot]){contacts++;drift=Math.max(drift,Math.hypot(a.feet[foot].x-b.feet[foot].x,a.feet[foot].y-b.feet[foot].y));}}
   assert.ok(contacts>20);assert.ok(drift<.5,`Live diagonal steps drift ${drift}`);
   await page.screenshot({path:fileURLToPath(new URL(`mla-ground-${chapter}-${width}.png`,directory))});await page.getByRole('button',{name:'Пауза',exact:true}).click();await page.waitForTimeout(100);const paused=await read();
   // A slow renderer may still be showing the preceding viewport after a fixed delay.
   const waitForScale=restored=>page.waitForFunction(({scale,restored})=>{
    const data=document.querySelector('.ab-arena canvas')?.dataset.stageCamera;
    return !!data&&(JSON.parse(data).scale===scale)===restored;
   },{scale:paused.camera.scale,restored},{timeout:10000});
   await page.setViewportSize({width:width-100,height:height-50});await waitForScale(false);
   await page.setViewportSize({width,height});await waitForScale(true);const restored=await read();
   assert.equal(restored.time,paused.time);assert.equal(restored.camera.scale,paused.camera.scale);assert.deepEqual(restored.camera.ground,paused.camera.ground);
   for(let i=0;i<paused.walkers.length;i++)assert.ok(Math.hypot(paused.walkers[i].root.x-restored.walkers[i].root.x,paused.walkers[i].root.y-restored.walkers[i].root.y)<1,'Resize must restore the same pose origin');
   results.push({chapter,width,height,ground:true,resize:true,liveDrift:drift,liveContacts:contacts,scale:restored.camera.scale});
  }finally{await page.close();}
 }
 const page=await browser.newPage({viewport:{width:1366,height:768}});page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Движения',exact:true}).click();const canvas=page.locator('.ab-motion-canvas canvas');await canvas.waitFor();
  const walking=[];
  for(const mirrored of [false,true]){
   if(mirrored)await page.getByRole('button',{name:'Лицом влево',exact:true}).click();await page.getByRole('button',{name:'Ходьба',exact:true}).click();await page.waitForTimeout(450);
   const frames=await page.evaluate(()=>new Promise(resolve=>{const frames=[];const read=()=>{frames.push(JSON.parse(document.querySelector('.ab-motion-canvas canvas').dataset.walkers));if(frames.length>=60)resolve(frames);else requestAnimationFrame(read);};requestAnimationFrame(read);}));
   for(const hero of ['iskra','ruta','orion','selena']){
    let drift=0,contacts=0,maxError=0;for(let i=1;i<frames.length;i++){const a=frames[i-1].find(u=>u.hero===hero),b=frames[i].find(u=>u.hero===hero);maxError=Math.max(maxError,b.footError);for(let foot=0;foot<2;foot++)if(a.planted[foot]&&b.planted[foot]){contacts++;drift=Math.max(drift,Math.hypot(a.feet[foot].x-b.feet[foot].x,a.feet[foot].y-b.feet[foot].y));}}
    assert.ok(contacts>20);assert.ok(drift<.5,`${hero}: stance slides ${drift}`);assert.ok(maxError<.5,`${hero}: foot IK error ${maxError}`);walking.push({hero,mirrored,drift,maxError,contacts});
   }
   await page.screenshot({path:fileURLToPath(new URL(`mla-walking-${mirrored?'left':'right'}.png`,directory))});
  }
  results.push({walking});assert.deepEqual(errors,[]);writeFileSync(new URL('mla-priorities.json',directory),JSON.stringify({results,errors},null,2));console.log('MLA priorities: nine arena/viewport combinations, resize and eight planted walking checks passed');
 }finally{await page.close();}
}
