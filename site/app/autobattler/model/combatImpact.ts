import type {CombatEvent} from './combatPresentation';
import {recordedActionIndex} from './recordedActionIndex';

const ease=(p:number)=>{const t=Math.max(0,Math.min(1,p));return t*t*(3-2*t);};
export function impactForce(event:CombatEvent,maxHp:number){
 if(event.kind!=='damage'||event.delivery==='dot'||event.amount<=0)return 0;
 const loss=event.amount/Math.max(1,maxHp);
 const fraction=event.amount/(event.amount+(event.absorbed??0));
 return (.65+ease(loss/.16)*.52+(event.delivery==='skill' ? .18 : 0))*(.55+.45*fraction);
}

/** Combine overlapping blows without restarting the previous recoil. Positive means a frontal hit. */
export function recoilAt(events:CombatEvent[],id:string,time:number,maxHp:number,side:(actor:string)=>number){
 const received=recordedActionIndex(events,id)?.received;
 if(!received)return 0;
 let sum=0;
 for(let i=received.length-1;i>=0;i--){
  const event=received[i],age=time-event.time;
  if(age<0||age>=260)continue;
  const force=impactForce(event,maxHp);
  if(!force)continue;
  const weight=ease(age/78)*(1-ease((age-78)/182));
  sum+=side(event.actor)*weight*force;
 }
 return Math.min(1.3,Math.max(-1.3,sum));
}
