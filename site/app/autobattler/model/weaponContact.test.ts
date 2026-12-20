import {expect,it} from 'vitest';
import {contactShapeGap,blendAngle,meleeContact,solveWeaponArm,solveWeaponChain,weaponTips} from './weaponContact';
it('aims fixed-length weapon chains at reachable diagonal targets',()=>{
 for(const [hero,tip] of Object.entries(weaponTips))for(const y of [-35,0,35]){
  const shoulder={x:0,y:0},elbow=hero==='orion'?{x:7,y:19}:{x:0,y:20},end={x:22+tip.x,y:tip.y};
  const target={x:60,y},pose=solveWeaponArm(target,shoulder,elbow,end);
  const x=Math.cos(pose.shoulder)*elbow.x-Math.sin(pose.shoulder)*elbow.y+Math.cos(pose.shoulder+pose.elbow)*end.x-Math.sin(pose.shoulder+pose.elbow)*end.y;
  const actualY=Math.sin(pose.shoulder)*elbow.x+Math.cos(pose.shoulder)*elbow.y+Math.sin(pose.shoulder+pose.elbow)*end.x+Math.cos(pose.shoulder+pose.elbow)*end.y;
  expect(Math.hypot(x-target.x,actualY-target.y)).toBeCloseTo(pose.miss,5);
 }
});
it('bounds the step, returns to recorded feet and chooses the shortest joint rotation',()=>{
 expect(meleeContact({x:10,y:20},{x:200,y:100},110,0)).toEqual({x:10,y:20});
 const step=meleeContact({x:0,y:0},{x:500,y:0},110,1);expect(step.x).toBeCloseTo(104.5);expect(step.y).toBe(0);
 expect(blendAngle(3,-3,.5)).toBeCloseTo(Math.PI);
});

it('reaches near and far victims with an articulated wrist',()=>{
 for(const tip of Object.values(weaponTips))for(const x of [35,65,95])for(const y of [-25,0,25]){
  const target={x,y},pose=solveWeaponChain(target,{x:0,y:0},{x:0,y:20},{x:22,y:0},tip),a=pose.shoulder,b=a+pose.elbow,c=b+pose.wrist;
  const actual={x:-Math.sin(a)*20+Math.cos(b)*22+Math.cos(c)*tip.x-Math.sin(c)*tip.y,y:Math.cos(a)*20+Math.sin(b)*22+Math.sin(c)*tip.x+Math.cos(c)*tip.y};
  expect(Math.hypot(actual.x-x,actual.y-y)).toBeCloseTo(pose.miss,5);
 }
});

it('tests a sword edge and shield face rather than requiring their tip inside the body',()=>{const rect={x:10,y:10,width:20,height:30};expect(contactShapeGap({kind:'edge',from:{x:0,y:20},to:{x:50,y:20}},rect)).toBe(0);expect(contactShapeGap({kind:'point',from:{x:0,y:20},to:{x:50,y:20}},rect)).toBe(20);expect(contactShapeGap({kind:'surface',from:{x:0,y:0},to:{x:0,y:50}},rect)).toBe(10);});

it('uses the curved shield rim instead of inventing contact on a chord through its empty interior',()=>{
 const path=[{x:0,y:0},{x:0,y:20},{x:20,y:20}],shape={kind:'surface' as const,from:path[0],to:path[2],path};
 expect(contactShapeGap(shape,{x:8,y:8,width:2,height:2})).toBeGreaterThan(5);
 expect(contactShapeGap(shape,{x:8,y:19,width:2,height:2})).toBe(0);
});
