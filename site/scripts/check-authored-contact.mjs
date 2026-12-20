import assert from 'node:assert/strict';
import {seekReviewFrame} from './review-controls.mjs';

export async function checkAuthoredContact(page){
 const canvas=page.locator('.ab-authored-canvas canvas'),samples=[];
 const distances=await page.getByRole('combobox',{name:'Дистанция героя',exact:true}).evaluate(select=>[...select.options].map(option=>Number(option.value)));
 for(const facing of [1,-1]){
  if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();
  for(const diagonal of [-1,0,1])for(const distance of distances)for(const mode of ['Атака 1','Атака 2','Атака 3','Атака 4','Навык']){
   await page.getByRole('combobox',{name:'Направление героя',exact:true}).selectOption(String(diagonal));await page.getByRole('combobox',{name:'Дистанция героя',exact:true}).selectOption(String(distance));await page.getByRole('button',{name:mode,exact:true}).click();
   const time=mode==='Навык'?800:600;await seekReviewFrame(page,time,'Кадр героя','.ab-authored-canvas canvas');const state=JSON.parse(await canvas.getAttribute('data-authored'));samples.push({mode,facing,diagonal,distance,...state});
   assert.ok(state.contactShape,`${mode}: no painted weapon contact shape`);assert.ok(state.contactChecks>0,`${mode}: no authoritative contact check`);assert.ok(state.pixelMiss<=1,`${mode} ${facing}/${diagonal}/${distance}: opaque blade/body gap ${state.pixelMiss}px ${JSON.stringify(state)}`);assert.ok(state.artworkGrip.error<2);assert.ok(state.reachError<.5);
  }
 }
 await page.getByRole('button',{name:'Развернуть',exact:true}).click();await page.getByRole('combobox',{name:'Направление героя',exact:true}).selectOption('0');await page.getByRole('combobox',{name:'Дистанция героя',exact:true}).selectOption(String(distances[1]));
 return samples;
}
