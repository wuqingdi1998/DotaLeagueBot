import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {seekReviewFrame} from './review-controls.mjs';

export async function checkOrionEffects(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),samples=[];
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Орион',exact:true}).click();const canvas=page.locator('.ab-authored-canvas canvas');await canvas.waitFor();
  for(const facing of [1,-1]){
   if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();await page.getByRole('button',{name:'Ультимейт',exact:true}).click();
   const seek=async time=>{await seekReviewFrame(page,time,'Кадр героя','.ab-authored-canvas canvas');return JSON.parse(await canvas.getAttribute('data-authored'));},source=s=>s.sources.find(p=>p.kind==='skill'&&p.time===800)?.point;
   const prepared=await seek(700);assert.equal(source(prepared),undefined);const released=await seek(800),point=source(released);assert.ok(point&&Math.hypot(point.x-released.shieldSource.x,point.y-released.shieldSource.y)<.5,'ward starts at the round shield');assert.ok(Math.hypot(point.x-released.tip.x,point.y-released.tip.y)>20,'ward must not start at the spear');
   const recovering=await seek(900);assert.deepEqual(source(recovering),point);await seek(700);const replayed=await seek(800);assert.deepEqual(source(replayed),point);
   samples.push({facing,prepared:prepared.sources,released,recovering:source(recovering),replayed:source(replayed)});
  }
  writeFileSync(new URL('orion-effects-review.json',directory),JSON.stringify(samples,null,2));console.log('Orion: ward uses the real shield in both directions, including recovery and reverse seek');
 }finally{await page.close();}
}
