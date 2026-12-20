import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFileSync} from 'node:fs';
import {seekBastionFrame} from './review-controls.mjs';

export async function checkBastionAuthoring(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[],timings=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 try{
  await page.goto(url);
  await page.getByRole('button',{name:'Разработчик',exact:true}).click();
  await page.getByRole('button',{name:'Бастион',exact:true}).click();
  const canvas=page.locator('.ab-bastion-canvas canvas');await canvas.waitFor();
  await page.getByRole('button',{name:'Эффекты включены',exact:true}).click();
  await page.getByRole('button',{name:'Подписи включены',exact:true}).click();
  for(const [width,height] of [[1366,768],[1920,1080],[2560,1440]]){
   await page.setViewportSize({width,height});
   for(const appearance of ['color','gray','silhouette']){
    await page.getByRole('combobox',{name:'Вид фигуры'}).selectOption(appearance);
    await page.getByRole('button',{name:'Ожидание',exact:true}).click();
    await page.waitForTimeout(200);
    await page.getByRole('button',{name:'Пауза',exact:true}).click();
    const color=await canvas.evaluate(canvas=>{const state=JSON.parse(canvas.dataset.bastion);return Array.from(canvas.getContext('2d').getImageData(Math.round(state.root.x),Math.round(state.root.y-state.size*.55),1,1).data);});
    if(appearance==='silhouette')assert.ok([8,11,16].every((value,i)=>Math.abs(color[i]-value)<=3),`silhouette must replace actual rendered colors: ${color}`);
    if(appearance==='gray')assert.ok(Math.max(...color.slice(0,3))-Math.min(...color.slice(0,3))<=2,`grayscale must preserve neutral rendered shading: ${color}`);
    const controls=await page.locator('.ab-bastion-review button,.ab-bastion-review select,.ab-bastion-review input').evaluateAll(nodes=>nodes.map(node=>{const b=node.getBoundingClientRect();return {text:node.textContent,bottom:b.bottom,right:b.right,left:b.left};}));
    assert.ok(controls.every(b=>b.bottom<=height&&b.right<=width&&b.left>=0),'review controls must remain inside desktop viewport');
    await canvas.screenshot({path:fileURLToPath(new URL(`bastion-body-${appearance}-${width}.png`,directory))});
   }
  }
  await page.getByRole('combobox',{name:'Вид фигуры'}).selectOption('color');
  await page.setViewportSize({width:1366,height:768});
  await page.getByRole('button',{name:'Разворот',exact:true}).click();
  await page.evaluate(()=>{
   const canvas=document.querySelector('.ab-bastion-canvas canvas');
   window.bastionFrames=[];window.bastionVideo=new MediaRecorder(canvas.captureStream(60),{mimeType:'video/webm;codecs=vp8'});
   window.bastionVideo.ondataavailable=event=>window.bastionFrames.push(event.data);window.bastionVideo.start();
  });
  await page.waitForTimeout(1500);
  const bytes=await page.evaluate(()=>new Promise(resolve=>{window.bastionVideo.onstop=async()=>resolve(Array.from(new Uint8Array(await new Blob(window.bastionFrames).arrayBuffer())));window.bastionVideo.stop();}));
  writeFileSync(new URL('bastion-turn-continuous.webm',directory),Buffer.from(bytes));
  const actionFrames=[],bladeClearances=[];
  for(const facing of [1,-1]){
   if(facing<0)await page.getByRole('button',{name:'Развернуть',exact:true}).click();
   await page.getByRole('button',{name:'Ожидание',exact:true}).click();await page.waitForTimeout(200);await page.getByRole('button',{name:'Пауза',exact:true}).click();
   await canvas.screenshot({path:fileURLToPath(new URL(`bastion-body-ready-${facing}.png`,directory))});
   await page.getByRole('combobox',{name:'Размер фигуры'}).selectOption('battle');await page.waitForTimeout(200);
   await canvas.screenshot({path:fileURLToPath(new URL(`bastion-body-native-${facing}.png`,directory))});
   await page.getByRole('combobox',{name:'Размер фигуры'}).selectOption('detail');
   await page.getByRole('button',{name:'Разворот',exact:true}).click();
   await page.getByRole('button',{name:'Пауза',exact:true}).click();
   for(const time of [280,340,400,450,500,560,640]){
    await seekBastionFrame(page,time);
    if(time===640){const pose=JSON.parse(await canvas.getAttribute('data-bastion'));assert.ok(pose.kneeAngles.every(angle=>Math.abs(angle)<.5),'turn must return to a balanced exit stance, without crossed legs');}
    await canvas.screenshot({path:fileURLToPath(new URL(`bastion-body-turn-${facing}-${time}.png`,directory))});
   }
   for(let variant=1;variant<=4;variant++){
    await page.getByRole('button',{name:`Атака ${variant}`,exact:true}).click();
    await page.getByRole('button',{name:'Пауза',exact:true}).click();
    for(const [time,phase] of [[100,'ready'],[420,'prepare'],[560,'accelerate'],[600,'contact'],[700,'brake'],[1100,'return']]){
    await seekBastionFrame(page,time);
     const diagnostic=JSON.parse(await canvas.getAttribute('data-bastion'));
     assert.ok(diagnostic.artworkGrip.error<2,'independently marked palm must meet the handle within 2 screen pixels');
     actionFrames.push({variant,facing,time,phase,gripError:diagnostic.artworkGrip.error,feet:diagnostic.artworkSoles});
     await canvas.screenshot({path:fileURLToPath(new URL(`bastion-body-attack-${variant}-${facing}-${phase}.png`,directory))});
    }
    await page.getByRole('button',{name:'Сначала',exact:true}).click();await page.getByRole('button',{name:'Продолжить',exact:true}).click();
    const frames=await page.evaluate(()=>new Promise(resolve=>{const result=[];function read(){const canvas=document.querySelector('.ab-bastion-canvas canvas'),pose=JSON.parse(canvas.dataset.bastion),time=Number(canvas.dataset.reviewTime);result.push({time,clearance:Math.max(...pose.routeAnchors.map(point=>point.y))-pose.weaponTip.y});if(time>=1200)resolve(result);else requestAnimationFrame(read);}requestAnimationFrame(read);}));
    const worst=frames.reduce((a,b)=>a.clearance<b.clearance?a:b);bladeClearances.push({variant,facing,...worst});
    assert.ok(worst.clearance>=1,`Attack ${variant}/${facing}: blade crosses ground at ${worst.time}ms (${worst.clearance}px)`);
   }
  }
  await page.setViewportSize({width:2560,height:1440});
  for(const mode of ['Ожидание','Ходьба','Цепочка атак']){
   await page.getByRole('button',{name:mode,exact:true}).click();await page.waitForTimeout(500);
   const frames=await page.evaluate(()=>new Promise(resolve=>{
    const frames=[];let previous=performance.now(),start=previous;
    const collect=now=>{frames.push(now-previous);previous=now;if(now-start>=4000)resolve(frames);else requestAnimationFrame(collect);};
    requestAnimationFrame(collect);
   }));
   const sorted=frames.slice().sort((a,b)=>a-b),percentile=p=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))];
   timings.push({mode,viewport:'2560x1440',targetHz:60,frames:frames.length,median:percentile(.5),p95:percentile(.95),p99:percentile(.99),over50:frames.filter(x=>x>50).length,over100:frames.filter(x=>x>100).length});
  }
  assert.deepEqual(errors,[]);
  writeFileSync(new URL('bastion-authoring.json',directory),JSON.stringify({errors,timings,actionFrames,bladeClearances},null,2));
  console.log('Bastion authoring: effect-free color, gray and silhouette at three desktop sizes; frame timings recorded',JSON.stringify(timings));
 }finally{await page.close();}
}
