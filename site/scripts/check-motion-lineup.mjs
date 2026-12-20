import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {seekReviewFrame} from './review-controls.mjs';

export async function checkMotionLineup(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),samples=[],errors=[];page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Движения',exact:true}).click();const canvas=page.locator('.ab-motion-canvas canvas');await canvas.waitFor();
  await seekReviewFrame(page,600,'Положение анимации','.ab-motion-canvas canvas');
  for(const [width,height] of [[1366,768],[1920,1080],[2560,1440]]){
   await page.setViewportSize({width,height});
   for(const appearance of ['color','gray','silhouette']){
    await page.getByRole('combobox',{name:'Вид пятёрки',exact:true}).selectOption(appearance);await page.waitForFunction(appearance=>document.querySelector('.ab-motion-canvas canvas')?.dataset.appearance===appearance,appearance);
    const state=await canvas.evaluate(c=>({width:c.width,height:c.height,size:Number(c.dataset.figureSize),bounds:JSON.parse(c.dataset.figureBounds),grips:JSON.parse(c.dataset.grips),groundOverlap:Number(c.dataset.groundOverlap)}));
    assert.equal(state.bounds.length,5);assert.ok(state.bounds.every(b=>b.x>=0&&b.y>=0&&b.x+b.width<=state.width&&b.y+b.height<=state.height),'all five native-size silhouettes fit without cropping');assert.ok(state.groundOverlap<=1);
    const controls=await page.locator('.ab-motion-controls').evaluate(node=>({right:node.getBoundingClientRect().right,width:innerWidth}));assert.ok(controls.right<=controls.width);
    samples.push({viewport:[width,height],appearance,...state});writeFileSync(new URL(`five-lineup-${appearance}-${width}.png`,directory),Buffer.from((await canvas.evaluate(c=>c.toDataURL())).split(',')[1],'base64'));
   }
  }
  assert.deepEqual(errors,[]);writeFileSync(new URL('five-lineup.json',directory),JSON.stringify({samples,errors},null,2));console.log('Five native arena-size figures: color, gray and silhouettes at three desktop sizes, without names or cropping');
 }catch(error){await page.screenshot({path:fileURLToPath(new URL('five-lineup-failure.png',directory))});throw error;}finally{await page.close();}
}
