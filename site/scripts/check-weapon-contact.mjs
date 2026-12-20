import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {desktopViewports} from './desktop-viewports.mjs';
export async function checkWeaponContact(browser,url,directory){
 for(const [width,height] of desktopViewports){
  const page=await browser.newPage({viewport:{width,height}});
  try{
   await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бои',exact:true}).click();await page.getByRole('button',{name:'Образец анимаций · 3 волны',exact:true}).click();
   const canvas=page.locator('.ab-arena canvas');await canvas.waitFor();
   await page.waitForFunction(()=>Number(document.querySelector('.ab-arena canvas')?.dataset.contactChecks)>30,{},{timeout:25000});
   await page.getByRole('button',{name:'Пауза',exact:true}).click();
   const contact=await canvas.evaluate(canvas=>({checks:Number(canvas.dataset.contactChecks),maxGapOutsideBody:Number(canvas.dataset.contactMiss),pixelMiss:Number(canvas.dataset.contactPixelMiss??0),pixelWorst:canvas.dataset.contactPixelWorst}));
   console.log('Weapon contact',width,height,contact,await canvas.getAttribute('data-contact-worst'));
   assert.ok(contact.checks>30);assert.ok(contact.pixelMiss<=1,`Visible body miss: ${contact.pixelWorst}`);assert.ok(contact.maxGapOutsideBody<.035,'Weapon tip must enter the target body at impact');
   await page.screenshot({path:fileURLToPath(new URL(`weapon-contact-${width}.png`,directory))});
  }finally{await page.close();}
 }
}
