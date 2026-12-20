import {expect,it} from 'vitest';
import {actorAction,type CombatEvent} from './combatPresentation';

it('chooses four stable projectile gestures at release, without counting their impacts twice',()=>{
 const events:CombatEvent[]=Array.from({length:8},(_,i)=>{const time=1000+i*1500;return [{time:time-200,actor:'ruta',target:'enemy',kind:'prepare',amount:0,duration:400,action:'attack' as const},{time,actor:'ruta',target:'enemy',kind:'release',amount:0,duration:200,action:'attack' as const},{time:time+200,actor:'ruta',target:'enemy',kind:'damage',amount:30,delivery:'attack' as const}];}).flat();
 for(const i of [0,1,2,3,4,5,6,7,3,0])expect(actorAction(events,'ruta',1000+i*1500).variant).toBe(i%4);
});
