import {expect,it} from 'vitest';
import {createBastionGait,updateBastionGait} from './bastionGait';
import {remapGait} from './remapGait';

it('preserves the phase and pending stop target when the camera changes size',()=>{
 const gait=createBastionGait(),style={stride:52,lift:6,lockLanding:true};
 for(let time=0;time<=64;time+=16)updateBastionGait(gait,{x:time*.08,y:200,scale:1,facing:1},time,true,style);
 updateBastionGait(gait,{x:5.12,y:200,scale:1,facing:1},80,false,style);
 const before=structuredClone(gait),newGround={x:400,y:600,scale:2,facing:1};
 expect(gait.stop).toBeDefined();remapGait(gait,newGround);
 expect(gait.lastTime).toBe(before.lastTime);expect(gait.travel).toBe(before.travel);expect(gait.phaseOffset).toBe(before.phaseOffset);
 for(const key of ['from','target'] as const){expect((gait.stop![key].x-400)/2).toBeCloseTo(before.stop![key].x-5.12,8);expect((gait.stop![key].y-600)/2).toBeCloseTo(before.stop![key].y-200,8);}
});
