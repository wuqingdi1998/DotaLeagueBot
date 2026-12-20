import {expect,it} from 'vitest';
import {selenaClip} from './selenaClips';
import type {AuthoredMotion} from './authoredMotion';

const base:AuthoredMotion={windup:400,recovery:380,variant:0,key:'test',seed:17,isStunned:false};
it('keeps two independent closed grips inside natural wrist and elbow limits',()=>{
 for(const kind of ['attack','basic','skill'] as const)for(let variant=0;variant<4;variant++)for(let age=-400;age<=650;age+=10){
  const clip=selenaClip({...base,kind,variant,age,recovery:kind==='attack'?380:650},0,false);
  for(const hand of ['main','off'] as const){
   expect(Math.abs(clip[`${hand}Wrist`])+.4+.05,`${kind}/${variant}/${age}/${hand}`).toBeLessThan(1.8);
   expect(Math.abs(clip[`${hand}Elbow`])).toBeLessThan(Math.PI/2-.05);
  }
  expect(clip.activeHand).toBe(kind==='attack'&&variant%2?'off':'main');
 }
});
it('uses four different cuts and gathers the unused hand behind an off-hand strike',()=>{
 const clips=[0,1,2,3].map(variant=>selenaClip({...base,kind:'attack',variant,age:0},600,false));
 expect(new Set(clips.map(clip=>JSON.stringify(clip))).size).toBe(4);
 for(const variant of [1,3])expect(clips[variant].mainShoulder).toBeGreaterThan(1);
 expect(clips[0].mainShoulder).toBeLessThan(0);
});
it('sweeps each ordinary cutting edge through a full arc rather than moving a level knife forward',()=>{
 for(let variant=0;variant<4;variant++){
  const axes=[-180,0,171].map(age=>{const clip=selenaClip({...base,kind:'attack',variant,age},600+age,false);return clip.chest+(clip.activeHand==='main'?clip.mainShoulder+clip.mainElbow+clip.mainWrist:clip.offShoulder+clip.offElbow+clip.offWrist);});
  expect(Math.max(...axes)-Math.min(...axes),`cut ${variant+1}`).toBeGreaterThan(2);
 }
});
