import {recordedActionIndex} from './recordedActionIndex';
import {presentationActions} from './presentationActions';
import type {CombatEvent} from './combatPresentation';
import {combatTiming,clamp,smooth} from './combatPresentation';
import {authoredMotion} from './authoredMotion';

export const bastionTiming={windup:400,recovery:380,basicWindup:800};
export const bastionAttacks=['Диагональный рез','Обратный рез','Восходящий рез','Поперечный рез'] as const;
export interface BastionMotion{
 variant:number;attackAge?:number;basicAge?:number;ultimateAge?:number;
 attackTarget?:string;basicTarget?:string;actionKey:string;block:number;isStunned:boolean;seed:number;
 legacyTiming?:{windup:number;recovery:number};
}
function closest(events:CombatEvent[],time:number,before:number,after:number){return events.filter(event=>event.time>=time-after&&event.time<=time+before).sort((a,b)=>Math.abs(a.time-time)-Math.abs(b.time-time))[0];}
/** Variant selection follows recorded attack order, independent of rendering speed or frame count. */
export function bastionMotion(events:CombatEvent[],id:string,time:number,isStunned=false,version=16):BastionMotion{
 events=presentationActions(events,time);
 const index=recordedActionIndex(events,id),own=index?.own??[],attacks=index?.damageAttacks??[];
 const attack=closest(attacks,time,bastionTiming.windup,bastionTiming.recovery),basic=closest(own.filter(event=>event.kind==='basic'),time,bastionTiming.basicWindup,combatTiming.castRecovery),ultimate=closest(own.filter(event=>event.kind==='skill'),time,combatTiming.castWindup,combatTiming.castRecovery);
 const block=index?.received.findLast(event=>event.kind==='damage'&&(event.amount===0||(event.absorbed??0)>0)&&event.time<=time&&event.time>time-240);
 const ordinal=attack?attacks.findIndex(event=>event.time===attack.time):0;
 const seed=[...id].reduce((value,char)=>value*31+char.charCodeAt(0),17)>>>0;
 if(version<15){
  const action=authoredMotion(events,'bastion',id,time,isStunned,version);
  return {variant:action.variant,attackAge:action.kind==='attack'?action.age:undefined,basicAge:action.kind==='basic'?action.age:undefined,ultimateAge:action.kind==='skill'?action.age:undefined,attackTarget:action.kind==='attack'?action.target:undefined,basicTarget:action.kind==='basic'?action.target:undefined,actionKey:action.key,block:block?Math.sin(clamp((time-block.time)/240)*Math.PI):0,isStunned,seed,legacyTiming:{windup:action.windup,recovery:action.recovery}};
 }
 const selected=[attack?{kind:'attack',event:attack,start:attack.time-bastionTiming.windup}:undefined,basic?{kind:'basic',event:basic,start:basic.time-bastionTiming.basicWindup}:undefined,ultimate?{kind:'ultimate',event:ultimate,start:ultimate.time-combatTiming.castWindup}:undefined].filter(item=>item!==undefined).sort((a,b)=>b.start-a.start)[0];
 const activeAttack=selected?.kind==='attack'?attack:undefined,activeBasic=selected?.kind==='basic'?basic:undefined,activeUltimate=selected?.kind==='ultimate'?ultimate:undefined;
 return {variant:ordinal%4,attackAge:activeAttack&&!isStunned?time-activeAttack.time:undefined,basicAge:activeBasic&&!isStunned?time-activeBasic.time:undefined,ultimateAge:activeUltimate&&!isStunned?time-activeUltimate.time:undefined,attackTarget:activeAttack?.target,basicTarget:activeBasic?own.find(event=>event.time===activeBasic.time&&event.kind==='damage'&&event.delivery==='skill')?.target:undefined,actionKey:selected?`${selected.kind}:${selected.event.time}`:'',block:block?Math.sin(clamp((time-block.time)/240)*Math.PI):0,isStunned,seed};
}
export function actionPhase(age:number|undefined,isCast=false){return age===undefined?undefined:clamp((age+(isCast?combatTiming.castWindup:bastionTiming.windup))/((isCast?combatTiming.castWindup:bastionTiming.windup)+(isCast?combatTiming.castRecovery:bastionTiming.recovery)));}
export function actionWeight(age:number|undefined,isCast=false,beforeOverride?:number){
 if(age===undefined)return 0;const before=beforeOverride??(isCast?combatTiming.castWindup:bastionTiming.windup),after=isCast?combatTiming.castRecovery:bastionTiming.recovery;
 return age<0?smooth((age+before)/before):1-smooth(age/after);
}
export function bastionActionWeight(motion:BastionMotion,kind:'attack'|'basic'|'skill'){
 const age=kind==='attack'?motion.attackAge:kind==='basic'?motion.basicAge:motion.ultimateAge;
 if(!motion.legacyTiming&&kind==='basic'&&age!==undefined){
  if(age<0)return .12*smooth((age+bastionTiming.basicWindup)/(bastionTiming.basicWindup-220))+.88*smooth((age+220)/220);
  return 1-smooth((age-50)/(combatTiming.castRecovery-50));
 }
 if(!motion.legacyTiming)return actionWeight(age,kind!=='attack');
 return age===undefined?0:age<0?smooth((age+motion.legacyTiming.windup)/motion.legacyTiming.windup):1-smooth(age/motion.legacyTiming.recovery);
}
export function bastionAttackPhase(motion:BastionMotion){
 if(!motion.legacyTiming)return actionPhase(motion.attackAge);
 const age=motion.attackAge,contact=bastionTiming.windup/(bastionTiming.windup+bastionTiming.recovery);
 return age===undefined?undefined:age<0?contact*clamp((age+motion.legacyTiming.windup)/motion.legacyTiming.windup):contact+(1-contact)*clamp(age/motion.legacyTiming.recovery);
}
/** Seeded quiet intervals and complete gesture envelopes are stable in replays and when seeking. */
export function bastionIdle(time:number,seed:number){
 const cycle=14500+(seed%5)*430,shift=seed%2700,local=(time+shift)%cycle,index=Math.floor((time+shift)/cycle),kind=index%2;
 const start=kind===0?5000:6800,duration=kind===0?2400:2900,progress=clamp((local-start)/duration);
 return {kind,progress,weight:local>=start&&local<=start+duration?Math.sin(progress*Math.PI)**2:0};
}
/** Review fixtures use the same seeded gesture clock as live playback. */
export function bastionGesturePeak(id:string,kind:number){
 const seed=[...id].reduce((value,char)=>value*31+char.charCodeAt(0),17)>>>0;
 for(let time=0;time<36000;time+=25){const idle=bastionIdle(time,seed);if(idle.kind===kind&&idle.weight>.995)return time;}
 return 0;
}

/** Keep the authored wind-up/follow-through; only solve the final contact window. */
export function bastionContactWeight(age:number|undefined){return age===undefined||age< -80||age>150?0:age>=-8&&age<=50?1:age<0?smooth((age+80)/80):1-smooth((age-50)/100);}
