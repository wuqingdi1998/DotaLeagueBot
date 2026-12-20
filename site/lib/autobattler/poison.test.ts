import {expect,it} from 'vitest';
import {leaderAttackBonus} from './leadership';
import {applyPoison,takePoisonTick} from './poison';
import {simulate} from './simulation';
import {starter,heroById} from './catalog';
it('ticks exactly once per second three times with no instant damage',()=>{
 const units=simulate(starter,starter,42).frames[0].units,source=structuredClone(units.find(u=>u.side===0&&u.hero==='selena')!),target=structuredClone(units.find(u=>u.side===1)!);
 const hp=target.hp,event=applyPoison(target,source,1000,heroById.selena.skill.poison!);
 expect(target.hp).toBe(hp);expect(event.power).toBe(source.attack*.1);
 expect(takePoisonTick(target,1000)).toBeUndefined();expect(takePoisonTick(target,1999)).toBeUndefined();
 for(const time of [2000,3000,4000])expect(takePoisonTick(target,time)?.power).toBe(source.attack*.1);
 expect(takePoisonTick(target,4000)).toBeUndefined();expect(takePoisonTick(target,5000)).toBeUndefined();
});
it('refreshes the timer without stacking and stops ticks on a dead target',()=>{
 const units=simulate(starter,starter,42).frames[0].units,source=structuredClone(units[0]),target=structuredClone(units[5]);
 applyPoison(target,source,1000,heroById.selena.skill.poison!);takePoisonTick(target,2000);
 applyPoison(target,source,2500,heroById.selena.skill.poison!);
 expect(target.poisonPower).toBe(source.attack*.1);expect(target.poisonUntil).toBe(5500);
 expect(takePoisonTick(target,3000)).toBeUndefined();expect(takePoisonTick(target,3500)).toBeDefined();
 target.hp=0;expect(takePoisonTick(target,4500)).toBeUndefined();
});
it('applies poison only to surviving ultimate victims and retains drain healing',()=>{
 const battle=simulate(starter,starter,42),selena=battle.units.find(u=>u.side===0&&u.hero==='selena')!;
 const applications=battle.events.filter(e=>e.kind==='poison'&&e.actor===selena.id);
 expect(applications.length).toBeGreaterThan(0);
 for(const event of applications){
  expect(battle.events.some(e=>e.actor===selena.id&&e.target===event.target&&e.time===event.time&&e.kind==='damage'&&e.delivery==='skill'&&e.health!>0)).toBe(true);
  expect(event.power).toBeCloseTo(selena.attack*.1);expect(event.duration).toBe(3000);
 }
 expect(battle.events.some(e=>e.actor===selena.id&&e.kind==='heal')).toBe(true);
 expect(battle.events.some(e=>e.actor===selena.id&&e.delivery==='dot')).toBe(true);
});

it('enables the team bonus only while its own Selena lives and the target is poisoned',()=>{
 const units=structuredClone(simulate(starter,starter,42).frames[0].units);
 const actor=units.find(u=>u.side===0&&u.hero==='iskra')!,leader=units.find(u=>u.side===0&&u.hero==='selena')!,target=units.find(u=>u.side===1&&u.hero==='bastion')!;
 expect(leaderAttackBonus(units,actor,target,1000)).toBe(0);
 applyPoison(target,leader,1000,heroById.selena.skill.poison!);
 expect(leaderAttackBonus(units,actor,target,1000)).toBe(.1);
 actor.shield=100;expect(leaderAttackBonus(units,actor,target,1000)).toBeCloseTo(.22);
 actor.shield=0;leader.hp=0;expect(leaderAttackBonus(units,actor,target,2000)).toBe(0);
 leader.hp=1;expect(leaderAttackBonus(units,actor,target,4000)).toBe(0);
});
