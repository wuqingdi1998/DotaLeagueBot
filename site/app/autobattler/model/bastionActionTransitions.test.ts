import {expect,it} from 'vitest';
import {bastionMotion} from './bastionMotion';
import type {CombatEvent} from './combatPresentation';

it('transitions into the new recorded preparation while the old attack is recovering',()=>{
 const events:CombatEvent[]=[{time:0,actor:'bastion',target:'enemy',kind:'damage',amount:10,delivery:'attack'},{time:900,actor:'bastion',target:'bastion',kind:'basic',amount:0},{time:900,actor:'bastion',target:'enemy',kind:'damage',amount:20,delivery:'skill'}];
 expect(bastionMotion(events,'bastion',50)).toMatchObject({actionKey:'attack:0',attackAge:50});
 const preparation=bastionMotion(events,'bastion',150);
 expect(preparation).toMatchObject({actionKey:'basic:900',basicAge:-750,basicTarget:'enemy'});expect(preparation.attackAge).toBeUndefined();
 expect(bastionMotion(events,'bastion',900).basicAge).toBe(0);
});
