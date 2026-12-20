import {heroAction} from '@/lib/autobattler/weaponProfiles';
import type {ActionKind} from '@/lib/autobattler/actionTiming';
import {presentationActions} from './presentationActions';
import {recordedActionIndex} from './recordedActionIndex';
import {combatTiming,type CombatEvent} from './combatPresentation';

export interface AuthoredMotion{kind?:ActionKind;age?:number;target?:string;windup:number;recovery:number;variant:number;key:string;seed:number;isStunned:boolean}
export const actorMotionSeed=(id:string)=>[...id].reduce((value,char)=>value*31+char.charCodeAt(0),17)>>>0;
/** Resolve one authoritative action, with a new preparation taking over an old recovery. */
export function authoredMotion(events:CombatEvent[],hero:string,id:string,time:number,isStunned=false,version=16):AuthoredMotion{
 const index=recordedActionIndex(presentationActions(events,time),id),seed=actorMotionSeed(id);
 const candidates=[...(index?.attacks??[]),...(index?.casts??[])].map(event=>{
  const kind:ActionKind=event.kind==='basic'?'basic':event.kind==='skill'?'skill':'attack',profile=heroAction(hero,kind);
  const pendingFlight=version>=15&&event.kind==='damage'&&event.action==='attack'&&profile?.delivery==='projectile'?profile.flight:0;
  const flight=event.kind==='release'?(event.duration??0):pendingFlight,actionTime=event.time-pendingFlight,impact=event.kind==='release'?event.time+flight:event.time;
  const legacyWindup=kind==='attack'?combatTiming.windup:combatTiming.castWindup,legacyRecovery=kind==='attack'?combatTiming.recovery:combatTiming.castRecovery;
  const windup=(index?.preparation.get(impact)?.duration??(version>=15?profile?.windup??400:legacyWindup))-flight,recovery=version>=15?profile?.recovery??380:legacyRecovery;
  return {event,kind,windup,recovery,actionTime,start:actionTime-windup};
 }).filter(action=>time>=action.start&&time<=action.actionTime+action.recovery).sort((a,b)=>b.start-a.start)[0];
 if(!candidates||isStunned)return {windup:400,recovery:380,variant:0,key:'',seed,isStunned};
 const {event,kind,windup,recovery,actionTime}=candidates,ordinal=kind==='attack'?(event.kind==='release'?index?.releases:index?.damageAttacks)?.indexOf(event)??0:0;
 return {kind,age:time-actionTime,target:kind==='attack'?event.target:index?.damageTarget.get(event.time)??event.target,windup,recovery,variant:Math.max(0,ordinal)%4,key:`${kind}:${actionTime}`,seed,isStunned};
}
