import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {desktopViewports} from './desktop-viewports.mjs';
import {openCampaign} from './battle-navigation.mjs';

export async function checkBattleWindow(browser,url,directory){
 const results=[];
 for(const [width,height] of desktopViewports){
  const context=await browser.newContext({viewport:{width,height},recordVideo:width===1366?{dir:fileURLToPath(directory),size:{width,height}}:undefined}),page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
   await page.goto(url);const saved=await page.evaluate(()=>sessionStorage.getItem('heroes-summon-fixture'));
   await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:'Образец анимаций · 3 волны',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('.ab-arena')?.dataset.battlePhase==='fight');await page.waitForTimeout(1200);
   assert.equal(await page.locator('.ab-header').isVisible(),false);assert.equal(await page.locator('.ab-navigation').isVisible(),false);assert.equal(await page.locator('.ab-battle-member[data-side="0"]').count(),5);
   assert.equal(await page.locator('.ab-battle-member[data-side="1"]').count(),0);
   const layout=await page.locator('.ab-battle-hud').boundingBox();const arena=await page.locator('.ab-arena').boundingBox();assert.ok(layout.y<arena.y+70);
   assert.equal(await page.getByRole('meter',{name:/готовность атаки/}).count(),0);
   const bars=await page.locator('.ab-battle-member').evaluateAll(nodes=>nodes.map(node=>{const hp=node.querySelector('.ab-member-health').getBoundingClientRect(),energy=node.querySelector('.ab-member-energy').getBoundingClientRect(),card=node.getBoundingClientRect();return {hp:hp.height,energy:energy.height,width:energy.width/card.width};}));assert.ok(bars.every(bar=>bar.hp>=19&&bar.energy>=16&&bar.width>.85));
   const dock=await page.locator('.ab-battle-dock').boundingBox();assert.ok(dock.height<=180);assert.equal(await page.locator('.ab-roster-side,.ab-battle-location').count(),0);
   assert.equal(await page.getByRole('button',{name:'Пауза',exact:true}).innerText(),'Ⅱ');
   await page.screenshot({path:fileURLToPath(new URL(`battle-window-fight-${width}.png`,directory))});
   await page.getByRole('button',{name:'Пауза',exact:true}).click();await page.getByRole('dialog',{name:'Пауза боя'}).waitFor();await page.waitForTimeout(180);
   const frozen=await page.locator('.ab-arena canvas').screenshot();await page.waitForTimeout(180);assert.equal((await page.locator('.ab-arena canvas').screenshot()).equals(frozen),true);
   const states=await page.locator('.ab-battle-member[data-side="0"]').evaluateAll(nodes=>nodes.map(node=>({id:node.dataset.unit,hp:node.dataset.health,energy:node.dataset.energy})));
   assert.deepEqual(states,JSON.parse(await page.locator('.ab-arena canvas').getAttribute('data-ally-state')));
   assert.ok(states.every(unit=>Number.isFinite(Number(unit.hp))&&Number(unit.energy)>=0&&Number(unit.energy)<=100));
   await page.getByRole('button',{name:'Звук включён',exact:true}).click();await page.getByRole('button',{name:'Звук выключен',exact:true}).click();
   await page.screenshot({path:fileURLToPath(new URL(`battle-window-pause-${width}.png`,directory))});
   await page.getByRole('button',{name:'Продолжить',exact:true}).click();await page.getByRole('button',{name:'Скорость ×1',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('.ab-arena')?.dataset.battlePhase==='march',{},{timeout:30000});await page.screenshot({path:fileURLToPath(new URL(`battle-window-march-${width}.png`,directory))});
   await page.getByRole('heading',{name:'ПОБЕДА',exact:true}).waitFor({timeout:45000});await page.waitForTimeout(800);assert.equal(await page.locator('.ab-contribution-row').count(),5);
   await page.screenshot({path:fileURLToPath(new URL(`battle-window-result-${width}.png`,directory))});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight),false);
   const clipped=await page.locator('.ab-battle-result button').evaluateAll(nodes=>nodes.filter(node=>{const b=node.getBoundingClientRect();return b.top<0||b.bottom>innerHeight;}).map(node=>node.textContent));assert.deepEqual(clipped,[]);
   assert.equal(await page.evaluate(()=>sessionStorage.getItem('heroes-summon-fixture')),saved);
   await page.getByRole('button',{name:'Повторить запись',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.ab-arena canvas')?.dataset.replayTime==='0');await openCampaign(page);assert.equal(await page.locator('canvas').count(),0);
   if(width===1366){
    await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:'Проверка поражения · без наград',exact:true}).click();
    await page.waitForFunction(()=>document.querySelectorAll('.ab-battle-member.is-dead').length>0,{},{timeout:45000});await page.getByRole('button',{name:'Пауза',exact:true}).click();
    const dead=await page.locator('.ab-battle-member.is-dead').first().getAttribute('data-health');assert.equal(dead,'0');await page.screenshot({path:fileURLToPath(new URL('battle-window-death-1366.png',directory))});await openCampaign(page);
    await page.emulateMedia({reducedMotion:'reduce'});await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:'Образец анимаций · 3 волны',exact:true}).click();await page.waitForTimeout(1600);assert.equal(await page.locator('.ab-battle-member[data-side="0"]').count(),5);await openCampaign(page);
   }
   assert.deepEqual(errors,[]);results.push({width,height,roster:true,pause:true,waves:true,result:true,replay:true,profileUnchanged:true,errors});
  }catch(error){await page.screenshot({path:fileURLToPath(new URL(`battle-window-failure-${width}.png`,directory))});throw error;}finally{const video=page.video();await context.close();if(video)await video.saveAs(fileURLToPath(new URL('battle-window-review.webm',directory)));}
 }
 writeFileSync(new URL('battle-window.json',directory),JSON.stringify(results,null,2));console.log('Battle window verified on three PC sizes',results);
}
