import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {seekReviewFrame} from './review-controls.mjs';
import {checkAuthoredContact} from './check-authored-contact.mjs';
import {checkAuthoredLocomotion} from './check-authored-locomotion.mjs';
import {checkAuthoredInterruptions} from './check-authored-interruptions.mjs';
import {checkAuthoredDesktop} from './check-authored-desktop.mjs';

export async function checkIskraAuthoring(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[],samples=[];
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Искра',exact:true}).click();
  const canvas=page.locator('.ab-authored-canvas canvas');await canvas.waitFor();
  const seek=time=>seekReviewFrame(page,time,'Кадр героя','.ab-authored-canvas canvas');
  const matrix=await checkAuthoredContact(page),locomotion=await checkAuthoredLocomotion(page),interruptions=await checkAuthoredInterruptions(page,directory,'iskra');
  for(const facing of [1,-1]){
   if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();
   for(const mode of ['Ожидание','Разворот','Атака 1','Атака 2','Атака 3','Атака 4','Навык','Ультимейт','Оглушение','Смерть']){
    await page.getByRole('button',{name:mode,exact:true}).click();
    const phases=mode.startsWith('Атака')?[[100,'ready'],[380,'prepare'],[560,'accelerate'],[600,'contact'],[720,'brake'],[1100,'return']]:mode==='Разворот'?[280,320,360,400,440,480,520,560,600,650].map(time=>[time,String(time)]):[[mode==='Смерть'?2550:mode==='Навык'||mode==='Ультимейт'?800:600,'pose']];
    for(const [time,phase] of phases){
     await seek(time);const state=JSON.parse(await canvas.getAttribute('data-authored'));samples.push({mode,facing,time,phase,...state});
     assert.ok(state.artworkGrip.error<2,`source-marked grip ${mode}`);if(mode!=='Смерть')assert.ok(state.reachError<.5,`fixed legs ${mode}: ${state.reachError}`);
     if(mode!=='Смерть')assert.ok(Math.abs(state.armAngles.wrist)<1.8,`actual gripping wrist ${mode}/${facing}/${phase}: ${state.armAngles.wrist}`);
     if(mode==='Ожидание'){const h=state.artworkGrip.handle,t=state.tip,c=state.blade.path[5],outward=((t.x-h.x)*(c.y-h.y)-(t.y-h.y)*(c.x-h.x))*facing;assert.ok(outward>100,'the convex cutting edge must bow outward from the gripping hand, as in the approved art');}
     const name=`iskra-${mode.startsWith('Атака')?'attack-'+mode.at(-1):mode==='Разворот'?'turn':mode==='Ожидание'?'ready':mode==='Навык'?'basic':mode==='Ультимейт'?'ultimate':mode==='Оглушение'?'stun':'death'}-${facing}-${phase}.png`;
     writeFileSync(new URL(name,directory),Buffer.from((await canvas.evaluate(canvas=>canvas.toDataURL('image/png'))).split(',')[1],'base64'));
    }
   }
  }
  const desktop=await checkAuthoredDesktop(page,directory,'iskra');assert.deepEqual(errors,[]);writeFileSync(new URL('iskra-authoring.json',directory),JSON.stringify({samples,matrix,locomotion,interruptions,desktop,errors},null,2));console.log('Iskra: 90 contacts, painted supports, blade clearance, interruptions, desktop appearances and full-body poses checked; artistic review remains open');
 }catch(error){await page.screenshot({path:fileURLToPath(new URL('iskra-authoring-failure.png',directory))});throw error;}finally{await page.close();}
}
