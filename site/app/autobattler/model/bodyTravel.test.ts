import {expect,it} from 'vitest';
import {guardFacing,limitStep,lungeWeight} from './bodyTravel';
import {meleeContact} from './weaponContact';
import {createBastionGait,supportedPelvis,updateBastionGait} from './bastionGait';

it('approaches the same hit point without snapping to the reach limit',()=>{
 const source={x:250,y:210},size=150;
 for(const target of [{x:550,y:180},{x:60,y:310},{x:351,y:210}]){
  let previous=source;
  for(let age=-400;age<=380;age+=5){
   const weight=lungeWeight(age,400,380);
   const step=limitStep(source,meleeContact(source,target,size,weight),size*.1*weight);
   expect(Math.hypot(step.x-previous.x,step.y-previous.y)).toBeLessThan(.61);
   if(age>=0&&age<=50)expect(step).toEqual(limitStep(source,meleeContact(source,target,size,1),15));
   previous=step;
  }
  expect(previous).toEqual(source);
 }
});

it('keeps guard only when the planned impact is still in front',()=>{
 const source={x:100,y:20},target={x:10,y:35};
 expect(guardFacing(-1,{source,target})).toBe(true);
 expect(guardFacing(1,{source,target})).toBe(false);
 expect(guardFacing(1,undefined)).toBe(false);
});

it('finishes a fast first step without a jump on landing in either direction',()=>{
 for(const facing of [-1,1]){
  const gait=createBastionGait(),style={stride:52,lift:6,lockLanding:true};
  let last=0,landed=false;
  for(let ms=0;ms<=120;ms+=4){
   const foot=updateBastionGait(gait,{x:facing*ms*.25,y:0,scale:1,facing},ms,true,style)[1];
   expect(foot.world.y).toBeLessThanOrEqual(0);
   if(foot.isPlanted){
    expect(foot.world.y).toBe(0);
    expect(Math.abs(foot.world.x-last)).toBeLessThan(.5);
    landed=true;
    break;
   }
   last=foot.world.x;
  }
  expect(landed).toBe(true);
 }
});

it('releases leg compression once per frame and finishes rising after stopping',()=>{
 const gait=createBastionGait();
 expect(supportedPelvis(gait,100,-55,true)).toBe(-55);
 expect(supportedPelvis(gait,120,-63,false)).toBeCloseTo(-57.2);
 expect(supportedPelvis(gait,120,-63,false)).toBeCloseTo(-57.2);
 expect(supportedPelvis(gait,180,-63,false)).toBe(-63);
 expect(gait.rise).toBeUndefined();
});

it('transfers support before the standing leg overstretches on a diagonal start',()=>{
 const gait=createBastionGait(),style={stride:54,lift:4,halfStance:11,lockLanding:true};
 for(let distance=0;distance<35;distance++){
  const ground={x:.8*distance,y:-.6*distance,scale:1,facing:1};
  const feet=updateBastionGait(gait,ground,distance*10,true,style);
  expect(feet.some(foot=>foot.isPlanted)).toBe(true);
  if(feet[0].isPlanted)expect(Math.hypot(feet[0].x+11,feet[0].y)).toBeLessThan(20);
 }
});
