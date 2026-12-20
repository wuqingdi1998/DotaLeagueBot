import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFileSync} from 'node:fs';
import {seekReviewFrame} from './review-controls.mjs';

export async function checkHeroArtAudio(browser,url,directory,{hero='bastion',title='Бастион',canvasSelector='.ab-bastion-canvas canvas',sliderName='Кадр Бастиона',dataset='bastion',modes=[['Цепочка атак',7400],['Удар щитом',1800],['Каменный обет',1800],['Ходьба',4500],['Блок щитом',1800]]}={}){
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 await page.addInitScript(()=>{
  const Native=window.AudioContext;
  window.AudioContext=class extends Native{
   constructor(...args){super(...args);this.capture=this.createMediaStreamDestination();this.analyser=this.createAnalyser();this.analyser.fftSize=512;this.analyser.connect(this.capture);window.bastionSoundCapture=this;}
   createDynamicsCompressor(){const node=super.createDynamicsCompressor(),connect=node.connect.bind(node);node.connect=(destination,...args)=>{if(destination===this.destination)connect(this.analyser);return connect(destination,...args);};return node;}
  };
 });
 try{
  await page.goto(url);await page.getByRole('button',{name:'Герои',exact:true}).click();
  const card=page.getByRole('button',{name:new RegExp(`^${title}, уровень`)});await card.waitFor();
  const cardHtml=await card.evaluate(node=>node.outerHTML);
  await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:title,exact:true}).click();const battleCanvas=page.locator(canvasSelector);await battleCanvas.waitFor();await seekReviewFrame(page,600,sliderName,canvasSelector);
  const rigImage=await battleCanvas.evaluate((canvas,dataset)=>{const pose=JSON.parse(canvas.dataset[dataset]),image=document.createElement('canvas'),size=pose.size;image.width=Math.ceil(size*1.3);image.height=Math.ceil(size*1.15);image.getContext('2d').drawImage(canvas,pose.root.x-size*.55,pose.root.y-size*1.1,image.width,image.height,0,0,image.width,image.height);return image.toDataURL('image/png');},dataset);
  await page.getByRole('button',{name:'Образы',exact:true}).click();
  await page.evaluate(({cardHtml,rigImage,hero})=>{
   const root=document.querySelector('.ab-admin-page');root.replaceChildren();const comparison=document.createElement('div');comparison.style.cssText='display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:30px;height:650px;text-align:center;align-items:center';
   const views=[['Большой образ',hero==='selena'?'/autobattler/heroes/selena.webp':`/autobattler/selena-style/heroes/${hero}.webp`],['Портрет',`/autobattler/selena-style/portraits/${hero}.webp`],['Карточка',null],['Боевая фигура',rigImage]];
   for(const [title,url] of views){const column=document.createElement('article'),heading=document.createElement('h3');heading.textContent=title;column.append(heading);if(url){const image=document.createElement('img');image.src=url;image.style.cssText='width:100%;height:570px;object-fit:contain';column.append(image);}else{column.insertAdjacentHTML('beforeend',cardHtml);column.querySelector('button').style.cssText='width:240px;height:390px;margin:auto';}comparison.append(column);}root.append(comparison);
  },{cardHtml,rigImage,hero});
  await page.waitForFunction(()=>[...document.querySelectorAll('.ab-admin-page img')].every(image=>image.complete&&image.naturalWidth>0));
  await page.waitForTimeout(450);await page.screenshot({path:fileURLToPath(new URL(`${hero}-art-comparison.png`,directory))});
  await page.reload();await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:title,exact:true}).click();await page.locator(canvasSelector).waitFor();
  if(await page.getByRole('button',{name:'Эффекты выключены',exact:true}).count())await page.getByRole('button',{name:'Эффекты выключены',exact:true}).click();
  await page.getByRole('button',{name:'Звук выключен',exact:true}).click();
  await page.evaluate(canvasSelector=>{
   const audio=window.bastionSoundCapture,canvas=document.querySelector(canvasSelector),stream=new MediaStream([...canvas.captureStream(30).getVideoTracks(),...audio.capture.stream.getAudioTracks()]);
   window.bastionCaptureChunks=[];const recorder=window.bastionRecorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:8000000});
   recorder.ondataavailable=event=>window.bastionCaptureChunks.push(event.data);recorder.start();window.bastionAudioPeak=0;const samples=new Float32Array(512);function meter(){audio.analyser.getFloatTimeDomainData(samples);for(const sample of samples)window.bastionAudioPeak=Math.max(window.bastionAudioPeak,Math.abs(sample));if(recorder.state==='recording')requestAnimationFrame(meter);}requestAnimationFrame(meter);
  },canvasSelector);
  for(const [mode,duration] of modes){
   await page.getByRole('button',{name:mode,exact:true}).click();await page.waitForTimeout(duration);
  }
  const result=await page.evaluate(()=>new Promise(resolve=>{window.bastionRecorder.onstop=async()=>{const blob=new Blob(window.bastionCaptureChunks,{type:'video/webm'}),buffer=await blob.arrayBuffer();resolve({bytes:Array.from(new Uint8Array(buffer)),audioState:window.bastionSoundCapture.state,peak:window.bastionAudioPeak});};window.bastionRecorder.stop();}));
  assert.equal(result.audioState,'running');assert.ok(result.peak>.001,'captured audio must contain audible samples, not only a silent stream');assert.ok(result.bytes.length>10000);writeFileSync(new URL(`${hero}-with-sound.webm`,directory),Buffer.from(result.bytes));
  writeFileSync(new URL(`${hero}-audio-check.json`,directory),JSON.stringify({peak:result.peak,state:result.audioState,bytes:result.bytes.length},null,2));
  console.log(`${title}: current art comparison and actual canvas playback with captured Web Audio saved`);
 }finally{await page.close();}
}
export const checkBastionArtAudio=(browser,url,directory)=>checkHeroArtAudio(browser,url,directory);
