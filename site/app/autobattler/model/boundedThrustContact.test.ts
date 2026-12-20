import {expect,it} from 'vitest';
import {boundedThrustContact} from './boundedThrustContact';

it('brings a thrust closer without turning its shaft or changing bone lengths',()=>{
 const chain={shoulder:{x:13,y:-19},upper:22,lower:18,angles:[-.65,.3,.35],tip:{x:84,y:0}},target={x:135,y:-9};
 const correction=boundedThrustContact(chain,target,1),point=(angles:number[])=>({x:13-Math.sin(angles[0])*22+Math.cos(angles[0]+angles[1])*18+Math.cos(angles.reduce((a,b)=>a+b,0))*84,y:-19+Math.cos(angles[0])*22+Math.sin(angles[0]+angles[1])*18+Math.sin(angles.reduce((a,b)=>a+b,0))*84});
 const before=point(chain.angles),after=point(chain.angles.map((value,i)=>value+correction[i]));
 expect(Math.hypot(after.x-target.x,after.y-target.y)).toBeLessThan(Math.hypot(before.x-target.x,before.y-target.y));
 expect(correction.reduce((a,b)=>a+b,0)).toBeCloseTo(0,12);correction.forEach((v,i)=>expect(Math.abs(v)).toBeLessThanOrEqual([.35,.45,.4][i]));
});
it('keeps the same physical elbow branch when a close target cannot be reached by extra folding',()=>{
 const chain={shoulder:{x:13,y:-19},upper:22,lower:18,angles:[.5,-1.2,.9],tip:{x:84,y:0}},correction=boundedThrustContact(chain,{x:70,y:10},1);
 expect(chain.angles[1]+correction[1]).toBeGreaterThan(-Math.PI/2+.05);expect(chain.angles[1]+correction[1]).toBeLessThan(Math.PI/2-.05);
 expect(correction.reduce((a,b)=>a+b,0)).toBeCloseTo(0,12);
});
