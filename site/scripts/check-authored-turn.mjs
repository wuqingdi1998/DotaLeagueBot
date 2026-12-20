import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {seekReviewFrame} from './review-controls.mjs';

export async function checkAuthoredTurn(page,directory,hero){
 const canvas=page.locator('.ab-authored-canvas canvas'),samples=[];
 for(const facing of [1,-1]){
  if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();await page.getByRole('button',{name:'Разворот',exact:true}).click();
  for(const time of [280,300,320,340,360,380,400,420,440,460,480,500,520,540,560,580,590,610,650]){
   await seekReviewFrame(page,time,'Кадр героя','.ab-authored-canvas canvas');const s=JSON.parse(await canvas.getAttribute('data-authored'));samples.push({facing,...s});
   if(s.turnFrame>=0)assert.ok(Math.abs(s.turnBottom-s.floor)<1,'drawn turn boot support');
   writeFileSync(new URL(`${hero}-turn-${facing}-${time}.png`,directory),Buffer.from((await canvas.evaluate(c=>c.toDataURL())).split(',')[1],'base64'));
  }
 }
 await page.getByRole('button',{name:'Развернуть',exact:true}).click();return samples;
}
