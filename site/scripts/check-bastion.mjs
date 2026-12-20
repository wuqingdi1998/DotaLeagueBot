import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFileSync} from 'node:fs';
import {seekBastionFrame} from './review-controls.mjs';

export async function checkBastion(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768},recordVideo:{dir:fileURLToPath(directory),size:{width:1366,height:768}}}),errors=[],results=[];
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бастион',exact:true}).click();
  const canvas=page.locator('.ab-bastion-canvas canvas');await canvas.waitFor();
  async function seek(time){
   await seekBastionFrame(page,time);
  }
  for(const [mode,time,name] of [['Ожидание',600,'idle'],['Проверить меч',1200,'gesture-sword'],['Поправить щит',1450,'gesture-shield'],['Ходьба',2000,'walk'],['Жест мечом → атака',700,'gesture-sword-interrupt'],['Жест щитом → атака',700,'gesture-shield-interrupt'],['Атака 1',600,'attack-1'],['Атака 2',600,'attack-2'],['Атака 3',600,'attack-3'],['Атака 4',600,'attack-4'],['Удар щитом',800,'basic'],['Каменный обет',800,'ultimate'],['Получение урона',710,'hit'],['Блок щитом',710,'block'],['Оглушение',800,'stun'],['Смерть',2550,'death']]){
   await page.getByRole('button',{name:mode,exact:true}).click();await page.waitForFunction(mode=>document.querySelector('.ab-bastion-canvas canvas')?.dataset.reviewMode===mode&&document.querySelector('.ab-bastion-modes button[aria-pressed=true]')?.textContent===mode,mode);await seek(time);
   const diagnostic=JSON.parse(await canvas.getAttribute('data-bastion'));if(mode!=='Смерть'){assert.ok(diagnostic.footError<.5,`${mode}: sole must match planted target`);assert.ok(diagnostic.reachError<.5,`${mode}: legs must keep their length`);assert.ok(diagnostic.groundOverlap<2,`${mode}: body must stay above ground ${JSON.stringify(diagnostic)}`);}else assert.ok(diagnostic.groundOverlap<1);if(mode.startsWith('Атака ')||mode==='Удар щитом'||mode.includes('→ атака'))assert.ok(diagnostic.contactGap<5,`${mode}: weapon or shield must reach the victim`);if(['Ожидание','Проверить меч','Поправить щит','Ходьба','Удар щитом','Каменный обет','Получение урона','Блок щитом','Оглушение'].includes(mode))assert.ok(diagnostic.weaponTip.y<diagnostic.weaponGrip.y-30,`${mode}: sword point must remain above the hand`);if(mode.startsWith('Атака ')||mode==='Удар щитом'||mode.includes('→ атака'))assert.ok(diagnostic.contactChecks>0&&diagnostic.pixelContactMiss<=1,`${mode}: visible body contact ${diagnostic.pixelContactMiss}px`);results.push({mode,time,...diagnostic});
   await page.screenshot({path:fileURLToPath(new URL(`bastion-${name}-1366.png`,directory))});
  }
  await page.getByRole('button',{name:'Ожидание',exact:true}).click();
  for(const facing of [1,-1]){
   if(facing<0)await page.getByRole('button',{name:'Развернуть',exact:true}).click();await seek(600);
   const state=JSON.parse(await canvas.getAttribute('data-bastion')),box=await canvas.boundingBox();assert.ok(state.weaponTip.y<state.weaponGrip.y-30);
   assert.ok((state.weaponTip.x-state.weaponGrip.x)*facing>0,'Ready sword must point forward, toward the facing direction');
   const shield=state.shieldBounds,grip=state.weaponGrip;assert.ok(grip.x<shield.x-5||grip.x>shield.x+shield.width+5,'Ready sword hand is hidden by own shield');assert.ok(state.kneeAngles.every(angle=>Math.abs(angle)<.5),'Ready knees must not remain in a crouch');
   await page.screenshot({path:fileURLToPath(new URL(`bastion-ready-${facing}.png`,directory)),clip:{x:box.x+state.root.x-150,y:box.y+state.root.y-270,width:300,height:275}});
  }
  await page.getByRole('button',{name:'Развернуть',exact:true}).click();
  const paths=[];
  for(const mode of ['Атака 1','Атака 2','Атака 3','Атака 4']){
   await page.getByRole('button',{name:mode,exact:true}).click();await page.waitForFunction(mode=>document.querySelector('.ab-bastion-modes button[aria-pressed=true]')?.textContent===mode,mode);
   const path=[];
   for(const [time,phase] of [[420,'windup'],[600,'impact'],[840,'recovery']]){await seek(time);const frame=JSON.parse(await canvas.getAttribute('data-bastion'));path.push({time,x:frame.weaponTip.x-frame.root.x,y:frame.weaponTip.y-frame.root.y});await page.screenshot({path:fileURLToPath(new URL(`bastion-${mode.slice(-1)}-${phase}-1366.png`,directory))});}
   paths.push({mode,path});
  }
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const distance=Math.hypot(paths[i].path[0].x-paths[j].path[0].x,paths[i].path[0].y-paths[j].path[0].y);assert.ok(distance>15,`Attacks ${i+1}/${j+1} need distinct visible wind-ups`);}
  await page.getByRole('button',{name:'Ходьба',exact:true}).click();await page.getByRole('button',{name:'Опора стоп',exact:true}).click();
  const walking=[];
  for(const diagonal of ['0','-1','1'])for(const tempo of ['0.6','1','1.5']){
   await page.getByRole('combobox',{name:'Направление движения и цели'}).selectOption(diagonal);await page.getByRole('combobox',{name:'Темп ходьбы'}).selectOption(tempo);await seek(1000);await page.getByRole('button',{name:'Продолжить',exact:true}).click();
   const frames=await page.evaluate(()=>new Promise(resolve=>{const frames=[];let count=0;const read=()=>{const canvas=document.querySelector('.ab-bastion-canvas canvas');frames.push(JSON.parse(canvas.dataset.bastion));if(++count>=45)resolve(frames);else requestAnimationFrame(read);};requestAnimationFrame(read);}));
   await page.getByRole('button',{name:'Пауза',exact:true}).click();let drift=0,soleDrift=0,solePenetration=0,planted=0;
   for(let frame=1;frame<frames.length;frame++)for(let foot=0;foot<2;foot++)if(frames[frame].planted[foot]&&frames[frame-1].planted[foot]){
    planted++;drift=Math.max(drift,Math.hypot(frames[frame].feet[foot].x-frames[frame-1].feet[foot].x,frames[frame].feet[foot].y-frames[frame-1].feet[foot].y));
    for(const mark of ['heel','toe']){const a=frames[frame-1].artworkSoles[foot][mark],b=frames[frame].artworkSoles[foot][mark];soleDrift=Math.max(soleDrift,Math.hypot(a.x-b.x,a.y-b.y));solePenetration=Math.max(solePenetration,b.y-frames[frame].anchors[foot].y);}
   }
   assert.ok(planted>10);assert.ok(drift<1,`Walk ${diagonal}/${tempo}: planted foot slides ${drift}px`);assert.ok(soleDrift<1,`Walk ${diagonal}/${tempo}: painted heel/toe slides ${soleDrift}px`);assert.ok(solePenetration<1,`Walk: painted sole crosses ground ${solePenetration}px`);walking.push({diagonal,tempo,drift,soleDrift,solePenetration,planted,maxPoseError:Math.max(...frames.map(frame=>frame.footError))});
  }
  await page.getByRole('button',{name:'Смерть',exact:true}).click();
  for(const facing of [1,-1]){if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();
  for(const action of ['Ожидание','Ходьба','Атака 1','Атака 2','Атака 3','Атака 4','Навык','Ультимейт']){
   await page.getByRole('combobox',{name:'Действие перед смертью'}).selectOption(action);await seek(2550);assert.ok(JSON.parse(await canvas.getAttribute('data-bastion')).groundOverlap<1);const image=await canvas.screenshot();await page.waitForTimeout(160);assert.equal((await canvas.screenshot()).equals(image),true,`Death from ${action}: body must settle`);await page.screenshot({path:fileURLToPath(new URL(`bastion-death-${action}-${facing}-1366.png`,directory))});
  }
  }
  await page.getByRole('button',{name:'Развернуть',exact:true}).click();
  // Real-time playback is recorded after pose checks so the material shows full actions.
  for(const mode of ['Атака 1','Атака 2','Атака 3','Атака 4','Удар щитом','Каменный обет','Цепочка атак','Переходы']){
   await page.getByRole('button',{name:mode,exact:true}).click();await page.waitForTimeout(mode==='Цепочка атак'?6400:mode==='Переходы'?6400:1450);
  }
  results.push({paths,walking});
  assert.deepEqual(errors,[]);writeFileSync(new URL('bastion-review.json',directory),JSON.stringify(results,null,2));
  console.log('Bastion review states',JSON.stringify(results.map(result=>({mode:result.mode,footError:result.footError,reachError:result.reachError,groundOverlap:result.groundOverlap,action:result.action}))));
 }catch(error){await page.screenshot({path:fileURLToPath(new URL('bastion-review-failure.png',directory))});throw error;}finally{const video=page.video();await page.close();await video.saveAs(fileURLToPath(new URL('bastion-review.webm',directory)));}
}
