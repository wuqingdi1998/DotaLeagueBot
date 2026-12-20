import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';

/** Check the visible caster at recorded releases, rather than only isolated poses. */
export async function checkRutaBattle(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:'Равный бой · 3 волны',exact:true}).click();
  await page.locator('.ab-arena canvas').waitFor();
  await page.evaluate(()=>{window.casterSamples=[];window.casterWatch=true;function watch(){const c=document.querySelector('.ab-arena canvas');if(c)window.casterSamples.push({time:Number(c.dataset.replayTime),casters:JSON.parse(c.dataset.casterPoses??'[]'),sources:JSON.parse(c.dataset.actionSources??'[]')});if(window.casterWatch)requestAnimationFrame(watch);}requestAnimationFrame(watch);});
  await page.waitForFunction(()=>Number(document.querySelector('.ab-arena canvas')?.dataset.replayTime)>=26000,{},{timeout:45000});await page.getByRole('button',{name:'Пауза',exact:true}).click();
  const samples=await page.evaluate(()=>{window.casterWatch=false;return window.casterSamples;});
  const releases=samples.flatMap(s=>s.casters.filter(c=>c.motion?.kind==='attack'&&c.motion.age>=0&&c.motion.age<=50).map(c=>({time:s.time,...c,source:s.sources.find(p=>p.actor===c.id&&p.kind==='release'&&s.time-p.time<=50)})));
  writeFileSync(new URL('ruta-battle.json',directory),JSON.stringify({samples,releases,errors},null,2));
  assert.ok(releases.length>0,'actual caster releases must be sampled');
  assert.ok(releases.every(c=>c.pose),'new Ruta must be loaded in the actual arena');
  assert.deepEqual(releases.filter(c=>c.pose.turnFrame>=0).map(c=>({time:c.time,id:c.id,frame:c.pose.turnFrame})),[],'staff release must be visible after the turn');
  assert.ok(releases.every(c=>c.source&&Math.hypot(c.source.point.x-c.pose.tip.x,c.source.point.y-c.pose.tip.y)<c.size*.04),'actual release begins at the staff rather than body centre');
  const live=samples.flatMap(s=>s.casters).filter(c=>c.pose&&c.pose.turnFrame<0);
  assert.ok(live.every(c=>c.pose.footError<.5&&c.pose.reachError<.5&&c.pose.artworkGrip.error<.5),'actual route keeps painted feet and grip attached');
  assert.deepEqual(errors,[]);console.log('Ruta actual equal battle: 26 seconds, visible staff releases, planted feet and grip checked',releases.length);
 }finally{await page.close();}
}
