import {expect,it} from 'vitest';
import {deathJoints} from './deathJoints';
it('starts from the original stance and settles into four distinct articulated silhouettes',()=>{
 const heroes=['bastion','iskra','ruta','selena'] as const;
 const finished=heroes.map(hero=>deathJoints(hero,1));
 for(const hero of heroes){expect(Object.values(deathJoints(hero,0)).every(value=>value===0)).toBe(true);expect(deathJoints(hero,10)).toEqual(deathJoints(hero,1));}
 expect(new Set(finished.map(pose=>JSON.stringify(pose))).size).toBe(4);
 expect(finished[2].frontKnee).toBeGreaterThan(1.3);expect(finished[3].frontHip).toBeLessThan(0);expect(finished[0].guard).toBeLessThan(0);
});
