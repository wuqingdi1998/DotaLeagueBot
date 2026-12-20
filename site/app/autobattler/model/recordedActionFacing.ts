import type {Battle} from '@/lib/autobattler/simulation';
import {battleFrame} from './combatPresentation';

const frames=new WeakMap<Battle,Map<number,ReturnType<typeof battleFrame>['units']>>();
/** Face the recorded contact location before preparing. A target can cross the
 * attacker during its approach; locking its earlier side makes a backward hit. */
export function recordedActionFacing(battle:Battle,id:string,targetId:string,time:number){
 time=Math.round(time*1000)/1000;
 let cache=frames.get(battle);if(!cache){cache=new Map();frames.set(battle,cache);}
 let units=cache.get(time);if(!units){units=battleFrame(battle,time).units;cache.set(time,units);}
 const source=units.find(unit=>unit.id===id),target=units.find(unit=>unit.id===targetId);
 return source&&target?{source:{x:source.x,y:source.y},target:{x:target.x,y:target.y}}:undefined;
}
