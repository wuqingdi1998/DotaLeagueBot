import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFileSync,readFileSync,existsSync} from 'node:fs';
import {seekBastionFrame} from './review-controls.mjs';

export async function checkBastionMaterials(browser,url,directory){
 const captureOnly=process.argv.includes('--capture-only');
 if(!captureOnly){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),matrix=[],errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Бастион',exact:true}).click();
 const canvas=page.locator('.ab-bastion-canvas canvas');await canvas.waitFor();
 async function seek(time){
  await seekBastionFrame(page,time);
  return JSON.parse(await canvas.getAttribute('data-bastion'));
 }
 try{
  for(const facing of [1,-1]){
   if(facing===-1)await page.getByRole('button',{name:'Развернуть',exact:true}).click();
   for(const distance of ['200','260','320'])for(const diagonal of ['-1','0','1']){
    await page.getByRole('combobox',{name:'Дистанция цели'}).selectOption(distance);
    await page.getByRole('combobox',{name:'Направление движения и цели'}).selectOption(diagonal);
    for(const mode of ['Атака 1','Атака 2','Атака 3','Атака 4','Удар щитом']){
     await page.getByRole('button',{name:mode,exact:true}).click();const diagnostic=await seek(mode==='Удар щитом'?800:600);
     if(diagnostic.pixelContactMiss>1){await canvas.screenshot({path:fileURLToPath(new URL('bastion-contact-failure.png',directory))});writeFileSync(new URL('bastion-contact-failure.json',directory),JSON.stringify(diagnostic,null,2));}assert.ok(diagnostic.contactChecks>0,'exact contact frame must be inspected');assert.ok(diagnostic.contactGap<5,`${mode}, ${facing}/${distance}/${diagonal}: miss ${diagnostic.contactGap}`);
     assert.ok(diagnostic.pixelContactMiss<=1,`${mode}, ${facing}/${distance}/${diagonal}: misses visible artwork by ${diagnostic.pixelContactMiss}px`);
     assert.ok(diagnostic.footError<.5&&diagnostic.reachError<.5,`${mode}: fixed legs must reach grounded feet`);
     matrix.push({mode,facing,distancePreset:distance,distance:diagnostic.targetDistance,diagonal,contactGap:diagnostic.contactGap,footError:diagnostic.footError});
    }
   }
  }
  for(const [width,height] of [[1920,1080],[2560,1440]]){
   await page.setViewportSize({width,height});await page.getByRole('button',{name:'Атака 3',exact:true}).click();const diagnostic=await seek(600);assert.ok(diagnostic.contactGap<5);
   await page.screenshot({path:fileURLToPath(new URL(`bastion-review-${width}.png`,directory))});
  }
  await page.getByRole('button',{name:'Состояния',exact:true}).click();await seek(900);assert.equal(await canvas.getAttribute('data-statuses'),'shield,haste,poison,weaken');await seek(1500);assert.ok((await canvas.getAttribute('data-statuses')).includes('stun'));await seek(3400);assert.equal(await canvas.getAttribute('data-statuses'),'');
  await page.emulateMedia({reducedMotion:'reduce'});await page.getByRole('button',{name:'Атака 1',exact:true}).click();const reduced=await seek(600);assert.equal(reduced.action,'attack-1');
  await page.screenshot({path:fileURLToPath(new URL('bastion-reduced-motion.png',directory))});
  assert.deepEqual(errors,[]);writeFileSync(new URL('bastion-contact-matrix.json',directory),JSON.stringify({matrix,reduced,errors},null,2));
 }finally{await page.close();}
 if(process.argv.includes('--bastion-matrix')){console.log('Bastion: 90 exact-frame contacts verified');return;}
 }
 const clips=[['Ожидание','idle',36000],['Проверить меч','gesture-sword',2600],['Поправить щит','gesture-shield',3100],['Ходьба','walk',5000],['Разворот','turn',1800],['Разворот','turn-stun',2200,1,'stun'],['Разворот','turn-death',2400,1,'death'],['Переходы','transitions',6500],['Переходы','transitions-slow',6500,.25],['Цепочка атак','attack-chain-fast',7400,2],['Жест мечом → атака','gesture-sword-interrupt',2600],['Жест щитом → атака','gesture-shield-interrupt',2600],['Атака 1','attack-1',1900],['Атака 2','attack-2',1900],['Атака 3','attack-3',1900],['Атака 4','attack-4',1900],['Цепочка атак','attack-chain',7400],['Удар щитом','shield-bash',1900],['Каменный обет','ultimate',1900],['Получение урона','hit',1900],['Блок щитом','block',1900],['Оглушение','stun',1900],['Состояния','statuses',4500],['Смерть','death-right',3200],['Смерть','death-left',3200]];
 const recordings=[];
 const clipFilter=process.argv.find(value=>value.startsWith('--clips='))?.slice(8).split(',');
 for(const [mode,name,duration,rate=1,turnStop='none'] of clips.filter(([,name])=>!clipFilter||clipFilter.includes(name))){
  const clip=await browser.newPage({viewport:{width:1366,height:768}}),clipErrors=[];
  clip.on('pageerror',error=>clipErrors.push(error.message));clip.on('console',message=>{if(message.type()==='error')clipErrors.push(message.text());});
  try{
   await clip.goto(url);await clip.getByRole('button',{name:'Разработчик',exact:true}).click();await clip.getByRole('button',{name:'Бастион',exact:true}).click();await clip.locator('canvas').waitFor();
   if(name==='death-left')await clip.getByRole('button',{name:'Развернуть',exact:true}).click();
   await clip.getByRole('button',{name:'Эффекты включены',exact:true}).click();await clip.getByRole('button',{name:'Подписи включены',exact:true}).click();
   await clip.getByRole('button',{name:mode,exact:true}).click();
   if(mode==='Разворот')await clip.getByRole('combobox',{name:'Прерывание поворота'}).selectOption(turnStop);
   if(rate!==1)await clip.getByRole('button',{name:'Скорость ×1',exact:true}).click();if(rate===2)await clip.getByRole('button',{name:'Скорость ×0.25',exact:true}).click();
   await clip.getByRole('button',{name:'Сначала',exact:true}).click();
   await clip.evaluate(()=>{const canvas=document.querySelector('.ab-bastion-canvas canvas');window.animationParts=[];window.animationRecorder=new MediaRecorder(canvas.captureStream(60),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:8000000});window.animationRecorder.ondataavailable=event=>window.animationParts.push(event.data);window.animationRecorder.start();});
   await clip.waitForTimeout(duration/rate+100);
   const bytes=await clip.evaluate(()=>new Promise(resolve=>{window.animationRecorder.onstop=async()=>resolve(Array.from(new Uint8Array(await new Blob(window.animationParts).arrayBuffer())));window.animationRecorder.stop();}));
   assert.ok(bytes.length>1000);assert.deepEqual(clipErrors,[]);writeFileSync(new URL(`bastion-clip-${name}.webm`,directory),Buffer.from(bytes));recordings.push({name,mode,rate,replayDuration:duration,bytes:bytes.length});
  }finally{await clip.close();}
 }
 const manifest=new URL('bastion-clip-manifest.json',directory),previous=clipFilter&&existsSync(manifest)?JSON.parse(readFileSync(manifest,'utf8')):[];
 writeFileSync(manifest,JSON.stringify([...previous.filter(item=>!recordings.some(recording=>recording.name===item.name)),...recordings],null,2));
 console.log(captureOnly?`Bastion: ${recordings.length} selected canvas-only clips refreshed; existing contact report preserved`:`Bastion: 90 contact combinations, two additional desktop sizes, reduced motion and ${recordings.length} selected canvas-only clips verified`);
}
