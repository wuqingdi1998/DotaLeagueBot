import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFileSync} from 'node:fs';
import {seekBastionFrame} from './review-controls.mjs';

export async function checkBastionInterruptions(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[],results=[];
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бастион',exact:true}).click();
  const canvas=page.locator('.ab-bastion-canvas canvas');await canvas.waitFor();
  await page.getByRole('button',{name:'Эффекты включены',exact:true}).click();await page.getByRole('button',{name:'Подписи включены',exact:true}).click();
  for(const facing of [1,-1]){
   if(facing<0)await page.getByRole('button',{name:'Развернуть',exact:true}).click();
   await page.getByRole('button',{name:'Разворот',exact:true}).click();
   await page.getByRole('combobox',{name:'Прерывание поворота'}).selectOption('stun');
   const samples=[];let frozen;
   for(const time of [440,450,470,600,900,1050,1250]){
    await seekBastionFrame(page,time);const state=JSON.parse(await canvas.getAttribute('data-bastion'));samples.push({time,frame:state.turnFrame,action:state.action});
    if(time===450){frozen=state.turnFrame;assert.ok(frozen>=0);}
    if(time>450&&time<1050)assert.equal(state.turnFrame,frozen,'stun must hold the last actually visible turn drawing');
    if(time===1250){assert.equal(state.turnFrame,-1);assert.equal(state.isTurning,false);}
    await canvas.screenshot({path:fileURLToPath(new URL(`bastion-turn-stun-${facing}-${time}.png`,directory))});
   }
   await seekBastionFrame(page,600);const original=JSON.parse(await canvas.getAttribute('data-bastion'));
   await page.setViewportSize({width:1920,height:1080});await page.waitForTimeout(150);const resized=JSON.parse(await canvas.getAttribute('data-bastion'));assert.equal(await canvas.getAttribute('data-review-time'),'600');assert.equal(resized.turnFrame,original.turnFrame);assert.equal(resized.action,'stun');
   await page.setViewportSize({width:1366,height:768});
   await page.getByRole('combobox',{name:'Прерывание поворота'}).selectOption('death');
   let deathFrame;
   for(const time of [440,450,480,520,600,1000,1600,2200]){
    await seekBastionFrame(page,time);const state=JSON.parse(await canvas.getAttribute('data-bastion'));if(time>=450){assert.equal(state.action,'death');if(time===450){deathFrame=state.turnFrame;assert.ok(deathFrame>=0);}assert.equal(state.turnFrame,deathFrame,'death must retain the interrupted body view through the fall');}
    if(time>=450){const floor=await canvas.evaluate(canvas=>canvas.height*.77);assert.ok(Math.abs(state.turnBottom-floor)<1,`${facing}/${time}: painted bottom ${state.turnBottom}, floor ${floor}, back frame ${state.backDeathFrame}, root ${JSON.stringify(state.root)}`);}
    if(state.backDeathFrame>=0&&time>=1000){assert.ok(state.backDeathFrame>=10);assert.ok(state.backDeathBounds.height<state.size*.65,'back body must actually fold low');}
    await canvas.screenshot({path:fileURLToPath(new URL(`bastion-turn-death-${facing}-${time}.png`,directory))});
   }
   results.push({facing,stun:samples,resize:{before:original.turnFrame,after:resized.turnFrame}});
  }
  assert.deepEqual(errors,[]);writeFileSync(new URL('bastion-turn-interruptions.json',directory),JSON.stringify({results,errors},null,2));console.log('Bastion turn: stun hold, resume, death, reverse seek and paused desktop resize verified');
 }catch(error){await page.screenshot({path:fileURLToPath(new URL('bastion-turn-interruption-failure.png',directory))});throw error;}finally{await page.close();}
}
