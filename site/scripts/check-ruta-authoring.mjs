import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {seekReviewFrame} from './review-controls.mjs';
import {checkAuthoredLocomotion} from './check-authored-locomotion.mjs';
import {checkAuthoredInterruptions} from './check-authored-interruptions.mjs';

export async function checkRutaAuthoring(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[],samples=[];let staffLength;
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Рута',exact:true}).click();const canvas=page.locator('.ab-authored-canvas canvas');await canvas.waitFor();
  for(const facing of [1,-1]){
   if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();
   for(const mode of ['Ожидание','Атака 1','Атака 2','Атака 3','Атака 4','Навык','Ультимейт']){
    await page.getByRole('button',{name:mode,exact:true}).click();
    for(const time of mode==='Ожидание'?[600]:[200,310,400,500,600,800,1100]){
     await seekReviewFrame(page,time,'Кадр героя','.ab-authored-canvas canvas');const state=JSON.parse(await canvas.getAttribute('data-authored'));samples.push({mode,facing,...state});
     if(mode.startsWith('Атака')&&time===400)assert.equal(state.motion.variant,Number(mode.at(-1))-1,'the selected cast must be visible, not a repeated first variant');
     assert.ok(state.artworkGrip.error<.5);assert.ok(state.footError<.5&&state.reachError<.5,`${mode}: painted support`);
     const length=Math.hypot(state.tip.x-state.staffButt.x,state.tip.y-state.staffButt.y)/state.size;staffLength??=length;assert.ok(Math.abs(length-staffLength)<.0001,`${mode}: the staff must remain rigid`);
     assert.ok(state.staffButt.y<=state.floor+1,`${mode}: staff below floor ${state.staffButt.y-state.floor}`);
     assert.ok(Math.abs(state.staffAngle)<.35,`${mode}: caster must not swing the staff like a sword`);
     for(const arm of [state.mainAngles,state.freeAngles])assert.ok(Math.abs(arm.elbow)<Math.PI/2&&Math.abs(arm.wrist)<Math.PI/2,`${mode}: natural wrist and elbow`);
     writeFileSync(new URL(`ruta-body-${mode==='Ожидание'?'ready':mode.startsWith('Атака')?'attack-'+mode.at(-1):mode==='Навык'?'basic':'ultimate'}-${facing}-${time}.png`,directory),Buffer.from((await canvas.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64'));
    }
   }
  }
  await page.getByRole('button',{name:'Развернуть',exact:true}).click();const locomotion=await checkAuthoredLocomotion(page);
  const turns=[];for(const facing of [1,-1]){
   if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();await page.getByRole('button',{name:'Разворот',exact:true}).click();
   for(const time of [280,300,320,340,360,380,400,420,440,460,480,500,520,540,560,580,590,610,650]){
    await seekReviewFrame(page,time,'Кадр героя','.ab-authored-canvas canvas');const state=JSON.parse(await canvas.getAttribute('data-authored'));turns.push({facing,...state});if(state.turnFrame>=0)assert.ok(Math.abs(state.turnBottom-state.floor)<1,'drawn turn support');
    writeFileSync(new URL(`ruta-turn-${facing}-${time}.png`,directory),Buffer.from((await canvas.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64'));
   }
  }
  await page.getByRole('button',{name:'Развернуть',exact:true}).click();const interruptions=await checkAuthoredInterruptions(page,directory,'ruta');
  assert.deepEqual(errors,[]);writeFileSync(new URL('ruta-authoring.json',directory),JSON.stringify({scope:'body/turn preview; projectile origins and full acceptance remain open',samples,locomotion,turns,interruptions,errors},null,2));console.log('Ruta: body supports, fixed staff, bounded joints, 16-view turn and interruptions checked; projectile/full battle acceptance remains open');
 }catch(error){await page.screenshot({path:fileURLToPath(new URL('ruta-authoring-failure.png',directory))});throw error;}finally{await page.close();}
}
