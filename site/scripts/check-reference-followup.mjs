import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

export async function checkReferenceFollowup(browser,url,directory){
 const results=[],isSample=process.argv.includes('--reference-sample');
 for(const [mode,width,height]of [['balanced',1366,768],['dense',1920,1080]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  try{
   await page.goto(`${url}?review=${mode}`);const canvas=page.locator('.ab-arena canvas');await canvas.waitFor();await page.getByRole('button',{name:'Скорость ×1',exact:true}).click();
   await page.waitForFunction(()=>Number(document.querySelector('.ab-arena canvas').dataset.replayTime)>5000);
   await page.locator('.ab-battle-member').first().hover();await page.waitForTimeout(180);assert.ok(await page.locator('.ab-battle-member.is-focused').count()>0);
   await page.screenshot({path:fileURLToPath(new URL(`reference-${mode}-${width}-early.png`,directory))});await page.mouse.move(10,100);
   let lastEnemy=false,shields=false,maximumShieldCount=0,maximumGap=0,contacts=0,worst='';
   const duration=Number(await canvas.getAttribute('data-duration')),attempts=isSample?1:Math.ceil(duration/150)+100;let isComplete=false;
   for(let attempt=0;attempt<attempts;attempt++){
    const state=await canvas.evaluate(canvas=>({time:Number(canvas.dataset.replayTime),duration:Number(canvas.dataset.duration),walkers:JSON.parse(canvas.dataset.walkers),shields:Number(canvas.dataset.shieldCount),miss:Number(canvas.dataset.contactMiss),contacts:Number(canvas.dataset.contactChecks),worst:canvas.dataset.contactWorst}));
    maximumShieldCount=Math.max(maximumShieldCount,state.shields);maximumGap=Math.max(maximumGap,state.miss);contacts=state.contacts;worst=state.worst;
    const enemies=state.walkers.filter(unit=>unit.id.startsWith('1-')&&!unit.isDead);
    if(!lastEnemy&&enemies.length===1){lastEnemy=true;await page.screenshot({path:fileURLToPath(new URL(`reference-${mode}-${width}-last-enemy.png`,directory))});}
    if(!shields&&state.shields>=4){shields=true;await page.screenshot({path:fileURLToPath(new URL(`reference-${mode}-${width}-shields.png`,directory))});}
    if(state.time>=state.duration){isComplete=true;break;}
    await page.waitForTimeout(120);
   }
   if(!isSample){assert.ok(contacts>20);assert.ok(isComplete,`${mode}: full recording must finish`);}assert.ok(maximumGap<.025,`${mode}: weapon gap ${maximumGap}: ${worst}`);assert.deepEqual(errors,[]);
   results.push({mode,width,height,lastEnemy,shields,maximumShieldCount,maximumGap,contacts,isComplete,errors});
  }finally{await page.close();}
 }
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Движения',exact:true}).click();await page.getByRole('button',{name:'Разворот',exact:true}).click();await page.getByRole('button',{name:'Остановить',exact:true}).click();
  for(const facing of [1,-1]){
   if(facing<0)await page.getByRole('button',{name:'Лицом влево',exact:true}).click();
   for(const time of [300,375,450,525,600]){
    await page.getByRole('slider',{name:'Положение анимации',exact:true}).fill(String(time));await page.waitForTimeout(60);
    await page.locator('.ab-motion-canvas canvas').screenshot({path:fileURLToPath(new URL(`reference-turn-${facing}-${time}.png`,directory))});
   }
  }
 }finally{await page.close();}
 writeFileSync(new URL('reference-followup.json',directory),JSON.stringify(results,null,2));console.log('Reference followup:',results);
}
