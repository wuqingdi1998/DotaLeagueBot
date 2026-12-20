import {openCampaign} from './battle-navigation.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {nativeTestBrowser} from './native-test-browser.mjs';
import {installResourceProbe} from './browser-resource-probe.mjs';

export async function checkNativeVisibility(url,directory){
 const native=await nativeTestBrowser(directory),page=native.context.pages()[0],checks=[];
 await page.addInitScript(installResourceProbe);
 try{
  await page.goto(url);const session=await native.context.newCDPSession(page),{windowId}=await session.send('Browser.getWindowForTarget');
  async function hideAndRestore(scene){
   await page.bringToFront();await page.waitForFunction(()=>window.resourceProbe.sources.size>0);
   const before=await page.evaluate(()=>({state:document.visibilityState,sounds:window.resourceProbe.sources.size,scheduled:window.resourceProbe.scheduledSounds}));
   assert.equal(before.state,'visible');assert.ok(before.sounds>0);
   assert.equal(await page.evaluate(()=>Object.hasOwn(document,'hidden')||Object.hasOwn(document,'visibilityState')),false,'Native visibility properties must not be replaced');
   await session.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'minimized'}});
   await page.waitForFunction(()=>document.hidden&&document.visibilityState==='hidden',null,{polling:100});
   await page.waitForTimeout(150);
   const hidden=await page.evaluate(()=>({state:document.visibilityState,sounds:window.resourceProbe.sources.size,scheduled:window.resourceProbe.scheduledSounds,time:document.querySelector('.ab-arena canvas')?.dataset.replayTime}));
   await page.waitForTimeout(1100);
   const after=await page.evaluate(()=>({sounds:window.resourceProbe.sources.size,scheduled:window.resourceProbe.scheduledSounds,time:document.querySelector('.ab-arena canvas')?.dataset.replayTime}));
   assert.equal(hidden.sounds,0);assert.equal(after.sounds,0);assert.equal(after.scheduled,hidden.scheduled);
   if(scene==='battle')assert.equal(after.time,hidden.time,'A real hidden battle must pause rather than finish unseen');
   await session.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'normal'}});await page.bringToFront();
   await page.waitForFunction(()=>!document.hidden&&document.visibilityState==='visible');
   if(scene==='battle'){
    const restored=Number(await page.locator('.ab-arena canvas').getAttribute('data-replay-time'));
    assert.ok(restored-Number(after.time)<250,'Returning must not consume the whole hidden interval');
    await page.waitForTimeout(350);assert.ok(Number(await page.locator('.ab-arena canvas').getAttribute('data-replay-time'))>restored);
   }
   checks.push({scene,before,hidden,after,returned:await page.evaluate(()=>document.visibilityState)});
  }
  await page.getByRole('button',{name:'Призыв',exact:true}).click();await page.getByRole('button',{name:'Призвать 1 · 1 оск.',exact:true}).click();await page.locator('.ab-summon-opening').waitFor();
  await hideAndRestore('summon');await page.getByRole('button',{name:'Продолжить',exact:true}).waitFor();await page.getByRole('button',{name:'Продолжить',exact:true}).click();
  assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('heroes-summon-fixture')).history.filter(entry=>entry.action==='summon').length),1);
  assert.equal(await page.locator('.ab-tickets').innerText(),'✦ 9 синих · 0 золотых');
  await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:'Образец анимаций · 3 волны',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.ab-arena')?.dataset.battlePhase==='fight');await page.locator('.ab-arena canvas').click();
  await hideAndRestore('battle');
  await openCampaign(page);
  await page.waitForFunction(()=>window.resourceProbe.contexts.size===0&&window.resourceProbe.sources.size===0);
  const visibility=await page.evaluate(()=>window.resourceProbe.visibility);assert.ok(visibility.filter(event=>event.state==='hidden').length>=2);
  writeFileSync(new URL('native-visibility.json',directory),JSON.stringify({method:'Native Chromium window minimization via Browser.setWindowBounds; no visibility emulation or property replacement',checks,visibility},null,2));
  console.log('Native visibility: OS window minimized and restored for summon and battle; real hidden/visible events, stopped sound, paused time and no duplicate summon verified');
 }finally{await native.close();}
}
