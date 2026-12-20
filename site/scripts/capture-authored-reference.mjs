import {writeFileSync} from 'node:fs';
import {seekReviewFrame} from './review-controls.mjs';

/** Export the application's own rendered ready pose as a close reference for the artist. */
export async function captureAuthoredReference(browser,url,directory,hero='iskra',title='Искра'){
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:title,exact:true}).click();const canvas=page.locator('.ab-authored-canvas canvas');await canvas.waitFor();
  for(const facing of [1,-1]){
   if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();await seekReviewFrame(page,600,'Кадр героя','.ab-authored-canvas canvas');
   const snapshot=await canvas.evaluate((canvas,hero)=>{const state=JSON.parse(canvas.dataset.authored),image=document.createElement('canvas'),size=state.size;image.width=Math.ceil(size*(hero==='orion'?2:1.35));image.height=Math.ceil(size*1.15);image.getContext('2d').drawImage(canvas,state.root.x-size*.68,state.root.y-size*1.1,image.width,image.height,0,0,image.width,image.height);return image.toDataURL('image/png');},hero);
   writeFileSync(new URL(`${hero}-rig-ready-${facing}.png`,directory),Buffer.from(snapshot.split(',')[1],'base64'));
  }
 }finally{await page.close();}
}
