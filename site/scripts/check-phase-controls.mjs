import {openCampaign} from './battle-navigation.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {standardDesktopViewports} from './desktop-viewports.mjs';
import {installResourceProbe} from './browser-resource-probe.mjs';

async function observeReplay(page, checkpoint, previousCanvas) {
 await page.evaluate(({checkpoint,previousCanvas})=>{
  // Record the first tick and pause at the checkpoint before the runner polls.
  const observation=window.replayObservation={startsAtZero:false,pausedAt:null};
  const observer=new MutationObserver(records=>{
   // Phaser can briefly keep the old canvas connected while the next one starts.
   const canvas=Array.from(document.querySelectorAll('.ab-arena canvas'))
    .find(candidate=>candidate!==previousCanvas&&candidate.dataset.replayTime!==undefined);
   if(!canvas) return;
   const arena=canvas.closest('.ab-arena');
   if(canvas.dataset.replayTime==='0'||records.some(record=>
    record.target===canvas&&record.attributeName==='data-replay-time'&&record.oldValue==='0'
   )) observation.startsAtZero=true;
   if(!checkpoint){
    if(observation.startsAtZero)observer.disconnect();
    return;
   }
   const current=`${arena.dataset.battleWave}/${arena.dataset.battlePhase}`;
   if(current!==checkpoint||canvas.dataset.presentationTime===undefined) return;
   const pauseButton=document.querySelector('.ab-battle-actions button[aria-label="Пауза"]');
   if(!pauseButton) return;
   observer.disconnect();
   pauseButton.click();
   observation.pausedAt=current;
  });
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeOldValue:true,attributeFilter:['data-battle-wave','data-battle-phase','data-replay-time']});
 },{checkpoint,previousCanvas});
}

export async function checkPhaseControls(browser,url,directory){
 // Every checkpoint starts at wave one. Software rendering caps replay progress
 // at 80 ms per frame, so the final wave can take more wall time on CI.
 const replayTimeout=150000;
 const results=[];
 for(const [width,height] of standardDesktopViewports){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];await page.addInitScript(installResourceProbe);page.on('pageerror',error=>errors.push(error.message));
  try{
   await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();
   const profile=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('heroes-summon-fixture')).profile),balance=await page.locator('.ab-tickets').innerText();
   const checkpoints=[[1,'entry'],[1,'fight'],[1,'march'],[2,'entry'],[2,'fight'],[2,'march'],[3,'boss'],[3,'fight']];
   await observeReplay(page,checkpoints[0].join("/"),null);
   await page.getByRole('button',{name:'Образец анимаций · 3 волны',exact:true}).click();
   const canvas=page.locator('.ab-arena canvas');
   // A screen capture of the canvas bounds also captures the pause menu and its backdrop blur.
   const arenaFrame=()=>canvas.evaluate(canvas=>canvas.toDataURL('image/png'));
   const snapshot=()=>canvas.evaluate(canvas=>({replay:canvas.dataset.replayTime,entry:canvas.dataset.entryTime,outro:canvas.dataset.outroTime,presentation:Number(canvas.dataset.presentationTime),paused:canvas.dataset.paused,at:performance.now()}));
   async function pause(){await page.getByRole('button',{name:'Пауза',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.ab-arena canvas')?.dataset.paused==='true');}
   async function speed(value){const other=value===1?2:1;if(await page.getByRole('button',{name:`Скорость ×${other}`,exact:true}).count())await page.getByRole('button',{name:`Скорость ×${other}`,exact:true}).click();}
   async function measure(value){
    await speed(value);await page.getByRole('button',{name:'Продолжить',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.ab-arena canvas')?.dataset.paused==='false');
    const before=await snapshot();await page.waitForTimeout(350);const after=await snapshot();await pause();
    const rate=(after.presentation-before.presentation)/(after.at-before.at);assert.ok(rate>value*.7&&rate<value*1.3,`Actual presentation clock at ×${value}: ${rate}`);return rate;
   }
   for(const [index,[wave,phase]] of checkpoints.entries()){
    await page.waitForFunction(checkpoint=>window.replayObservation?.pausedAt===checkpoint&&document.querySelector('.ab-arena canvas')?.dataset.paused==='true',`${wave}/${phase}`,{timeout:replayTimeout})
     .catch(async error=>{
      const state=await page.evaluate(()=>({
       ...window.replayObservation,
       arena:{...document.querySelector('.ab-arena')?.dataset},
       canvasPaused:document.querySelector('.ab-arena canvas')?.dataset.paused,
       replayTime:document.querySelector('.ab-arena canvas')?.dataset.replayTime,
       hasResult:!!document.querySelector('.ab-battle-result'),
      }));
      throw new Error(`Checkpoint ${wave}/${phase} at ${width}×${height} did not pause: ${JSON.stringify({state,errors})}`,{cause:error});
     });
    await speed(1);await page.waitForTimeout(70);const before=await snapshot(),image=await arenaFrame();await page.waitForTimeout(160);const frozen=await snapshot();
    for(const key of ['replay','entry','outro','presentation'])assert.equal(frozen[key],before[key],`${wave}/${phase}: frozen ${key}`);
    assert.equal(await arenaFrame()===image,true,`${wave}/${phase}: paused geometry and particles`);
    await page.getByRole('button',{name:'Звук включён',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Звук выключен',exact:true}).getAttribute('aria-pressed'),'false');
    await page.getByRole('button',{name:'Звук выключен',exact:true}).click();const scheduled=await page.evaluate(()=>window.resourceProbe.scheduledSounds);await page.waitForTimeout(80);assert.equal(await page.evaluate(()=>window.resourceProbe.scheduledSounds),scheduled,'Unmuting while paused must not schedule sound');
    const twice=await measure(2),normal=await measure(1);assert.ok(twice/normal>1.4);
    if(wave===1&&phase==='entry')assert.ok(await arenaFrame()!==image,'Arena pixels change when playback resumes');
    await page.screenshot({path:fileURLToPath(new URL(`phase-${wave}-${phase}-${width}.png`,directory))});
    const previous=await canvas.elementHandle();
    const nextCheckpoint=checkpoints[index+1];
    await observeReplay(page,nextCheckpoint?.join("/")??null,previous);
    await page.getByRole('button',{name:'Начать запись заново',exact:true}).click();
    await page.waitForFunction(element=>!element.isConnected,previous);
    await page.waitForFunction(()=>window.replayObservation?.startsAtZero===true)
     .catch(async error=>{
      const state=await page.evaluate(()=>({
       ...window.replayObservation,
       canvases:Array.from(document.querySelectorAll('.ab-arena canvas'),canvas=>({
        replayTime:canvas.dataset.replayTime,
        presentationTime:canvas.dataset.presentationTime,
        paused:canvas.dataset.paused,
       })),
      }));
      throw new Error(`Restart after ${wave}/${phase} at ${width}×${height} missed the opening frame: ${JSON.stringify({state,errors})}`,{cause:error});
     });
    await previous.dispose();
    assert.equal(await page.locator('.ab-arena canvas').count(),1);assert.equal(await page.locator('.ab-tickets').innerText(),balance);assert.deepEqual(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('heroes-summon-fixture')).profile),profile);
    await page.waitForTimeout(40);assert.ok(await page.evaluate(()=>window.resourceProbe.contexts.size<=1));
    results.push({width,height,wave,phase,pause:true,sound:true,normalRate:normal,twiceRate:twice,replay:true});
    await speed(2);
   }
   await page.getByRole('heading',{name:'ПОБЕДА',exact:true}).waitFor({timeout:replayTimeout});const ended=await snapshot();await page.waitForTimeout(180);assert.equal((await snapshot()).presentation,ended.presentation);
   const finishedCanvas=await canvas.elementHandle();
   await observeReplay(page,null,finishedCanvas);
   await page.getByRole('button',{name:'Повторить запись',exact:true}).click();
   await page.waitForFunction(()=>window.replayObservation?.startsAtZero===true);
   await finishedCanvas.dispose();
   await openCampaign(page);await page.waitForFunction(()=>window.resourceProbe.contexts.size===0&&window.resourceProbe.frames.size===0);
   assert.deepEqual(errors,[]);console.log(`Phase controls passed ${width}×${height}: eight phase checkpoints, frozen geometry, actual ×1/×2 clock, mute and restart from every phase`);
  }catch(error){await page.screenshot({path:fileURLToPath(new URL(`phase-controls-failure-${width}.png`,directory))});throw error;}finally{await page.close();}
 }
 writeFileSync(new URL('phase-controls.json',directory),JSON.stringify(results,null,2));
}
