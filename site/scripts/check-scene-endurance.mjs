import {openCampaign} from './battle-navigation.mjs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFileSync} from 'node:fs';
import {installResourceProbe,readResources,listenerInventory} from './browser-resource-probe.mjs';

export async function checkSceneEndurance(browser,url,directory){
 const duration=Number(process.env.HEROES_SOAK_MS??600000),page=await browser.newPage({viewport:{width:1366,height:768}}),samples=[],errors=[];
 await page.addInitScript(installResourceProbe);page.on('pageerror',error=>errors.push(error.message));
 assert.ok(Number.isFinite(duration)&&duration>=30000,'Endurance duration must be at least 30 seconds; default qualification is ten minutes');
 const session=await page.context().newCDPSession(page),started=Date.now();let cycles=0,bastionVisits=0,baseline,baselineListeners;
 try{
  await page.goto(url);
  while(Date.now()-started<duration||cycles<12){
   await page.getByRole('button',{name:'Призыв',exact:true}).click();await page.locator('.ab-shrine-stage canvas').waitFor();await page.waitForTimeout(650);
   if(cycles%5===0&&await page.getByRole('button',{name:'Призвать 1 · 1 оск.',exact:true}).isEnabled()){
    await page.getByRole('button',{name:'Призвать 1 · 1 оск.',exact:true}).click();await page.locator('.ab-summon-opening').waitFor();await page.waitForTimeout(180);
    await page.getByRole('button',{name:'Пропустить',exact:true}).click();await page.getByRole('button',{name:'Продолжить',exact:true}).click();
   }
   await openCampaign(page);await page.waitForTimeout(100);
   await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:'Образец анимаций · 3 волны',exact:true}).click();
   await page.locator('.ab-arena canvas').waitFor();await page.locator('.ab-arena canvas').click();await page.waitForTimeout(1100);
   await openCampaign(page);await page.waitForTimeout(250);cycles++;
   if(cycles%3===0){await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бастион',exact:true}).click();await page.locator('.ab-bastion-canvas canvas').waitFor();await page.getByRole('button',{name:'Цепочка атак',exact:true}).click();await page.waitForTimeout(600);await openCampaign(page);await page.waitForTimeout(200);bastionVisits++;}
   const resources=await readResources(page,session);
   for(const key of ['canvases','audioContexts','sounds','animationFrames','timeouts','intervals','resizeObservers'])assert.equal(resources[key],0,`Unreleased ${key} after cycle ${cycles}`);
   if(cycles===20){baseline=resources;baselineListeners=await listenerInventory(session);}
   if(baseline){
    assert.ok(resources.listeners<=baseline.listeners+4,`Listeners accumulating: ${resources.listeners} / ${baseline.listeners}`);
    assert.ok(resources.nodes<=baseline.nodes+40,`Detached DOM nodes accumulating: ${resources.nodes} / ${baseline.nodes}`);
    assert.ok(resources.documents<=baseline.documents+1);
    assert.ok(resources.heapBytes<=baseline.heapBytes+12*1024*1024,'Retained JavaScript heap grows beyond warm cache allowance');
   }
   if(cycles%10===0){samples.push({cycles,elapsedMs:Date.now()-started,...resources});console.log('Endurance checkpoint',JSON.stringify(samples.at(-1)));writeFileSync(new URL('scene-endurance.json',directory),JSON.stringify({complete:false,requestedMs:duration,samples},null,2));}
  }
  assert.deepEqual(errors,[]);const result={complete:true,requestedMs:duration,elapsedMs:Date.now()-started,cycles,sceneVisits:cycles*2+bastionVisits,bastionVisits,baseline,final:await readResources(page,session),samples,errors};
  writeFileSync(new URL('scene-endurance.json',directory),JSON.stringify(result,null,2));console.log('Endurance passed',JSON.stringify({elapsedMs:result.elapsedMs,cycles,sceneVisits:result.sceneVisits,final:result.final}));
 }catch(error){await page.screenshot({path:fileURLToPath(new URL('endurance-failure.png',directory))});let snapshot='';const chunk=event=>snapshot+=event.chunk;session.on('HeapProfiler.addHeapSnapshotChunk',chunk);await session.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false});session.off('HeapProfiler.addHeapSnapshotChunk',chunk);writeFileSync(new URL('endurance-failure.heapsnapshot',directory),snapshot);writeFileSync(new URL('scene-endurance-failure.json',directory),JSON.stringify({cycles,elapsedMs:Date.now()-started,samples,current:await readResources(page,session),baselineListeners,listeners:await listenerInventory(session),error:String(error)},null,2));throw error;}finally{await page.close();}
}
