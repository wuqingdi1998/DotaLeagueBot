import {expect,it} from 'vitest';
import {createBastionGait} from './bastionGait';
import {bastionSupport} from './bastionSupport';

it('does not count a lunge and its recovery as walking or move the support soles',()=>{
 const gait=createBastionGait(),route={x:200,y:300,scale:1,facing:1};
 let anchors:unknown;
 for(let time=0;time<=1000;time+=10){
  const lunge=Math.sin(time/1000*Math.PI)*15,ground={...route,x:route.x+lunge};
  const feet=bastionSupport(gait,ground,route,time,false,{stride:52,lift:6,lockLanding:true});
  anchors??=feet.map(foot=>foot.world);
  expect(feet.map(foot=>foot.world)).toEqual(anchors);
  expect(gait.travel).toBe(0);
  expect(feet.every(foot=>foot.isPlanted)).toBe(true);
  for(const foot of feet)expect(ground.x+foot.x).toBeCloseTo(foot.world.x,8);
 }
});
