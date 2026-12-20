import {openCampaign} from './battle-navigation.mjs';
import {desktopViewports} from './desktop-viewports.mjs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
export async function checkCombatResize(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>{const Native=window.AudioContext;window.resizeAudioContexts=[];window.AudioContext=class extends Native{constructor(...args){super(...args);window.resizeAudioContexts.push(this);}};});
 const preview=async()=>{await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:'Образец анимаций · 3 волны',exact:true}).click();await page.locator('.ab-arena canvas').waitFor();};
 try{
  await page.goto(url);await preview();
  await page.waitForFunction(()=>!!document.querySelector('.ab-arena canvas')?.getAttribute('data-dead-units'),{},{timeout:25000});
  await page.getByRole('button',{name:'Пауза',exact:true}).click();await page.waitForTimeout(100);
  const state=await page.locator('.ab-arena canvas').evaluate(canvas=>({time:canvas.dataset.replayTime,dead:canvas.dataset.deadUnits}));
  let objects;
  for(const [width,height] of [...desktopViewports,[1366,768]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(()=>{const canvas=document.querySelector('.ab-arena canvas'),host=document.querySelector('.ab-arena');if(!canvas||!host)return false;return Math.abs(canvas.width-host.clientWidth)<2&&Math.abs(canvas.height-host.clientHeight)<2;});
   await page.waitForTimeout(150);
   const current=await page.locator('.ab-arena canvas').evaluate(canvas=>({time:canvas.dataset.replayTime,dead:canvas.dataset.deadUnits,objects:Number(canvas.dataset.sceneObjects),canvases:document.querySelectorAll('.ab-arena canvas').length}));
   assert.equal(current.time,state.time);assert.equal(current.dead,state.dead);assert.equal(current.canvases,1);
   if(objects!==undefined)assert.equal(current.objects,objects,'Resize must replace scene objects rather than accumulate them');objects=current.objects;
   await page.screenshot({path:fileURLToPath(new URL(`combat-resize-${width}-${height}.png`,directory))});
  }
  await openCampaign(page);
  await page.waitForFunction(()=>window.resizeAudioContexts.every(context=>context.state==='closed'));
  for(let index=0;index<3;index++){
   await preview();await page.waitForTimeout(150);
   await openCampaign(page);
   await page.waitForFunction(()=>window.resizeAudioContexts.every(context=>context.state==='closed'));
   assert.equal(await page.locator('canvas').count(),0);
  }
  assert.deepEqual(errors,[]);console.log('Combat resize: desktop window sizes, pause, corpses, scene-object counts and repeated cleanup verified');
 }catch(error){await page.screenshot({path:fileURLToPath(new URL('combat-resize-failure.png',directory))});throw error;}finally{await page.close();}
}
