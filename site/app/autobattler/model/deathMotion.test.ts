import {it,expect} from 'vitest';
import {deathMotion} from './deathMotion';
it('buckles first, falls next and keeps the corpse visible after landing',()=>{
 expect(deathMotion(250).collapse).toBeGreaterThan(deathMotion(250).fall);
 expect(deathMotion(1050).fall).toBe(1);
 expect(deathMotion(1300).alpha).toBe(1);
 expect(deathMotion(2200).alpha).toBe(0);
 expect(deathMotion(1050).vertical).toBeCloseTo(-9);
});

it('gives all five heroes distinct settled deaths without subsequent pose movement',()=>{
 const heroes=['bastion','iskra','ruta','orion','selena'];
 const poses=heroes.map(hero=>deathMotion(5000,hero));
 expect(new Set(poses.map(pose=>pose.poseAge)).size).toBe(5);
 for(const [index,hero] of heroes.entries()){
  expect(deathMotion(6000,hero).poseAge).toBe(poses[index].poseAge);
  expect(poses[index].alpha).toBe(0);
  expect(Number.isFinite(poses[index].vertical)).toBe(true);
 }
});
