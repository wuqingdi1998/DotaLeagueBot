import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {checkAuthoredContact} from './check-authored-contact.mjs';
import {checkAuthoredLocomotion} from './check-authored-locomotion.mjs';
import {checkAuthoredDesktop} from './check-authored-desktop.mjs';
import {seekReviewFrame} from './review-controls.mjs';
import {checkAuthoredTurn} from './check-authored-turn.mjs';
import {checkAuthoredInterruptions} from './check-authored-interruptions.mjs';

export async function checkOrionAuthoring(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Орион',exact:true}).click();await page.locator('.ab-authored-canvas canvas').waitFor();
  if(process.argv.includes('--orion-turn')){
   const turns=await checkAuthoredTurn(page,directory,'orion'),interruptions=await checkAuthoredInterruptions(page,directory,'orion');assert.deepEqual(errors,[]);writeFileSync(new URL('orion-turn-review.json',directory),JSON.stringify({turns,interruptions,errors},null,2));console.log('Orion: 16-view turn, stun hold, paused resize, death, reverse seek and gesture interruption checked');return;
  }
  const contacts=await checkAuthoredContact(page),samples=[];let shaftLength;
  const canvas=page.locator('.ab-authored-canvas canvas');
  for(const facing of [1,-1]){
   if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();
   for(const mode of ['Ожидание','Атака 1','Атака 2','Атака 3','Атака 4','Навык','Ультимейт'])for(const [time,phase] of mode.startsWith('Атака')?[[100,'ready'],[380,'prepare'],[560,'accelerate'],[600,'contact'],[720,'brake'],[1100,'return']]:[[mode==='Ожидание'?600:800,'pose']]){
    await page.getByRole('button',{name:mode,exact:true}).click();await seekReviewFrame(page,time,'Кадр героя','.ab-authored-canvas canvas');const s=JSON.parse(await canvas.getAttribute('data-authored'));samples.push({mode,facing,phase,...s});
    assert.ok(s.footError<.5&&s.reachError<.5&&s.groundOverlap<.5,'actual painted support, not only a rectangular crop');assert.ok(s.artworkGrip.error<.5&&s.artworkGrip.shield.error<.5);
    assert.equal(s.shieldInFront,true,'the near shield must occlude the far spear arm');assert.ok(s.tipCalibrationError<.001,'the contact solver must use the same painted tip as the rendered spear');
    for(const arm of [s.mainAngles,s.guardAngles])assert.ok(Math.abs(arm.elbow)<1.8&&Math.abs(arm.wrist)<1.8,`${mode}: natural elbow and wrist`);
    const length=Math.hypot(s.tip.x-s.shaftButt.x,s.tip.y-s.shaftButt.y)/s.size;shaftLength??=length;assert.ok(Math.abs(length-shaftLength)<.0001,'rigid spear length');
    writeFileSync(new URL(`orion-body-${mode.startsWith('Атака')?'attack-'+mode.at(-1):mode==='Ожидание'?'ready':mode==='Навык'?'basic':'ultimate'}-${facing}-${phase}.png`,directory),Buffer.from((await canvas.evaluate(c=>c.toDataURL())).split(',')[1],'base64'));
   }
  }
  await page.getByRole('button',{name:'Развернуть',exact:true}).click();const locomotion=await checkAuthoredLocomotion(page),desktop=await checkAuthoredDesktop(page,directory,'orion');
  assert.deepEqual(errors,[]);writeFileSync(new URL('orion-authoring.json',directory),JSON.stringify({scope:'body and point-contact preview; turn, death and full acceptance remain open',contacts,samples,locomotion,desktop,errors},null,2));console.log('Orion: 90 point contacts, two grips, fixed shaft, body support, walk and three desktop sizes checked');
 }catch(error){await page.screenshot({path:fileURLToPath(new URL('orion-authoring-failure.png',directory))});throw error;}finally{await page.close();}
}
