import {expect,it} from 'vitest';
import {iskraClip} from './iskraClips';
import type {AuthoredMotion} from './authoredMotion';

it('keeps the closed gripping hand within a natural wrist bend throughout every action',()=>{
 const base:AuthoredMotion={windup:400,recovery:380,variant:0,key:'test',seed:17,isStunned:false};
 for(const kind of ['attack','basic','skill'] as const)for(let variant=0;variant<4;variant++)for(let age=-400;age<=650;age+=10){
  const clip=iskraClip({...base,kind,variant,age,recovery:kind==='attack'?380:650},0,false);
  const wrist=clip.blade-clip.chest-clip.shoulder-clip.elbow;
  expect(Math.abs(wrist)+.4+.07,`${kind}/${variant+1} at ${age}ms: wrist ${wrist}, including contact and hit reserves`).toBeLessThan(1.8);
 }
});
it('holds the heavy blade contact through the impact window before returning the body',()=>{
 const base:AuthoredMotion={kind:'attack',age:0,windup:400,recovery:380,variant:1,key:'test',seed:17,isStunned:false};
 expect(iskraClip({...base,age:49},0,false)).toEqual(iskraClip(base,0,false));
 expect(iskraClip({...base,age:380},0,false).pelvisX).toBe(0);
});
