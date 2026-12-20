import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {seekReviewFrame} from './review-controls.mjs';

export async function captureAuthoredMaterials(browser,url,directory,hero='iskra',title='Искра'){
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[],recordings=[];
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 const legacy=process.argv.includes(`--legacy-${hero}`),destination=legacy?new URL('rework-before/',directory):directory;mkdirSync(destination,{recursive:true});
 const clips=[['Ожидание','idle',33000],['Жест','gesture',2900],['Ходьба','walk',5000],['Разворот','turn',1800],['Разворот','turn-stun',2200,1,'stun'],['Разворот','turn-death',2800,1,'death'],...Array.from({length:4},(_,index)=>[`Атака ${index+1}`,`attack-${index+1}`,1800]),['Навык','basic',2000],['Ультимейт','ultimate',2000],['Попадание','hit',2000],['Оглушение','stun',2000],['Смерть','death-right',3300],['Смерть','death-left',3300],['Цепочка','attack-chain',6500],['Цепочка','attack-chain-fast',6500,2],['Переходы','transitions',6000],['Переходы','transitions-slow',6000,.25],['Жест → атака','gesture-interrupt',2600]];
 const filter=process.argv.find(value=>value.startsWith('--clips='))?.slice(8).split(',');
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:title,exact:true}).click();await page.locator('.ab-authored-canvas canvas').waitFor();
  let facing=1,rate=1;
  for(const [mode,name,duration,speed=1,turnStop='none'] of clips.filter(([,name])=>!filter||filter.includes(name))){
   const nextFacing=name==='death-left'?-1:1;if(nextFacing!==facing){await page.getByRole('button',{name:'Развернуть',exact:true}).click();facing=nextFacing;}
   while(rate!==speed){await page.getByRole('button',{name:`Скорость ×${rate}`,exact:true}).click();rate=rate===1?.25:rate===.25?2:1;}
   await page.getByRole('button',{name:mode,exact:true}).click();if(mode==='Разворот')await page.getByRole('combobox',{name:'Прерывание поворота героя',exact:true}).selectOption(turnStop);
   await seekReviewFrame(page,0,'Кадр героя','.ab-authored-canvas canvas');
   await page.evaluate(()=>{window.authoredChunks=[];const canvas=document.querySelector('.ab-authored-canvas canvas');window.authoredRecorder=new MediaRecorder(canvas.captureStream(60),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:8000000});window.authoredRecorder.ondataavailable=event=>window.authoredChunks.push(event.data);window.authoredRecorder.start();});
   await page.getByRole('button',{name:'Продолжить',exact:true}).click();await page.waitForTimeout(duration/speed);await page.getByRole('button',{name:'Пауза',exact:true}).click();
   const bytes=await page.evaluate(()=>new Promise(resolve=>{window.authoredRecorder.onstop=async()=>resolve(Array.from(new Uint8Array(await new Blob(window.authoredChunks).arrayBuffer())));window.authoredRecorder.stop();}));
   assert.ok(bytes.length>1000);writeFileSync(new URL(`${hero}-clip-${name}.webm`,destination),Buffer.from(bytes));recordings.push({name,mode,rate:speed,duration,bytes:bytes.length,renderer:legacy?'legacy figure on current fixture events':'authored figure'});
  }
  assert.deepEqual(errors,[]);const manifest=new URL(`${hero}-clip-manifest.json`,destination),previous=filter&&existsSync(manifest)?JSON.parse(readFileSync(manifest,'utf8')):[];writeFileSync(manifest,JSON.stringify([...previous.filter(item=>!recordings.some(recording=>recording.name===item.name)),...recordings],null,2));console.log(`${title}: ${recordings.length} canvas-only ${legacy?'legacy':'current'} materials captured`);
 }catch(error){await page.screenshot({path:fileURLToPath(new URL(`${hero}-capture-failure.png`,directory))});throw error;}finally{await page.close();}
}
