import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
export async function checkMotionReview(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Движения',exact:true}).click();
  const canvas=page.locator('.ab-motion-canvas canvas');await canvas.waitFor();
  const frames=[['Ожидание',600,'idle'],['Ходьба',600,'walk'],['Базовая атака',400,'windup'],['Базовая атака',600,'impact'],['Базовая атака',850,'recovery'],['Ультимейт',800,'ultimate'],['Попадание',410,'hit'],['Смерть',1350,'death']];
  for(const [phase,time,name] of frames){
   await page.getByRole('button',{name:phase,exact:true}).click();
   const slider=await page.getByRole('slider',{name:'Положение анимации',exact:true}).boundingBox();
   await page.mouse.click(slider.x+8+(slider.width-16)*time/3000,slider.y+slider.height/2);
   await page.waitForTimeout(150);
   await page.waitForFunction(({phase,time})=>{const canvas=document.querySelector('.ab-motion-canvas canvas');return canvas?.getAttribute('data-review-phase')===phase&&Math.abs(Number(canvas?.getAttribute('data-review-time'))-time)<60;},{phase,time});
   await page.waitForTimeout(100);
   await page.screenshot({path:fileURLToPath(new URL(`motion-five-${name}-1366.png`,directory))});
   if(name==='death'){assert.ok(Number(await canvas.getAttribute('data-ground-overlap'))<=1);const image=await canvas.screenshot();await page.waitForTimeout(200);assert.equal((await canvas.screenshot()).equals(image),true,'Landed bodies must not keep breathing or moving');}
  }
  await page.getByRole('button',{name:'Лицом влево',exact:true}).click();await page.waitForTimeout(100);
  assert.ok(Number(await canvas.getAttribute('data-ground-overlap'))<=1,'Mirrored weapons and bodies must remain above ground');
  await page.screenshot({path:fileURLToPath(new URL('motion-five-death-left-1366.png',directory))});
  assert.deepEqual(errors,[]);console.log('Motion review: five production rigs captured in eight motion states');
 }catch(error){await page.screenshot({path:fileURLToPath(new URL('motion-review-failure.png',directory))});throw error;}finally{await page.close();}
}
