import {expect,it} from 'vitest';
import {assignPosition} from './formation';
it('moves across all nine cells, swaps occupants and preserves vacancies',()=>{
 const team=['bastion',null,'iskra',null,'ruta',null,'orion',null,'selena'];
 expect(assignPosition(team,8,'bastion')).toEqual(['selena',null,'iskra',null,'ruta',null,'orion',null,'bastion']);
 expect(assignPosition(team,3,'bastion')).toEqual([null,null,'iskra','bastion','ruta',null,'orion',null,'selena']);
 expect(team[0]).toBe('bastion');
 for(const invalid of [-1,9,1.5,NaN])expect(()=>assignPosition(team,invalid,'bastion')).toThrow();
});
