import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';

/** Capture the first actual bad frame, rather than a later paused menu. */
export async function checkEqualContact(browser,url,directory){
 const isLast=process.argv.includes('--last-contact'),name=isLast?'last-enemy':'equal';const page=await browser.newPage({viewport:{width:1920,height:1080}});
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:isLast?'Пятеро против последнего · без наград':'Равный бой · 3 волны',exact:true}).click();const canvas=page.locator('.ab-arena canvas');await canvas.waitFor();
  await page.getByRole('button',{name:'Пауза',exact:true}).click();await page.getByRole('button',{name:'Эффекты и полосы включены',exact:true}).click();await page.getByRole('combobox',{name:'Темп просмотра боя',exact:true}).selectOption('2');
  await page.evaluate(()=>{window.contactFailure=undefined;window.contactWatch=true;function watch(){const canvas=document.querySelector('.ab-arena canvas');if(canvas&&Number(canvas.dataset.contactPixelMiss)>1&&!window.contactFailure)window.contactFailure={time:Number(canvas.dataset.replayTime),worst:JSON.parse(canvas.dataset.contactPixelWorst),image:canvas.toDataURL('image/png')};if(window.contactWatch)requestAnimationFrame(watch);}requestAnimationFrame(watch);});
  await page.getByRole('button',{name:'Вернуться в бой',exact:true}).click();await page.waitForFunction(()=>window.contactFailure||Number(document.querySelector('.ab-arena canvas')?.dataset.replayTime)>=19200,{},{timeout:30000});
  await page.getByRole('button',{name:'Пауза',exact:true}).click();await page.getByRole('combobox',{name:'Темп просмотра боя',exact:true}).selectOption('0.25');await page.getByRole('button',{name:'Вернуться в бой',exact:true}).click();
  await page.waitForFunction(()=>window.contactFailure||Number(document.querySelector('.ab-arena canvas')?.dataset.replayTime)>=22000,{},{timeout:30000});await page.getByRole('button',{name:'Пауза',exact:true}).click();
  const result=await page.evaluate(()=>{window.contactWatch=false;const c=document.querySelector('.ab-arena canvas');return window.contactFailure??{time:Number(c.dataset.replayTime),worst:undefined,image:c.toDataURL('image/png')};});
  writeFileSync(new URL(`battle-${name}-contact.png`,directory),Buffer.from(result.image.split(',')[1],'base64'));writeFileSync(new URL(`battle-${name}-contact.json`,directory),JSON.stringify({time:result.time,worst:result.worst},null,2));assert.equal(result.worst,undefined,JSON.stringify(result.worst));console.log('Equal battle: close contact remains on opaque body through 22 seconds, including a slowed impact window');
 }finally{await page.close();}
}
