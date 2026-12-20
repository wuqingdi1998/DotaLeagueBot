import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
export async function checkIskraGrip(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Движения',exact:true}).click();const canvas=page.locator('.ab-motion-canvas canvas');await canvas.waitFor();
  let checks=0;
  for(const facing of [1,-1]){
   if(facing<0)await page.getByRole('button',{name:'Лицом влево',exact:true}).click();
   for(const [phase,times]of [['Ожидание',[600]],['Ходьба',[300,600]],['Базовая атака',[200,400,525,600,700,900]],['Ультимейт',[400,800,1000]],['Смерть',[300,700,1300]]]){
    await page.getByRole('button',{name:phase,exact:true}).click();
    for(const time of times){
     await page.getByRole('slider',{name:'Положение анимации',exact:true}).fill(String(time));await page.waitForTimeout(45);
     const grip=await canvas.evaluate(canvas=>JSON.parse(canvas.dataset.grips).find(actor=>actor.hero==='iskra'));
     assert.ok(Math.hypot(grip.hand.x-grip.handle.x,grip.hand.y-grip.handle.y)<.05,'Weapon handle leaves the fist');checks++;
     if(phase==='Ожидание'||phase==='Базовая атака'&&[400,600,900].includes(time)){
      const box=await canvas.boundingBox();await page.screenshot({path:fileURLToPath(new URL(`iskra-grip-${facing}-${phase==='Ожидание'?'idle':time}.png`,directory)),clip:{x:box.x+box.width/5,y:box.y+65,width:box.width/5,height:220}});
     }
    }
   }
  }
  assert.deepEqual(errors,[]);console.log(`Iskra grip: ${checks} poses in both directions; handle stays inside the fist`);
 }finally{await page.close();}
}
