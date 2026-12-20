import {expect,it} from 'vitest';
import {bastionClip,bastionStrikePose} from './bastionClips';
import {bastionMotion,bastionTiming} from './bastionMotion';
import {combatTiming} from './combatPresentation';

const base=bastionMotion([],'bastion',0);
const cut=(variant:number,attackAge:number)=>bastionClip({...base,variant,attackAge},0,false);
const bash=(basicAge:number)=>bastionClip({...base,basicAge},0,false);

it('crosses the recorded contact without stopping or reversing the blade',()=>{
 for(const [variant,direction] of [1,-1,-1,1].entries()){
  const hit=cut(variant,0);
  expect(hit.blade).toBeCloseTo(bastionStrikePose(variant).blade,8);
  const incoming=direction*(hit.blade-cut(variant,-1).blade);
  const outgoing=direction*(cut(variant,1).blade-hit.blade);
  expect(Math.min(incoming,outgoing)).toBeGreaterThan(.002);
  expect(incoming).toBeCloseTo(outgoing,3);
  const finish=cut(variant,bastionTiming.recovery);
  const ready=cut(variant,-bastionTiming.windup);
  expect(finish.blade).toBeCloseTo(ready.blade,8);
  expect(finish.shoulder).toBeCloseTo(ready.shoulder,8);
 }
});

it('braces before the bash, holds contact and returns to guard with the sword up',()=>{
 const ready=bash(-bastionTiming.basicWindup),brace=bash(-235),hit=bash(0);
 expect(brace.pelvisX).toBeLessThan(ready.pelvisX);
 expect(brace.basic).toBeLessThan(.15);
 expect(hit.basic).toBe(1);
 expect(bash(50).basic).toBe(1);
 expect(bash(150).pelvisX).toBeLessThan(hit.pelvisX);
 for(let age=-800;age<=650;age+=10)expect(Math.cos(bash(age).blade)).toBeGreaterThan(.7);
 const end=bash(combatTiming.castRecovery);
 expect(end.guard).toBeCloseTo(ready.guard);
 expect(end.pelvisX).toBeCloseTo(ready.pelvisX);
});
