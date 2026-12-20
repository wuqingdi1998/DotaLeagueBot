import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

/** Capture the most compressed live pose and frame-to-frame motion in an actual equal battle. */
export async function checkBattleAssembly(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:'Равный бой · 3 волны',exact:true}).click();
  const canvas=page.locator('.ab-arena canvas');await canvas.waitFor();
  await page.evaluate(()=>{window.assemblySamples=[];window.assemblyWorst={score:-Infinity};window.assemblyWatch=true;let previous;function watch(){const canvas=document.querySelector('.ab-arena canvas');if(canvas){const time=Number(canvas.dataset.replayTime),bastion=JSON.parse(canvas.dataset.bastion??'[]'),walkers=JSON.parse(canvas.dataset.walkers??'[]');const sample={time,bastion,walkers};window.assemblySamples.push(sample);for(const actor of bastion){const unit=walkers.find(w=>w.id===actor.id);if(unit?.isDead||actor.turnFrame>=0)continue;const score=actor.pelvis.y;if(score>window.assemblyWorst.score)window.assemblyWorst={score,sample,image:canvas.toDataURL('image/png')};}if(previous&&time>previous.time){const dt=time-previous.time;sample.rootMotion=walkers.filter(w=>!w.isDead).map(w=>{const before=previous.walkers.find(p=>p.id===w.id);return before?{id:w.id,distance:Math.hypot(w.root.x-before.root.x,w.root.y-before.root.y),dt}:undefined;});}previous=sample;}if(window.assemblyWatch)requestAnimationFrame(watch);}requestAnimationFrame(watch);});
  await page.waitForFunction(()=>Number(document.querySelector('.ab-arena canvas')?.dataset.replayTime)>=26000,{},{timeout:45000});await page.getByRole('button',{name:'Пауза',exact:true}).click();
  const result=await page.evaluate(()=>{window.assemblyWatch=false;return {samples:window.assemblySamples,worst:window.assemblyWorst};});
  writeFileSync(new URL('battle-assembly-worst.png',directory),Buffer.from(result.worst.image.split(',')[1],'base64'));delete result.worst.image;
  writeFileSync(new URL('battle-assembly.json',directory),JSON.stringify(result,null,2));
  const live=result.samples.flatMap(s=>s.bastion.filter(b=>b.action!=='death'&&b.turnFrame<0));
  const hiddenContacts=result.samples.flatMap(s=>s.bastion.filter(b=>b.actionAge>=0&&b.actionAge<=50&&b.turnFrame>=0).map(b=>({time:s.time,id:b.id,age:b.actionAge,frame:b.turnFrame})));
  assert.deepEqual(hiddenContacts,[],'Contact must be made by the visible articulated weapon, not a hidden skeleton under a turn drawing');
  assert.ok(result.worst.score<=-36,`Unnatural standing compression: pelvis ${result.worst.score}`);
  assert.ok(live.every(b=>b.reachError<.5),'Live route must not drag a planted foot outside leg reach');
  console.log('Actual equal battle assembly: 26 seconds; lowest live pelvis',result.worst.score,'max leg reach error',Math.max(...live.map(b=>b.reachError)));
 }finally{await page.close();}
}
