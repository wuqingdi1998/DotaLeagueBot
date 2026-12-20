import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {seekReviewFrame} from './review-controls.mjs';

export async function checkRutaProjectiles(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),results=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Рута',exact:true}).click();const canvas=page.locator('.ab-authored-canvas canvas');await canvas.waitFor();
  const state=async()=>JSON.parse(await canvas.getAttribute('data-authored')),seek=async time=>{await seekReviewFrame(page,time,'Кадр героя','.ab-authored-canvas canvas');return state();},origin=s=>s.sources.find(point=>point.kind==='release'&&point.time===400)?.point;
  for(const facing of [1,-1]){
   if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();await page.getByRole('button',{name:'Атака 1',exact:true}).click();
   const preparing=await seek(300);assert.equal(preparing.motion.age,-100);assert.equal(preparing.motion.windup,200);assert.equal(origin(preparing),undefined);
   const released=await seek(400),first=origin(released);assert.ok(first);assert.ok(Math.hypot(first.x-released.tip.x,first.y-released.tip.y)<.5,'release begins at the painted staff spiral');assert.equal(released.motion.age,0);assert.equal(released.contactChecks,0);
   const flying=await seek(500);assert.ok(Math.hypot(origin(flying).x-first.x,origin(flying).y-first.y)<.5,'recovery must not drag the projectile origin');
   const greenPixels=()=>canvas.evaluate((c,{first,facing,size})=>{
    const x=Math.round(first.x+(facing>0 ? .16 : -.61)*size),y=Math.round(first.y-size*.15);
    const data=c.getContext('2d').getImageData(x,y,Math.round(size*.45),Math.round(size*.65)).data;
    let bright=0;
    for(let i=0;i<data.length;i+=4)if(data[i+1]>190&&data[i+1]-data[i]>42)bright++;
    return bright;
   },{first,facing,size:flying.size});
   const hiddenGreen=await greenPixels();
   await page.getByRole('button',{name:'Эффекты выключены',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('.ab-authored-canvas canvas')?.dataset.reviewTime==='500');
   const visiblePixels=await canvas.screenshot();
   assert.ok(await greenPixels()>hiddenGreen+20,'green projectile must be visible between staff and victim');
   assert.ok((await canvas.screenshot()).equals(visiblePixels),'paused leaves and projectile must remain still');
   const visible=await state();assert.equal(visible.time,500);assert.ok(Math.hypot(origin(visible).x-first.x,origin(visible).y-first.y)<.5,'enabling effects mid-flight preserves the origin');
   const local={x:(first.x-flying.root.x)/flying.size,y:(first.y-flying.root.y)/flying.size};await page.setViewportSize({width:1920,height:1080});await page.waitForTimeout(120);const resized=await state(),point=origin(resized);assert.equal(resized.time,500);assert.ok(Math.hypot((point.x-resized.root.x)/resized.size-local.x,(point.y-resized.root.y)/resized.size-local.y)<.004,'paused resize keeps release geometry');await page.setViewportSize({width:1366,height:768});
   await seek(300);const reverse=await seek(500);assert.ok(Math.hypot(origin(reverse).x-first.x,origin(reverse).y-first.y)<.5,'reverse seek reconstructs release rather than taking a later pose');
   await page.getByRole('button',{name:'Эффекты включены',exact:true}).click();
   await page.getByRole('button',{name:'Смерть',exact:true}).click();await page.getByRole('combobox',{name:'Действие перед смертью героя',exact:true}).selectOption('Подготовка атаки');const cancelled=await seek(1400);assert.ok(cancelled.sources.every(source=>source.kind!=='release'),'cancelled preparation must not create a projectile');
   await page.getByRole('combobox',{name:'Действие перед смертью героя',exact:true}).selectOption('Атака 1');const before=await seek(1100),after=await seek(1210),a=before.sources.find(source=>source.kind==='release'),b=after.sources.find(source=>source.kind==='release');assert.ok(a&&b);assert.ok(Math.hypot(a.point.x-b.point.x,a.point.y-b.point.y)<.5,'death after release preserves the emitted source');
   results.push({facing,first,flying:origin(flying),resized:point,reverse:origin(reverse),cancelled:cancelled.sources,afterDeath:b});
  }
  await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:'Равный бой · 3 волны',exact:true}).click();const arena=page.locator('.ab-arena canvas');await arena.waitFor();await page.getByRole('button',{name:'Пауза',exact:true}).click();await page.getByRole('combobox',{name:'Темп просмотра боя',exact:true}).selectOption('0.25');await page.getByRole('button',{name:'Вернуться в бой',exact:true}).click();
  await page.waitForFunction(()=>{const c=document.querySelector('.ab-arena canvas'),time=Number(c?.dataset.replayTime);return JSON.parse(c?.dataset.actionSources??'[]').some(s=>s.kind==='release'&&time-s.time>40&&time-s.time<140);},{},{timeout:30000});await page.getByRole('button',{name:'Пауза',exact:true}).click();
  const read=()=>arena.evaluate(c=>({time:Number(c.dataset.replayTime),width:c.width,projection:JSON.parse(c.dataset.stageProjection),sources:JSON.parse(c.dataset.actionSources)})),before=await read(),shot=before.sources.find(s=>s.kind==='release'&&before.time-s.time<200);assert.ok(shot,'pause during actual projectile flight');
  const normalize=(point,projection)=>({x:(point.x-projection.x)/projection.scale,y:(point.y-projection.y)/projection.scale}),original=normalize(shot.point,before.projection);
  await page.getByRole('button',{name:'Эффекты и полосы включены',exact:true}).click();await page.setViewportSize({width:1920,height:1080});await page.waitForFunction(w=>document.querySelector('.ab-arena canvas').width!==w,before.width);const enlarged=await read(),mapped=enlarged.sources.find(s=>s.actor===shot.actor&&s.time===shot.time&&s.kind===shot.kind);assert.ok(mapped);assert.equal(enlarged.time,before.time);const stable=normalize(mapped.point,enlarged.projection);assert.ok(Math.hypot(stable.x-original.x,stable.y-original.y)<.001,'actual arena preserves release source in stage coordinates');
  await page.getByRole('button',{name:'Эффекты и полосы выключены',exact:true}).click();await page.setViewportSize({width:1366,height:768});await page.waitForFunction(w=>document.querySelector('.ab-arena canvas').width!==w,enlarged.width);const restored=await read(),same=restored.sources.find(s=>s.actor===shot.actor&&s.time===shot.time&&s.kind===shot.kind);assert.ok(Math.hypot(same.point.x-shot.point.x,same.point.y-shot.point.y)<.001,'viewport round trip preserves the exact original release point');
  assert.deepEqual(errors,[]);writeFileSync(new URL('ruta-projectile-review.json',directory),JSON.stringify({results,arena:{before,shot,enlarged,restored},errors},null,2));console.log('Ruta: painted release, hidden effects, reverse seek, cancellation/death and actual arena resize sources checked');
 }finally{await page.close();}
}
