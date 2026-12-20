import {expect,it} from 'vitest';
import {simulate} from './simulation';

it('uses ordinary combat rules for a real review duel, without weakening enemies or inventing dead teammates',()=>{
 const team=['bastion',...Array<null>(8).fill(null)];
 expect(()=>simulate(team,team,2026)).toThrow('по пять героев');
 const battle=simulate(team,team,2026,1,{},{},undefined,1,{isReview:true});
 expect(battle.units).toHaveLength(2);expect(battle.frames[0].units).toHaveLength(2);
 expect(battle.frames[0].units[0].hp).toBe(battle.frames[0].units[1].hp);
 expect(battle.events.some(event=>event.kind==='damage'&&event.delivery==='attack')).toBe(true);
 expect(battle.duration).toBeGreaterThan(5000);
 expect(battle).toEqual(simulate(team,team,2026,1,{},{},undefined,1,{isReview:true}));
});
