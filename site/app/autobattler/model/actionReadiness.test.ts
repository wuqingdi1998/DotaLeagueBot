import {expect,it} from 'vitest';
import {simulate} from '@/lib/autobattler/simulation';
import {starter} from '@/lib/autobattler/catalog';
import {actionReadiness} from './actionReadiness';
import {battleFrame} from './combatPresentation';

it('shows recorded cooldown, haste, preparation, interruption and disabling states',()=>{
 const unit={...simulate(starter,starter,42).frames[0].units[0],interval:2000,nextAttack:3000};
 expect(actionReadiness(unit,2000,[]).progress).toBe(.5);
 expect(actionReadiness({...unit,hasteUntil:4000,hasteFactor:2},2000,[]).progress).toBe(0);
 const events=[{time:2000,actor:unit.id,target:'enemy',kind:'prepare',amount:0,duration:400}];
 expect(actionReadiness(unit,2200,events)).toEqual({progress:1,label:'Готовит действие'});
 expect(actionReadiness(unit,2200,[...events,{time:2100,actor:unit.id,target:'enemy',kind:'interrupt',amount:0}]).progress).toBe(.6);
 expect(actionReadiness({...unit,stunnedUntil:2300},2200,events).progress).toBe(0);
 expect(actionReadiness({...unit,hp:0},2200,events).progress).toBe(0);
});

it('translates cooldown into the same absolute wave clock as statuses and events',()=>{
 const battle=simulate(starter,starter,42),offset=10000;
 const frame=battle.frames[0];battle.waves=[{start:0,end:5000},{start:offset,end:20000}];
 battle.frames=[frame,{time:offset,units:structuredClone(frame.units)}];
 expect(battleFrame(battle,offset).units[0].nextAttack).toBe(frame.units[0].nextAttack+offset);
});
