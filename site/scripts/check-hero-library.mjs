import {desktopViewports} from './desktop-viewports.mjs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

export async function checkHeroLibrary(browser,url,directory){
 for(const [width,height] of desktopViewports){
  const page=await browser.newPage({viewport:{width,height},hasTouch:false});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  try{
   await page.goto(url);
   await page.getByRole('button',{name:'Герои',exact:true}).click();
   const library=page.locator('.ab-hero-library'),cards=library.locator('.ab-card');
   await cards.first().waitFor();
   async function settleBook(){await library.evaluate(async element=>{await Promise.all(element.getAnimations({subtree:true}).filter(animation=>animation.effect?.getComputedTiming().iterations!==Infinity).map(animation=>animation.finished.catch(()=>{})));});}
   await settleBook();
   const fonts=await page.evaluate(async()=>{
    await document.fonts.ready;
    return {heading:getComputedStyle(document.querySelector('.ab-library-title h2')).fontFamily,body:getComputedStyle(document.querySelector('.ab-rarity-sort')).fontFamily,loaded:['Forum','Manrope'].map(font=>document.fonts.check(`400 18px "${font}"`,'Селена Ёжик Щит 123'))};
   });
   assert.ok(fonts.heading.startsWith('Forum')&&fonts.body.startsWith('Manrope'));
   assert.deepEqual(fonts.loaded,[true,true],'Both local fonts include Cyrillic and have loaded');
   assert.equal(await library.locator('select').count(),0);
   assert.equal(await library.getByRole('button',{name:'Галерея',exact:true}).count(),0);
   assert.equal(await library.getByRole('button',{name:'Список',exact:true}).count(),0);
   const slots=library.locator('[data-book-slot]');
   assert.equal(await slots.count(),14);
   assert.equal(await slots.evaluateAll(items=>new Set(items.map(item=>Math.round(item.getBoundingClientRect().top))).size),2);
   assert.equal(await slots.evaluateAll(items=>new Set(items.map(item=>Math.round(item.getBoundingClientRect().left))).size),7);
   assert.deepEqual(await cards.evaluateAll(items=>items.map(item=>Number(item.parentElement.dataset.bookSlot))),[0,1,2,3,4]);
   assert.equal(await cards.evaluateAll(items=>new Set(items.map(item=>Math.round(item.getBoundingClientRect().top))).size),1);
   assert.equal(await cards.first().evaluate(element=>element.classList.contains('ab-Legendary')),true);
   const names=new Set();const next=library.getByRole('button',{name:'Следующие герои'}),previous=library.getByRole('button',{name:'Предыдущие герои'});
   for(let i=0;i<12;i++){
    assert.ok(await cards.count()>0);
    for(const name of await cards.locator('strong').allTextContents())names.add(name);
    if(await next.isDisabled())break;
    await next.click();
   }
   assert.equal(names.size,5);assert.equal(await next.isDisabled(),true);
   await library.getByRole('button',{name:'Эпические',exact:true}).click();
   assert.equal(await previous.isDisabled(),true);
   assert.equal(await cards.evaluateAll(items=>items.every(item=>item.classList.contains('ab-Epic'))),true);
   await library.getByRole('button',{name:'Легендарные',exact:true}).click();
   assert.equal(await library.getByRole('button',{name:'Эпические',exact:true}).getAttribute('aria-pressed'),'true');
   assert.equal(await cards.evaluateAll(items=>items.every(item=>!item.classList.contains('ab-Rare'))),true);
   await library.getByRole('button',{name:'Эпические',exact:true}).click();
   await library.getByRole('button',{name:'Легендарные',exact:true}).click();
   await library.getByRole('button',{name:'Редкость: от высокой к низкой',exact:true}).click();
   assert.equal(await cards.first().evaluate(element=>element.classList.contains('ab-Rare')),true);
   for(let index=0;index<((width===1366||width===1920)?5:1);index++){
    await cards.nth(index).click();const profile=page.getByRole('dialog');await profile.waitFor();
    const images=await profile.locator('.ab-portrait').evaluateAll(items=>Promise.all(items.map(async element=>{const url=getComputedStyle(element).backgroundImage.slice(5,-2);const image=new Image();image.src=url;await image.decode();return image.naturalWidth>0;})));
    assert.deepEqual(images,[true,true],`${width}: full portrait and combat figure load`);
    if(width===1366||width===1920)await page.screenshot({path:fileURLToPath(new URL(`hero-art-${index}-${width}.png`,directory))});
    await page.getByRole('button',{name:'Закрыть героя'}).click();
   }
   await library.getByRole('button',{name:'Редкость: от низкой к высокой',exact:true}).click();
   const bounds=await library.locator('.ab-library-book-scroll').boundingBox(),left=await previous.boundingBox(),right=await next.boundingBox();
   assert.ok(left.x+left.width<=bounds.x&&right.x>=bounds.x+bounds.width-1);
   assert.ok(left.height>left.width*3&&right.height>right.width*3);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight||document.documentElement.scrollWidth>innerWidth),false,`${width}: page overflow`);
   const clipped=await library.evaluate(root=>[...root.querySelectorAll('button,h2,.ab-card-role,.ab-card-caption')].filter(element=>!element.closest('.ab-library-book-scroll')).filter(element=>{const r=element.getBoundingClientRect();return r.top<0||r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1;}).map(element=>element.className));
   assert.deepEqual(clipped,[]);
   await settleBook();
   await page.screenshot({path:fileURLToPath(new URL(`hero-library-${width}.png`,directory))});
   await page.getByRole('button',{name:'Команда',exact:true}).click();
   const owned=page.locator('.ab-roster .ab-card');assert.equal(await owned.count(),5);
   await page.waitForTimeout(200);
   if(width>1000)assert.equal(await owned.evaluateAll(items=>items.every(item=>item.getBoundingClientRect().width<=180&&item.getBoundingClientRect().height>=80)),true);
   await page.screenshot({path:fileURLToPath(new URL(`five-roster-${width}.png`,directory))});
   assert.deepEqual(errors,[]);
   console.log(`Hero library: two rows, rarity circles, sorting, all pages and profile verified ${width}×${height}`);
  }finally{await page.close();}
 }
 const review=await browser.newPage({viewport:{width:1920,height:1080}});
 try{
  await review.goto(url);await review.getByRole('button',{name:'Разработчик',exact:true}).click();
  await review.getByRole('button',{name:'Образы',exact:true}).click();
  await review.locator('.ab-art-review article').last().waitFor();await review.evaluate(()=>document.fonts.ready);
  await review.waitForTimeout(500);
  await review.screenshot({path:fileURLToPath(new URL('art-five-heroes-1920.png',directory))});
  assert.equal(await review.locator('.ab-art-review article').count(),5);
 }finally{await review.close();}

 const upgrade=await browser.newPage({viewport:{width:1366,height:768}});
 try{
  await upgrade.goto(url);await upgrade.getByRole('button',{name:'Герои',exact:true}).click();
  await upgrade.getByRole('button',{name:/^Бастион, уровень 1/}).click();
  await upgrade.getByRole('button',{name:'Повысить уровень · 40 опыта',exact:true}).dblclick();
  await upgrade.getByRole('button',{name:'Повысить уровень · 80 опыта',exact:true}).waitFor();
  assert.equal(await upgrade.locator('.ab-profile-level strong').innerText(),'2');
  assert.ok(await upgrade.locator('.ab-stat-gain').count()===3);
  assert.equal(await upgrade.evaluate(()=>JSON.parse(sessionStorage.getItem('heroes-summon-fixture')).profile.experience),260);
  await upgrade.screenshot({path:fileURLToPath(new URL('level-up-1366.png',directory))});
  await upgrade.reload();await upgrade.getByRole('button',{name:'Герои',exact:true}).click();
  await upgrade.getByRole('button',{name:/^Бастион, уровень 2/}).click();
  assert.equal(await upgrade.locator('.ab-profile-level strong').innerText(),'2');
 }finally{await upgrade.close();}

}
