import {expect,it} from 'vitest';
import {createBastionGait,updateBastionGait} from './bastionGait';

it('keeps the legs under the body during accelerated arena entry in either direction',()=>{
 for(const facing of [-1,1]){
  const gait=createBastionGait(),style={stride:54,lift:4,halfStance:14,lockLanding:true};
  let worst=0,at='';
  for(let time=0;time<=850;time+=1000/60){
   const t=time/850,x=facing*266*t*t*(3-2*t);
   const feet=updateBastionGait(gait,{x,y:0,scale:1,facing},time,true,style);
   for(const [i,foot] of feet.entries())if(Math.abs(foot.x-(i===0?-11:11))>worst){worst=Math.abs(foot.x-(i===0?-11:11));at=JSON.stringify({time,x,i,foot,state:gait});}
  }
  expect(worst,at).toBeLessThan(42);
 }
});

it('starts a complete swing from the shown stance instead of jumping into its middle',()=>{
 const gait=createBastionGait(),style={stride:52,lift:6,lockLanding:true};
 const stance=updateBastionGait(gait,{x:0,y:200,scale:1,facing:1},0,false,style);
 let previous=updateBastionGait(gait,{x:0,y:200,scale:1,facing:1},0,true,style),landings=0;
 expect(previous.map(foot=>foot.world)).toEqual(stance.map(foot=>foot.world));
 for(let time=8;time<1000;time+=8){
  const next=updateBastionGait(gait,{x:time*.08,y:200,scale:1,facing:1},time,true,style);
  next.forEach((foot,i)=>{expect(Math.hypot(foot.world.x-previous[i].world.x,foot.world.y-previous[i].world.y)).toBeLessThan(4);if(foot.isPlanted&&!previous[i].isPlanted)landings++;});previous=next;
 }
 expect(landings).toBeGreaterThan(1);
});

it('keeps the supporting sole fixed while the closing foot settles at a stop',()=>{
 const gait=createBastionGait(),style={stride:52,lift:6,lockLanding:true};
 for(let time=0;time<=64;time+=16)updateBastionGait(gait,{x:time*.08,y:200,scale:1,facing:1},time,true,style);
 const support=gait.feet.findIndex(foot=>foot.isPlanted),anchor={...gait.feet[support].point};
 expect(support).toBeGreaterThanOrEqual(0);
 let hasTransferredWeight=false;
 for(let time=80;time<600;time+=16){
  updateBastionGait(gait,{x:64*.08,y:200,scale:1,facing:1},time,false,style);
  if(!gait.feet[support].isPlanted)hasTransferredWeight=true;
  if(!hasTransferredWeight)expect(gait.feet[support].point).toEqual(anchor);
  expect(gait.feet.some(foot=>foot.isPlanted)).toBe(true);
 }
 expect(gait.feet.every(foot=>foot.isPlanted)).toBe(true);
 expect(gait.feet.map(foot=>foot.point.x-64*.08)).toEqual([expect.closeTo(-11,5),expect.closeTo(11,5)]);
});



it('keeps the chosen landing through a route change and plants at that same point',()=>{
 for(const facing of [-1,1]){
  const gait=createBastionGait(),style={stride:52,lift:6,lockLanding:true};
  let landing:{x:number;y:number}|undefined,landed=false;
  for(let time=0;time<500;time+=8){
   const x=time*.08*facing,y=time<160?200:200+(time-160)*.02;
   updateBastionGait(gait,{x,y,scale:1,facing},time,true,style);
   const foot=gait.feet[1];
   if(!landing&&foot.landing)landing={...foot.landing};
   if(landing&&foot.landing)expect(foot.landing).toEqual(landing);
   if(landing&&foot.isPlanted){expect(foot.anchor).toEqual(landing);landed=true;break;}
  }
  expect(landed).toBe(true);
 }
});

it('restores a pending landing from a replay checkpoint without sharing mutable points',()=>{
 const gait=createBastionGait(),style={stride:52,lift:6,lockLanding:true};
 for(let time=0;time<=64;time+=16)updateBastionGait(gait,{x:time*.08,y:200,scale:1,facing:1},time,true,style);
 expect(gait.feet.some(foot=>foot.landing)).toBe(true);
 const restored=structuredClone(gait);
 for(let time=80;time<800;time+=16){
  const ground={x:time*.08,y:200,scale:1,facing:1};
  expect(updateBastionGait(restored,ground,time,true,style)).toEqual(updateBastionGait(gait,ground,time,true,style));
 }
 expect(restored.feet[0].anchor).not.toBe(gait.feet[0].anchor);
});
