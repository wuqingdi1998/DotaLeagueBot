import {expect,it} from 'vitest';
import {orionClip} from './orionClips';
import type {AuthoredMotion} from './authoredMotion';

it('keeps the spear axis and independent shield attached to naturally bounded wrists through all action phases',()=>{
 const base:AuthoredMotion={windup:400,recovery:380,variant:0,key:'test',seed:17,isStunned:false},paths=new Set<string>();
 for(const kind of ['attack','basic','skill'] as const)for(let variant=0;variant<4;variant++){
  const path=[];
  for(let age=-400;age<=650;age+=10){
   const pose=orionClip({...base,kind,variant,age,recovery:kind==='attack'?380:650},0,false);
   expect(pose.chest+pose.shoulder+pose.elbow+pose.wrist).toBeCloseTo(pose.axis,10);
   expect(pose.chest+pose.guard+pose.guardElbow+pose.guardWrist).toBeCloseTo(pose.shieldAngle,10);
   for(const angle of [pose.elbow,pose.wrist,pose.guardElbow,pose.guardWrist])expect(Math.abs(angle)).toBeLessThan(1.8);
   if(kind==='attack')path.push([pose.pelvisX,pose.pelvisY,pose.chest,pose.shoulder,pose.elbow,pose.guard]);
  }
  if(kind==='attack')paths.add(JSON.stringify(path));
 }
 expect(paths.size).toBe(4);
});
