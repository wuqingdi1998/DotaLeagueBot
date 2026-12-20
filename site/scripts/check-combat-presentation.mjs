import {openCampaign} from './battle-navigation.mjs';
import {standardDesktopViewports} from './desktop-viewports.mjs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {renameSync} from 'node:fs';

export async function checkCombatPresentation(browser,url,directory){
 const sizes=standardDesktopViewports.filter(([width])=>!process.env.HEROES_COMBAT_WIDTH||width===Number(process.env.HEROES_COMBAT_WIDTH));
 assert.ok(sizes.length,'Requested combat viewport must exist');
 for(const [width,height] of sizes){
  const context=await browser.newContext({viewport:{width,height},recordVideo:width===1366?{dir:fileURLToPath(directory),size:{width,height}}:undefined});
  const page=await context.newPage(),errors=[],assets=new Set();
  await page.addInitScript(()=>{
   const Native=window.AudioContext;
   window.AudioContext=class extends Native{
    constructor(...args){super(...args);window.combatAudioCheck={context:this,voices:0};}
    createOscillator(){const oscillator=super.createOscillator(),start=oscillator.start.bind(oscillator);oscillator.start=(...args)=>{window.combatAudioCheck.voices++;return start(...args);};return oscillator;}
   };
  });
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.url().includes('-cutout.webp')){assets.add(new URL(response.url()).pathname);if(response.status()>=400)errors.push(`Asset ${response.status()}`);}});
  const video=page.video();
  try{
   await page.goto(url);
   await page.getByRole('button',{name:'Разработчик',exact:true}).click();
   await page.getByRole('button',{name:'Бои',exact:true}).click();
   const tickets=await page.locator('.ab-tickets').innerText();
   await page.getByRole('button',{name:'Образец анимаций · 3 волны',exact:true}).click();
   const arena=page.locator('.ab-arena');await arena.locator('canvas').waitFor();
   await page.waitForFunction(()=>document.querySelector('.ab-arena')?.getAttribute('data-battle-phase')==='fight',{},{timeout:20000});
   await arena.locator('canvas').click();
   await page.getByRole('button',{name:'Пауза',exact:true}).click();
   await page.getByRole('button',{name:'Звук включён',exact:true}).click();
   assert.equal(await page.getByRole('button',{name:'Звук выключен',exact:true}).getAttribute('aria-pressed'),'false');
   await page.getByRole('button',{name:'Звук выключен',exact:true}).click();
   await page.getByRole('button',{name:'Продолжить',exact:true}).click();
   await page.getByRole('button',{name:'Пауза',exact:true}).click();
   await page.waitForTimeout(180);
   const paused=await arena.screenshot();await page.waitForTimeout(180);
   assert.equal((await arena.screenshot()).equals(paused),true,'paused geometry and effects are frozen');
   await page.getByRole('button',{name:'Продолжить',exact:true}).click();
   await page.waitForTimeout(1800);
   await page.waitForFunction(()=>window.combatAudioCheck?.voices>0,{},{timeout:15000});
   assert.equal(await page.evaluate(()=>window.combatAudioCheck?.context.state),'running','Web Audio actually schedules sound in a running context');
   await page.screenshot({path:fileURLToPath(new URL(`combat-actions-${width}.png`,directory))});
   for(const asset of ['/autobattler/bastion-cutout.webp','/autobattler/iskra-cutout.webp'])assert.equal(assets.has(asset),true,asset);
   await page.getByRole('button',{name:'Скорость ×1',exact:true}).click();
   // At ×2 a narrow impact peak can fall between RAF samples. Full angle coverage is measured at ×1; phase tests measure both speeds.
   await page.getByRole('button',{name:'Скорость ×2',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('.ab-arena')?.getAttribute('data-battle-phase')==='march',{},{timeout:25000});
   await page.screenshot({path:fileURLToPath(new URL(`combat-march-${width}.png`,directory))});
   await page.waitForFunction(()=>document.querySelector('.ab-arena')?.getAttribute('data-battle-wave')==='3'&&document.querySelector('.ab-arena')?.getAttribute('data-battle-phase')==='boss',{},{timeout:30000});
   await page.waitForTimeout(180);
   assert.equal(await page.getByText('Появление босса',{exact:false}).count(),0);
   await page.screenshot({path:fileURLToPath(new URL(`combat-boss-${width}.png`,directory))});
   await page.getByRole('button',{name:'К кампании',exact:true}).waitFor({timeout:30000});
   assert.equal(await page.getByRole('heading',{name:'ПОБЕДА',exact:true}).count(),1);
   const contact=await arena.locator('canvas').evaluate(canvas=>({checks:canvas.dataset.contactChecks,miss:canvas.dataset.contactMiss,heroes:canvas.dataset.contactHeroes,directions:canvas.dataset.contactDirections,facings:canvas.dataset.contactFacings,worst:canvas.dataset.contactWorst,bastionActions:canvas.dataset.bastionActions}));console.log('Contact measurements',width,contact);
   for(const action of ['attack-1','attack-2','attack-3','attack-4','basic','ultimate'])assert.ok(contact.bastionActions.includes(action),`Bastion must perform ${action} in real battle`);assert.ok(Number(contact.checks)>50);assert.ok(Number(contact.miss)<.025,'Melee weapon must reach the target body throughout three waves');assert.equal(contact.heroes,'bastion,iskra,orion,selena');assert.equal(contact.directions,'down,level,up');assert.equal(contact.facings,'-1,1');
   assert.equal(await page.locator('.ab-tickets').innerText(),tickets);
   assert.equal(await page.getByText('Образец анимаций · награды не начисляются',{exact:true}).count(),1);
   const clipped=await page.locator('.ab-game button,.ab-game a').evaluateAll(items=>items.filter(item=>{const b=item.getBoundingClientRect();return b.right>innerWidth+1||b.left<0||b.bottom>innerHeight+1||b.top<0;}).map(item=>item.textContent));assert.deepEqual(clipped,[]);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight),false);
   assert.deepEqual(errors,[]);
   await page.evaluate(()=>{window.previousCombatContext=window.combatAudioCheck.context;});
   await page.getByRole('button',{name:'Повторить запись',exact:true}).click();
   await page.waitForFunction(()=>{const arena=document.querySelector('.ab-arena'),canvas=arena?.querySelector('canvas');return arena?.getAttribute('data-battle-wave')==='1'&&canvas?.getAttribute('data-replay-time')==='0';});
   assert.equal(await page.locator('.ab-arena canvas').count(),1);assert.equal(await page.locator('.ab-tickets').innerText(),tickets);
   await page.waitForFunction(()=>window.previousCombatContext.state==='closed');
   await openCampaign(page);
   await page.waitForFunction(()=>window.combatAudioCheck?.context.state==='closed');
   console.log(`Combat: articulated assets, pause, sound, march, final wave without an invented boss and victory verified ${width}×${height}`);
  }catch(error){await page.screenshot({path:fileURLToPath(new URL(`combat-failure-${width}.png`,directory))});throw error;}finally{
   await context.close();
   if(video)renameSync(await video.path(),fileURLToPath(new URL('combat-review.webm',directory)));
  }
 }
 const poison=await browser.newPage({viewport:{width:1366,height:768}});
 try{
  await poison.goto(url);await poison.getByRole('button',{name:'Разработчик',exact:true}).click();
  await poison.getByRole('button',{name:'Бои',exact:true}).click();
  const balance=await poison.locator('.ab-tickets').innerText();
  await poison.getByRole('button',{name:'Яд Селены · тест без наград',exact:true}).click();
  await poison.locator('.ab-member-statuses .is-debuff[title^="Яд"]').first().waitFor({timeout:25000});
  assert.ok(Number(await poison.locator('.ab-arena canvas').getAttribute('data-poison-count'))>0);
  await poison.getByRole('button',{name:'Пауза',exact:true}).click();
  await poison.locator('.ab-member-statuses .is-debuff[title^="Яд"]').first().waitFor();
  assert.ok(await poison.locator('.ab-member-statuses .is-debuff[title^="Яд"]').count()>0,'Recorded poison must appear above its portrait');
  await poison.screenshot({path:fileURLToPath(new URL('selena-poison-1366.png',directory))});
  assert.equal(await poison.locator('.ab-tickets').innerText(),balance);
  console.log('Selena poison is visible in a real battle without spending profile resources');
 }finally{await poison.close();}

 for(const [width,height] of standardDesktopViewports){
 const skill=await browser.newPage({viewport:{width,height}});
 try{
  await skill.goto(url);await skill.getByRole('button',{name:'Герои',exact:true}).click();
  await skill.getByRole('button',{name:/^Селена, уровень 1/}).click();
  assert.equal(await skill.locator('.ab-skill-buttons button').count(),3);
  await skill.getByRole('button',{name:'Ультимейт',exact:true}).click();
  const dialog=skill.getByRole('dialog',{name:'Ультимейт',exact:true});await dialog.waitFor();
  assert.ok((await dialog.innerText()).includes('яд 10% атаки/сек. · 3 сек.'));
  const clipped=await dialog.evaluate(root=>[...root.querySelectorAll('p,small,h2,button')].filter(element=>{const r=element.getBoundingClientRect();return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight;}).map(element=>element.textContent));
  assert.deepEqual(clipped,[]);
  await skill.screenshot({path:fileURLToPath(new URL(`selena-poison-ability-${width}.png`,directory))});
 }finally{await skill.close();}

}
}
