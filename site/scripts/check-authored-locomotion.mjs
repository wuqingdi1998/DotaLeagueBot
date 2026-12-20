import assert from 'node:assert/strict';

export async function checkAuthoredLocomotion(page){
 const samples=[];
 for(const mode of ['Ходьба','Атака 1','Атака 2','Атака 3','Атака 4']){
  await page.getByRole('button',{name:mode,exact:true}).click();await page.getByRole('button',{name:'Сначала',exact:true}).click();
  const sample=await page.evaluate(mode=>new Promise(resolve=>{
   let previous,drift=0,reach=0,clearance=Infinity,grip=0,frames=0,hasStaff=false;const limit=mode==='Ходьба'?4000:1250;
   function check(){
    const canvas=document.querySelector('.ab-authored-canvas canvas'),state=canvas?.dataset.authored?JSON.parse(canvas.dataset.authored):undefined;
    if(state){frames++;reach=Math.max(reach,state.reachError);grip=Math.max(grip,state.artworkGrip.error);if(state.blade)clearance=Math.min(clearance,...state.blade.path.map(point=>state.floor-point.y));
     if(state.staffButt){hasStaff=true;clearance=Math.min(clearance,state.floor-state.staffButt.y);}
     if(state.shaftButt)clearance=Math.min(clearance,state.floor-state.shaftButt.y,state.floor-state.tip.y);
     if(mode==='Ходьба'&&previous&&state.time>previous.time)state.artworkSoles.forEach((sole,index)=>{if(state.planted[index]&&previous.planted[index])for(const name of ['heel','toe'])drift=Math.max(drift,Math.hypot(sole[name].x-previous.artworkSoles[index][name].x,sole[name].y-previous.artworkSoles[index][name].y));});
     previous=state;if(state.time>=limit){resolve({mode,frames,drift,reach,clearance,grip,hasStaff});return;}
    }
    requestAnimationFrame(check);
   }requestAnimationFrame(check);
  }),mode);
  samples.push(sample);assert.ok(sample.frames>20);assert.ok(sample.reach<.5,`${mode}: leg reach ${sample.reach}`);assert.ok(sample.grip<2);assert.ok(sample.drift<1,`${mode}: painted heel/toe drift ${sample.drift}`);assert.ok(sample.clearance>=(sample.hasStaff?-1:1),`${mode}: ${sample.hasStaff?'staff':'blade'} touched floor, clearance ${sample.clearance}`);
 }
 return samples;
}
