import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {seekReviewFrame} from './review-controls.mjs';

export async function checkSelenaEffects(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),samples=[];
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Селена',exact:true}).click();const canvas=page.locator('.ab-authored-canvas canvas');await canvas.waitFor();
  for(const facing of [1,-1]){
   if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();await page.getByRole('button',{name:'Ультимейт',exact:true}).click();
   const seek=async time=>{await seekReviewFrame(page,time,'Кадр героя','.ab-authored-canvas canvas');return JSON.parse(await canvas.getAttribute('data-authored'));},sources=s=>s.sources.find(p=>p.kind==='skill'&&p.time===800)?.points;
   assert.equal(sources(await seek(700)),undefined);const released=await seek(800),points=sources(released);assert.equal(points?.length,2);
   points.forEach((point,i)=>assert.ok(Math.hypot(point.x-released.bladeSources[i].x,point.y-released.bladeSources[i].y)<.5,'each arc starts at its own painted dagger'));
   assert.ok(Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y)>5,'two independent blade origins');
   const recovering=await seek(900);assert.deepEqual(sources(recovering),points);await seek(700);assert.deepEqual(sources(await seek(800)),points);samples.push({facing,released,recovering});
  }
  writeFileSync(new URL('selena-effects-review.json',directory),JSON.stringify(samples,null,2));console.log('Selena: both crescent origins remain attached to recorded blade release in both directions');
 }finally{await page.close();}
}
