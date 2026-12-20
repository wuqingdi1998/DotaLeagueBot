import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {seekReviewFrame} from './review-controls.mjs';

export async function checkAuthoredInterruptions(page,directory,hero){
 const canvas=page.locator('.ab-authored-canvas canvas'),seek=time=>seekReviewFrame(page,time,'Кадр героя','.ab-authored-canvas canvas'),results=[];
 for(const facing of [1,-1]){
  if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();
  await page.getByRole('button',{name:'Разворот',exact:true}).click();await page.getByRole('combobox',{name:'Прерывание поворота героя',exact:true}).selectOption('stun');let held;
  for(const time of [450,600,900,1050,1250]){
   await seek(time);const state=JSON.parse(await canvas.getAttribute('data-authored'));if(time===450){held=state.turnFrame;assert.ok(held>=0);}if(time>450&&time<1050)assert.equal(state.turnFrame,held);if(time===1250)assert.equal(state.turnFrame,-1);results.push({facing,kind:'stun',time,frame:state.turnFrame});
  }
  await seek(600);await page.setViewportSize({width:1920,height:1080});await page.waitForTimeout(150);assert.equal(await canvas.getAttribute('data-review-time'),'600');assert.equal(JSON.parse(await canvas.getAttribute('data-authored')).turnFrame,held);await page.setViewportSize({width:1366,height:768});
  await page.getByRole('combobox',{name:'Прерывание поворота героя',exact:true}).selectOption('death');let deathFrame;
  for(const time of [450,600,1000,1600,2200]){
   await seek(time);const state=JSON.parse(await canvas.getAttribute('data-authored'));if(time===450){deathFrame=state.turnFrame;assert.ok(deathFrame>=0);}assert.equal(state.turnFrame,deathFrame);assert.equal(state.action,'death');assert.ok(Math.abs(state.turnBottom-state.floor)<1);
   if(state.backDeathFrame>=0&&time>=1000){assert.ok(state.backDeathFrame>=10,'the back fall must advance through real authored poses');assert.ok(state.backDeathBounds.height<state.size*.65,'the back body must fold into a low pose, not stay a rotated standing sprite');}
   results.push({facing,kind:'death-turn',time,frame:state.turnFrame,backDeathFrame:state.backDeathFrame});
  }
  await page.getByRole('combobox',{name:'Прерывание поворота героя',exact:true}).selectOption('none');await page.getByRole('button',{name:'Смерть',exact:true}).click();
  for(const previous of ['Ожидание','Ходьба','Подготовка атаки','Атака 1','Атака 2','Атака 3','Атака 4','Навык','Ультимейт']){
   await page.getByRole('combobox',{name:'Действие перед смертью героя',exact:true}).selectOption(previous);await seek(2550);const state=JSON.parse(await canvas.getAttribute('data-authored'));assert.equal(state.action,'death');assert.ok(state.groundOverlap<1);const image=await canvas.evaluate(canvas=>canvas.toDataURL());await page.waitForTimeout(100);assert.equal(await canvas.evaluate(canvas=>canvas.toDataURL()),image);results.push({facing,kind:'death',previous,groundOverlap:state.groundOverlap});
  }
 }
 await page.getByRole('combobox',{name:'Действие перед смертью героя',exact:true}).selectOption('Ожидание');await page.getByRole('button',{name:'Развернуть',exact:true}).click();
 await page.getByRole('button',{name:'Жест → атака',exact:true}).click();await seek(700);const gesture=JSON.parse(await canvas.getAttribute('data-authored'));if(hero==='ruta'){assert.equal(gesture.contactChecks,0,'staff pulse is a projectile, not a melee blade contact');assert.ok(Math.abs(gesture.staffAngle)<.35);}else assert.ok(gesture.contactChecks>0&&gesture.pixelMiss<=1);assert.equal(gesture.action,'attack-1');
 writeFileSync(new URL(`${hero}-interruptions.json`,directory),JSON.stringify({results,gesture},null,2));return results;
}
