import {expect,it} from 'vitest';
import {bastionActionSupport,createBastionActionSupport} from './bastionActionSupport';
import {bastionMotion} from './bastionMotion';

const ground={x:100,y:200,scale:1,facing:1};
const feet=[-14,14].map(x=>({x,y:0,isPlanted:true,world:{x:100+x,y:200}}));
it('keeps one support sole fixed and plants the authored step throughout contact',()=>{
 for(let variant=0;variant<4;variant++){
  const state=createBastionActionSupport(),motion=bastionMotion([],'bastion',0),poses=[];
  for(let age=-400;age<=380;age+=10){
   const pose=bastionActionSupport(state,feet,ground,{...motion,variant,attackAge:age},age+400);
   expect(pose.some(foot=>foot.isPlanted)).toBe(true);
   if(age>=0&&age<=150)poses.push(pose.map(foot=>foot.world));
  }
  for(const pose of poses)expect(pose).toEqual(poses[0]);
  expect(state.last.distance).toBe(0);expect(feet.map(foot=>foot.world.x)).toEqual([86,114]);
 }
});
it('settles an interrupted step from its shown position without snapping a sole',()=>{
 const state=createBastionActionSupport(),motion=bastionMotion([],'bastion',0);
 const before=bastionActionSupport(state,feet,ground,{...motion,variant:0,attackAge:0},400);
 const interrupted=bastionActionSupport(state,feet,ground,{...motion,isStunned:true},400);
 expect(interrupted.map(foot=>foot.world)).toEqual(before.map(foot=>foot.world));
 const after=bastionActionSupport(state,feet,ground,{...motion,isStunned:true},600);
 expect(after.map(foot=>foot.world)).toEqual(feet.map(foot=>foot.world));
});
