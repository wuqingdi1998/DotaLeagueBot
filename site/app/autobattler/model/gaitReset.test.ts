import {expect,it} from 'vitest';
import {createBastionGait,updateBastionGait} from './bastionGait';

it('does not count a replay seek or a mirrored stance as a travelling step',()=>{
 const gait=createBastionGait(),style={stride:54,lift:4,lockLanding:true};
 for(const [x,facing,time] of [[100,1,400],[154,-1,500],[110,-1,100]]){
  const feet=updateBastionGait(gait,{x,y:200,scale:1,facing},time,true,style);
  expect(gait.travel).toBe(0);
  expect(feet.map(f=>f.x)).toEqual([-11,11]);
  updateBastionGait(gait,{x:x+2*facing,y:200,scale:1,facing},time+16,true,style);
  expect(gait.travel).toBe(2);
 }
});
