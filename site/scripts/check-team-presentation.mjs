import {desktopViewports} from './desktop-viewports.mjs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

export async function checkTeamPresentation(browser,url,directory){
 for(const [width,height] of desktopViewports){
  const page=await browser.newPage({viewport:{width,height},hasTouch:false}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
   await page.goto(`${url}/?formation=1`);await page.getByRole('button',{name:'Команда',exact:true}).click();
   const team=page.locator('.ab-team-scene'),cards=team.locator('.ab-roster .ab-card');
   await cards.nth(4).waitFor();await page.evaluate(()=>document.fonts.ready);
   await page.locator('.ab-saving').waitFor({state:'hidden'});
   assert.equal(await team.getByText('Выберите место, затем героя',{exact:true}).count(),0);
   assert.equal(await team.getByText('0 / 5 героев',{exact:true}).count(),0);
   assert.equal(await team.getByRole('button',{name:'О герое',exact:true}).count(),0);
   assert.equal(await team.getByRole('button',{name:'Убрать героя',exact:true}).count(),0);
   assert.equal(await team.locator('.ab-card-info').count(),0);
   const boxes=await cards.evaluateAll(items=>items.map(item=>{const r=item.getBoundingClientRect();return {x:r.x,y:r.y};}));
   assert.ok(Math.abs(boxes[0].x-boxes[1].x)<1&&boxes[1].y>boxes[0].y&&boxes[2].x>boxes[0].x&&Math.abs(boxes[2].y-boxes[0].y)<1,'Cards fill down each column');
   assert.equal(await cards.first().getAttribute('data-formation-hero'),'orion');
   assert.ok(await cards.first().locator('strong').evaluate(element=>parseFloat(getComputedStyle(element).fontSize))>=20);
   await page.screenshot({path:fileURLToPath(new URL(`team-empty-${width}.png`,directory))});
   const firstBox=await cards.first().boundingBox();
   await page.mouse.move(firstBox.x+firstBox.width/2,firstBox.y+firstBox.height/2);await page.mouse.down();
   await page.getByRole('dialog',{name:'Орион',exact:true}).waitFor();await page.mouse.up();
   await page.getByRole('button',{name:'Закрыть героя',exact:true}).click();
   assert.equal(await team.locator('.ab-field-slot[data-formation-hero]').count(),0,'Hold does not assign a hero');
   await cards.first().click();assert.equal(await team.locator('[data-formation-slot="0"]').getAttribute('data-formation-hero'),'orion');
   await team.getByRole('button',{name:'По уровню'}).click();assert.equal(await cards.first().getAttribute('data-formation-hero'),'bastion');
   await team.getByRole('button',{name:'По редкости'}).click();assert.equal(await cards.first().getAttribute('data-formation-hero'),'orion');
   await team.getByRole('button',{name:'Эпические',exact:true}).click();assert.equal(await cards.count(),1);assert.equal(await cards.first().getAttribute('data-formation-hero'),'ruta');
   await team.getByRole('button',{name:'Эпические',exact:true}).click();
   async function drag(source,target){
    await source.scrollIntoViewIfNeeded();const a=await source.boundingBox();await page.mouse.move(a.x+a.width/2,a.y+Math.min(12,a.height*.2));await page.mouse.down();
    for(let attempt=0;attempt<50;attempt++){
     const b=await target.boundingBox(),scene=await page.locator('.ab-scene').boundingBox(),isOccupied=(await target.getAttribute('data-formation-hero'))!==null,x=b.x+b.width/2,y=isOccupied?b.y+b.height-2:b.y+b.height/2;
     if(y>=scene.y+30&&y<=scene.y+scene.height-30){await page.mouse.move(x,y,{steps:12});break;}
     await page.mouse.move(x,y<scene.y+30?scene.y+12+attempt%2:scene.y+scene.height-12-attempt%2,{steps:2});await page.waitForTimeout(20);
     if(attempt===49)throw new Error('Drag auto-scroll did not reach the target');
    }
    await page.mouse.up();
   }
   const slot=team.locator('[data-formation-slot="0"]');
   await drag(slot,team.locator('.ab-roster-tools'));assert.equal(await slot.getAttribute('data-formation-hero'),null);
   for(let i=0;i<5;i++){await drag(cards.nth(i),team.locator(`[data-formation-slot="${i}"]`));}
   assert.equal(await team.locator('.ab-field-slot[data-formation-hero]').count(),5,'Drag assigns without opening details');
   const initial=await team.locator('[data-formation-slot="0"]').getAttribute('data-formation-hero');
   await drag(team.locator('[data-formation-slot="0"]'),team.locator('[data-formation-slot="8"]'));
   assert.equal(await team.locator('[data-formation-slot="8"]').getAttribute('data-formation-hero'),initial);
   const partner=await team.locator('[data-formation-slot="1"]').getAttribute('data-formation-hero');
   await drag(team.locator('[data-formation-slot="8"]'),team.locator('[data-formation-slot="1"]'));
   assert.equal(await team.locator('[data-formation-slot="8"]').getAttribute('data-formation-hero'),partner);
   assert.equal(await team.locator('[data-formation-slot="1"]').getAttribute('data-formation-hero'),initial);
   // Keep the original hold scenario on an occupied cell.
   await drag(team.locator('[data-formation-slot="1"]'),team.locator('[data-formation-slot="0"]'));
   await drag(cards.first(),team.locator('.ab-roster-tools'));
   assert.equal(await team.locator('.ab-field-slot[data-formation-hero]').count(),5,'Moving a roster card within the roster does not remove its assigned hero');
   assert.equal(await page.getByRole('dialog').count(),0);
   const field=await slot.boundingBox(),point={x:field.x+field.width/2,y:field.y+field.height/2};
   await page.mouse.move(point.x,point.y);await page.mouse.down();await page.getByRole('dialog').waitFor();await page.mouse.up();
   await page.getByRole('button',{name:'Закрыть героя',exact:true}).click();
   await page.getByRole('dialog').waitFor({state:'hidden'});
   await team.getByRole('button',{name:'Сохранить',exact:true}).click();await team.getByText('Состав сохранён',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight),false);
   const clipped=await team.evaluate(root=>[...root.querySelectorAll('button,small,strong,.ab-unit-level')].filter(element=>element.checkVisibility()).filter(element=>{const r=element.getBoundingClientRect(),bounds=root.closest('.ab-scene').getBoundingClientRect();return r.left<bounds.left-1||r.right>bounds.right+1;}).map(element=>element.textContent));
   assert.deepEqual(clipped,[],`${width}: visible controls and labels fit`);
   const overlaps=await team.locator('.ab-field-label[data-side="0"]').evaluateAll(slots=>slots.flatMap((slot,index)=>[...slot.querySelectorAll('small,.ab-unit-level')].flatMap(label=>slots.slice(index+1).flatMap(other=>[...other.querySelectorAll('small,.ab-unit-level')].filter(next=>{const a=label.getBoundingClientRect(),b=next.getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;}).map(next=>`${label.textContent}/${next.textContent}`)))));
   assert.deepEqual(overlaps,[],`${width}: different heroes' labels do not overlap`);
   await page.screenshot({path:fileURLToPath(new URL(`team-filled-${width}.png`,directory))});
   await page.getByRole('button',{name:'Кампания',exact:true}).click();await page.getByRole('button',{name:/^Подготовить отряд/}).click();
   const preparation=page.locator('.ab-team-scene');assert.equal(await preparation.locator('.ab-field-unit').count(),18);
   assert.equal(await preparation.locator('.ab-field-unit .ab-portrait').evaluateAll(items=>items.every(item=>item.getBoundingClientRect().height>=30)),true,`${width}: preparation figures retain visible height`);

   const centers=await preparation.locator('.ab-tactics-field').evaluate(root=>[...root.querySelectorAll('[data-formation-slot]')].map(unit=>{const cell=root.querySelector(`[data-cell-slot="${unit.dataset.formationSlot}"]`),u=unit.getBoundingClientRect(),c=cell.getBoundingClientRect();return {slot:unit.dataset.formationSlot,error:Math.hypot(u.x+u.width/2-c.x-c.width/2,(unit.classList.contains('is-empty')?u.y+u.height/2:u.bottom)-c.y-c.height/2)};}));
   assert.ok(centers.every(cell=>cell.error<1),`${width}: every figure shares its floor cell center`);
   const movingHero=await preparation.locator('[data-formation-slot][data-formation-hero]').first().getAttribute('data-formation-hero');
   for(let index=0;index<9;index++){if(await preparation.locator(`[data-formation-slot="${index}"]`).getAttribute('data-formation-hero')===movingHero)continue;await drag(preparation.locator(`[data-formation-slot][data-formation-hero="${movingHero}"]`),preparation.locator(`[data-formation-slot="${index}"]`));assert.equal(await preparation.locator(`[data-formation-slot="${index}"]`).getAttribute('data-formation-hero'),movingHero,`Preparation cell ${index}`);}
   const beforeInvalid=await preparation.locator('[data-formation-slot]').evaluateAll(items=>items.map(item=>item.dataset.formationHero??null));
   await drag(preparation.locator('[data-formation-slot][data-formation-hero]').first(),preparation.locator('.ab-floor-cell.is-center').first());
   assert.deepEqual(await preparation.locator('[data-formation-slot]').evaluateAll(items=>items.map(item=>item.dataset.formationHero??null)),beforeInvalid);
   await drag(preparation.locator('[data-formation-slot][data-formation-hero]').first(),preparation.locator('.ab-floor-cell.is-enemy').first());
   assert.deepEqual(await preparation.locator('[data-formation-slot]').evaluateAll(items=>items.map(item=>item.dataset.formationHero??null)),beforeInvalid);
   const fieldClips=await preparation.locator('.ab-tactics-field').evaluate(root=>{const bounds=root.getBoundingClientRect();return [...root.querySelectorAll('.ab-unit-level,.ab-field-label small')].filter(element=>element.checkVisibility()).filter(element=>{const r=element.getBoundingClientRect();return r.left<bounds.left-2||r.right>bounds.right+2||r.top<bounds.top-2||r.bottom>bounds.bottom+2;}).map(element=>element.textContent);});
   assert.deepEqual(fieldClips,[],`${width}: tabletop labels remain inside the field`);
   await page.locator('.ab-scene').evaluate(async root=>{await Promise.all(root.getAnimations({subtree:true}).filter(animation=>animation.effect?.getComputedTiming().iterations!==Infinity).map(animation=>animation.finished.catch(()=>{})));});
   await preparation.locator('.ab-team-actions').scrollIntoViewIfNeeded();
   const footer=await preparation.locator('.ab-team-actions').boundingBox(),scene=await page.locator('.ab-scene').boundingBox();assert.ok(footer.y+footer.height<=scene.y+scene.height+1,`${width}: preparation actions stay above navigation`);
   await page.screenshot({path:fileURLToPath(new URL(`team-preparation-${width}.png`,directory))});
   assert.deepEqual(errors,[]);console.log(`Team: two rows, larger text, sorting, hold, drag and save passed ${width}×${height}`);
  }catch(error){await page.screenshot({path:fileURLToPath(new URL(`team-failure-${width}.png`,directory))});throw error;}finally{await page.close();}
 }
}
