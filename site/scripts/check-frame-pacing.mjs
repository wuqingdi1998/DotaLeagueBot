import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {standardDesktopViewports} from './desktop-viewports.mjs';

/** Measure the regular game loop without screenshots, recording or per-actor diagnostics. */
export async function checkFramePacing(browser,url,directory){
 const results=[];
 for(const [width,height] of standardDesktopViewports){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
   await page.goto(url+'/?benchmark');
   for(const name of ['Разработчик','Бои','Равный бой · 3 волны']){
    await page.getByRole('button',{name,exact:true}).click();
   }
   const canvas=page.locator('.ab-arena canvas');
   const result=await canvas.evaluate(async element=>{
    const intervals=[];
    let previous,previousTime;
    const start=performance.now();
    while(performance.now()-start<30000){
     const now=await new Promise(resolve=>requestAnimationFrame(resolve));
     const time=Number(element.dataset.replayTime);
     if(previousTime>0)intervals.push(now-previous);
     previous=now;
     previousTime=time;
     if(time>=12000)break;
    }
    return {time:previousTime,renderer:element.dataset.renderer,intervals,diagnostics:element.hasAttribute('data-walkers')};
   });
   assert.deepEqual(errors,[]);
   assert.equal(result.diagnostics,false);
   assert.ok(result.time>=12000&&result.intervals.length>0,'Playback did not reach 12 seconds');
   const ordered=[...result.intervals].sort((a,b)=>a-b);
   const fps=1000*ordered.length/ordered.reduce((sum,t)=>sum+t,0);
   const slow=ordered.filter(t=>t>25).length;
   const summary={width,height,renderer:result.renderer,fps:+fps.toFixed(1),frames:ordered.length,
    p95:+ordered[Math.ceil(ordered.length*.95)-1].toFixed(1),slow};
   console.log(summary);
   results.push({...summary,intervals:result.intervals});
  }finally{await page.close();}
 }
 writeFileSync(new URL('frame-pacing.json',directory),JSON.stringify(results));
}
