import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {checkAuthoredContact} from './check-authored-contact.mjs';
import {checkAuthoredLocomotion} from './check-authored-locomotion.mjs';
import {checkAuthoredDesktop} from './check-authored-desktop.mjs';
import {seekReviewFrame} from './review-controls.mjs';
import {checkAuthoredTurn} from './check-authored-turn.mjs';
import {checkAuthoredInterruptions} from './check-authored-interruptions.mjs';

export async function checkSelenaAuthoring(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Селена',exact:true}).click();
  const canvas=page.locator('.ab-authored-canvas canvas');await canvas.waitFor();
  if(process.argv.includes('--selena-turn')){
   const turns=await checkAuthoredTurn(page,directory,'selena'),interruptions=await checkAuthoredInterruptions(page,directory,'selena');
   assert.deepEqual(errors,[]);writeFileSync(new URL('selena-turn-review.json',directory),JSON.stringify({turns,interruptions,errors},null,2));console.log('Selena: back turn, stun hold, paused resize, death and reverse seek checked');return;
  }
  const contacts=await checkAuthoredContact(page),samples=[];
  for(const facing of [1,-1]){
   if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();
   for(const mode of ['Ожидание','Атака 1','Атака 2','Атака 3','Атака 4','Навык','Ультимейт'])for(const [time,phase] of mode.startsWith('Атака')?[[100,'ready'],[380,'prepare'],[560,'accelerate'],[600,'contact'],[720,'brake'],[1100,'return']]:[[mode==='Ожидание'?600:800,'pose']]){
    await page.getByRole('button',{name:mode,exact:true}).click();await seekReviewFrame(page,time,'Кадр героя','.ab-authored-canvas canvas');
    const s=JSON.parse(await canvas.getAttribute('data-authored'));samples.push({mode,facing,phase,...s});
    assert.ok(s.footError<.5&&s.reachError<.5,`${mode}: feet support`);
    for(const hand of ['main','off']){
     assert.ok(s.artworkGrip[hand].error<.5,`${mode}: ${hand} painted grip`);
     const angles=s[`${hand}Angles`];assert.ok(Math.abs(angles.elbow)<1.8&&Math.abs(angles.wrist)<1.8,`${mode}: ${hand} natural elbow/wrist ${JSON.stringify(angles)}`);
    }
    assert.ok(s.weaponCalibrationError<.001,'both knife source points agree with their rendered positions');
    if(mode.startsWith('Атака')&&s.motion.kind==='attack')assert.equal(s.activeHand,Number(mode.at(-1))%2?'main':'off');
    writeFileSync(new URL(`selena-body-${mode.startsWith('Атака')?'attack-'+mode.at(-1):mode==='Ожидание'?'ready':mode==='Навык'?'basic':'ultimate'}-${facing}-${phase}.png`,directory),Buffer.from((await canvas.evaluate(c=>c.toDataURL())).split(',')[1],'base64'));
   }
  }
  await page.getByRole('button',{name:'Развернуть',exact:true}).click();
  const locomotion=await checkAuthoredLocomotion(page),desktop=await checkAuthoredDesktop(page,directory,'selena');
  assert.deepEqual(errors,[]);writeFileSync(new URL('selena-authoring.json',directory),JSON.stringify({contacts,samples,locomotion,desktop,errors},null,2));
  console.log('Selena: 90 painted contacts, independent hands, two fixed grips, support, walk and three desktop sizes checked');
 }catch(error){await page.screenshot({path:fileURLToPath(new URL('selena-authoring-failure.png',directory))});throw error;}finally{await page.close();}
}
