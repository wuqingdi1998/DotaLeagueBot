import {expect,it} from 'vitest';
import {rutaClip} from './rutaClips';
import type {AuthoredMotion} from './authoredMotion';

it('casts with a near-upright rigid staff and anatomically bounded hands throughout all spell cycles',()=>{
 const base:AuthoredMotion={windup:200,recovery:380,variant:0,key:'test',seed:17,isStunned:false},paths=new Set<string>();
 for(const kind of ['attack','basic','skill'] as const)for(let variant=0;variant<4;variant++){
  const handPath=[];
  for(let age=-400;age<=650;age+=10){
   const pose=rutaClip({...base,kind,variant,age,windup:kind==='attack'?200:400,recovery:kind==='attack'?380:650},0,false);
   expect(Math.abs(pose.chest+pose.staffShoulder+pose.staffElbow+pose.staffWrist)).toBeLessThan(.35);
   for(const angle of [pose.staffElbow,pose.staffWrist,pose.handElbow,pose.handWrist])expect(Math.abs(angle)).toBeLessThan(Math.PI/2);
   if(kind==='attack')handPath.push([pose.handShoulder,pose.handElbow,pose.handWrist,pose.chest]);
  }
  if(kind==='attack')paths.add(JSON.stringify(handPath));
 }
 expect(paths.size).toBe(4);
});
