import {expect,it} from 'vitest';
import {applyReplayEvent} from './replayEvents';
import {simulate} from '@/lib/autobattler/simulation';
import {starter} from '@/lib/autobattler/catalog';
it('restores timed statuses and absorbs shields without applying health damage twice',()=>{
 const unit=structuredClone(simulate(starter,starter,42).frames[0].units[0]);
 for(const kind of ['shield','haste','poison','weaken','stun'])applyReplayEvent(unit,{time:1300,actor:'source',target:unit.id,kind,amount:100,duration:3000,power:1.5});
 expect([unit.shieldUntil,unit.hasteUntil,unit.poisonUntil,unit.weakUntil,unit.stunnedUntil]).toEqual(Array(5).fill(4300));
 expect(unit.immuneUntil).toBe(6800);expect(unit.poisonSource).toBe('source');expect(unit.hasteFactor).toBe(1.5);
 const hit={time:1500,actor:'source',target:unit.id,kind:'damage',amount:20,health:500,shield:80};
 applyReplayEvent(unit,hit);applyReplayEvent(unit,hit);expect(unit.hp).toBe(500);expect(unit.shield).toBe(80);
});
