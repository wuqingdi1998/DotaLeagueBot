import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {seekReviewFrame} from './review-controls.mjs';

export async function checkAuthoredDesktop(page,directory,hero){
 const canvas=page.locator('.ab-authored-canvas canvas'),samples=[];
 for(const [width,height] of [[1366,768],[1920,1080],[2560,1440]]){
  await page.setViewportSize({width,height});
  for(const appearance of ['color','gray','silhouette']){
   await page.getByRole('combobox',{name:'Вид героя',exact:true}).selectOption(appearance);await page.getByRole('button',{name:'Ожидание',exact:true}).click();await seekReviewFrame(page,600,'Кадр героя','.ab-authored-canvas canvas');
   const color=await canvas.evaluate(canvas=>{const pose=JSON.parse(canvas.dataset.authored);return [...canvas.getContext('2d').getImageData(Math.round(pose.root.x),Math.round(pose.root.y-pose.size*.55),1,1).data];});
   if(appearance==='gray')assert.ok(Math.max(...color.slice(0,3))-Math.min(...color.slice(0,3))<=2);if(appearance==='silhouette')assert.ok([8,11,16].every((value,index)=>Math.abs(color[index]-value)<=3));
   const controls=await page.getByRole('region',{name:'Индивидуальные движения героев',exact:true}).locator('button,select,input').evaluateAll(nodes=>nodes.map(node=>{const rect=node.getBoundingClientRect();return {left:rect.left,right:rect.right,bottom:rect.bottom};}));assert.ok(controls.every(rect=>rect.left>=0&&rect.right<=width&&rect.bottom<=height));
   writeFileSync(new URL(`${hero}-${appearance}-${width}.png`,directory),Buffer.from((await canvas.evaluate(canvas=>canvas.toDataURL())).split(',')[1],'base64'));samples.push({width,height,appearance,color});
  }
 }
 await page.getByRole('combobox',{name:'Вид героя',exact:true}).selectOption('color');await page.setViewportSize({width:1366,height:768});await page.emulateMedia({reducedMotion:'reduce'});await page.getByRole('button',{name:'Атака 1',exact:true}).click();await seekReviewFrame(page,hero==='ruta'?400:600,'Кадр героя','.ab-authored-canvas canvas');const reduced=JSON.parse(await canvas.getAttribute('data-authored'));
 if(hero==='ruta'){const release=reduced.sources.find(source=>source.kind==='release'&&source.time===400);assert.ok(release&&Math.hypot(release.point.x-reduced.tip.x,release.point.y-reduced.tip.y)<.5);assert.equal(reduced.contactChecks,0);}else assert.ok(reduced.contactChecks>0&&reduced.pixelMiss<=1);
 await page.emulateMedia({reducedMotion:'no-preference'});
 writeFileSync(new URL(`${hero}-desktop.json`,directory),JSON.stringify({samples,reduced},null,2));return samples;
}
