import type {CombatEvent} from './combatPresentation';

/** A lethal event has one timestamp even if the first rendered dead frame arrives later. */
export function recordedDeathTime(events:CombatEvent[],id:string,time:number){
 return events.findLast(event=>event.target===id&&event.kind==='damage'&&event.amount>0&&event.time<=time)?.time??time;
}
