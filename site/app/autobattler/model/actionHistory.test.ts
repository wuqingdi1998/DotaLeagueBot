import {expect,it} from 'vitest';
import {actorAction,type CombatEvent} from './combatPresentation';

it('keeps each actors target, impact and attack ordinal through a long replay and backward seeks',()=>{
 const events:CombatEvent[]=[];
 for(let ordinal=0;ordinal<300;ordinal++)for(const actor of ['sword','staff']){
  const time=1000+ordinal*1400,target=`target-${ordinal%5}`;
  events.push({time:time-400,actor,target,kind:'prepare',action:'attack',duration:400,amount:0});
  if(actor==='staff')events.push({time:time-200,actor,target,kind:'release',action:'attack',duration:200,amount:0});
  events.push({time,actor,target,kind:'damage',delivery:'attack',amount:30});
 }
 events.sort((a,b)=>a.time-b.time);
 for(const ordinal of [0,1,111,299,12,0,299])for(const actor of ['sword','staff']){
  const time=1000+ordinal*1400-(actor==='staff'?200:0),result=actorAction(events,actor,time);
  expect(result).toMatchObject({targetId:`target-${ordinal%5}`,variant:ordinal%4,attack:1,actionKind:'attack'});
  expect(actorAction(events,actor,time-1000).attack).toBe(0);
 }
});
