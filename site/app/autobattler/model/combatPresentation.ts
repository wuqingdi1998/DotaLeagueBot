import {recordedActionIndex} from './recordedActionIndex';
import {recordedRoutePoint} from '@/lib/autobattler/routeMotion';
import {presentationActions} from './presentationActions';
import {applyReplayEvent} from './replayEvents';
import type {Battle} from '@/lib/autobattler/simulation';
import {formationPoint,legacyFormationPoint,verticalFormationPoint} from '@/lib/autobattler/formationGeometry';

export type CombatEvent=Battle['events'][number];
export const combatTiming={windup:260,recovery:340,castWindup:420,castRecovery:650,death:1050,opening:850,bossOpening:1400,hitStop:70,outro:1600};
export const clamp=(value:number)=>Math.max(0,Math.min(1,value));
export const smooth=(value:number)=>{const t=clamp(value);return t*t*(3-2*t);};

/** Every swing peaks at the authoritative event time, including replay at a different speed. */
export function attackPose(time:number,impact:number,isCast=false,preparation?:number){
 const age=time-impact,windup=preparation??(isCast?combatTiming.castWindup:combatTiming.windup);
 if(age < -windup||age>(isCast?combatTiming.castRecovery:combatTiming.recovery))return 0;
 if(age<-80)return -.48*smooth((age+windup)/(windup-80));
 if(age<0)return -.48+1.48*smooth((age+80)/80);
 return 1-smooth(age/(isCast?combatTiming.castRecovery:combatTiming.recovery));
}

export function battleFrame(battle:Battle,time:number){
 let low=0,high=battle.frames.length-1;
 while(low<high){const mid=Math.ceil((low+high)/2);if(battle.frames[mid].time<=time)low=mid;else high=mid-1;}
 const current=battle.frames[low],next=battle.frames[Math.min(low+1,battle.frames.length-1)];
 const fraction=clamp((time-current.time)/Math.max(1,next.time-current.time));
 const offset=battle.waves?.findLast(wave=>wave.start<=current.time)?.start??0;
 const units=current.units.map((unit,index)=>({...unit,effectDurations:unit.effectDurations?{...unit.effectDurations}:undefined,x:unit.x+(next.units[index].x-unit.x)*fraction,y:unit.y+(next.units[index].y-unit.y)*fraction,
  nextAttack:unit.nextAttack+offset,
  shieldUntil:unit.shieldUntil?unit.shieldUntil+offset:0,stunnedUntil:unit.stunnedUntil?unit.stunnedUntil+offset:0,
  immuneUntil:unit.immuneUntil?unit.immuneUntil+offset:0,hasteUntil:unit.hasteUntil?unit.hasteUntil+offset:0,
  weakUntil:unit.weakUntil?unit.weakUntil+offset:0,poisonUntil:unit.poisonUntil?unit.poisonUntil+offset:0,
 }));
 // Historic recordings keep their original linear positions. New routes are read,
 // never recomputed, and inter-wave marching retains its recorded transition.
 if(battle.version>=16&&battle.routes&&(!battle.waves||battle.waves.some(wave=>time>=wave.start&&time<=wave.end)))for(const unit of units){
  const point=recordedRoutePoint(battle.routes,unit.id,time,offset);if(point){unit.x=point.x;unit.y=point.y;}
 }
 for(const event of battle.events){
  if(event.time<=current.time||event.time>time)continue;
  const target=units.find(unit=>unit.id===event.target);
  if(target)applyReplayEvent(target,event);
 }
 for(const unit of units)if(unit.shieldUntil<=time)unit.shield=0;
 return {units,next};
}

export function wavePresentation(battle:Battle,time:number){
 const waves=battle.waves??[{start:0,end:battle.duration}];
 const index=Math.max(0,waves.findLastIndex(wave=>wave.start<=time));
 const wave=waves[index],next=waves[index+1];
 const isMarching=!!next&&time>wave.end;
 const progress=isMarching?clamp((time-wave.end)/(next.start-wave.end)):0;
 const isBoss=index===2;
 const bossId=isBoss&&battle.version<9?[...battle.frames[0].units].filter(unit=>unit.side===1).sort((a,b)=>b.maxHp-a.maxHp)[0]?.id:undefined;
 return {index,count:battle.waves?3:1,isMarching,progress,isBoss,bossId,
  curtain:isMarching?smooth((progress-.82)/.18):1-smooth((time-wave.start)/420),
  environmentOffset:index*.045+(isMarching?smooth(progress)*.045:0),
 };
}

export function actorAction(events:CombatEvent[],id:string,time:number){
 events=presentationActions(events,time);
 const index=recordedActionIndex(events,id);
 const preparation=(event:CombatEvent|undefined)=>event?index?.preparation.get(event.time+(event.kind==='release'?(event.duration??0):0))?.duration:undefined;
 const cast=index?.casts.find(event=>event.time>=time-combatTiming.castRecovery&&event.time<=time+(preparation(event)??combatTiming.castWindup));
 const attack=index?.attacks.find(event=>event.time>=time-combatTiming.recovery&&event.time<=time+(preparation(event)??combatTiming.windup));
 const attackValue=attack?attackPose(time,attack.time,false,(preparation(attack)??combatTiming.windup)-(attack.kind==='release'?(attack.duration??0):0)):0,castValue=cast?attackPose(time,cast.time,true,preparation(cast)):0;
 const visibleAction=Math.abs(attackValue)>Math.abs(castValue)?attack:cast;
 const targetId=(visibleAction?.kind==='damage'||visibleAction?.kind==='release')?visibleAction.target:visibleAction?index?.damageTarget.get(visibleAction.time):undefined;
 return {targetId,variant:attack?Math.max(0,(attack.kind==='release'?index?.releases:index?.damageAttacks)?.indexOf(attack)??0)%4:0,actionKind:(visibleAction?.kind==='damage'||visibleAction?.kind==='release')?'attack' as const:visibleAction?.kind==='basic'?'basic' as const:visibleAction?.kind==='skill'?'skill' as const:undefined,attack:attackValue,cast:castValue,
  isUltimate:cast?.kind==='skill'};
}

/** Portrait screens spread projected feet to keep silhouettes readable without changing combat. */
export function spreadPortraitFormation(units:Battle['units'],width:number,height:number){
 if(width>=800)return units;
 const points=units.map(unit=>({x:unit.x/1000*width,y:(.27+unit.y/500*.63)*height}));
 for(let pass=0;pass<8;pass++)for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++){
  if(units[i].hp<=0||units[j].hp<=0)continue;
  const a=points[i],b=points[j],dx=(b.x-a.x)/76,dy=(b.y-a.y)/72,distance=Math.hypot(dx,dy);
  if(distance>=1)continue;
  const angle=distance>.001?Math.atan2(dy,dx):i%2?Math.PI/2:0;
  const push=(1-distance)*.52;
  a.x-=Math.cos(angle)*push*76;b.x+=Math.cos(angle)*push*76;
  a.y-=Math.sin(angle)*push*72;b.y+=Math.sin(angle)*push*72;
  for(const point of [a,b]){point.x=Math.max(55,Math.min(width-55,point.x));point.y=Math.max(height*.34,Math.min(height*.91,point.y));}
 }
 return units.map((unit,index)=>({...unit,x:points[index].x/width*1000,y:(points[index].y/height-.27)/.63*500}));
}

export function marchingFormation(units:Battle['units'],progress:number,version:number){
 const survivors=units.filter(unit=>unit.side===0&&unit.hp>0);
 const anchor=Math.min(720,Math.max(315,...survivors.map(unit=>unit.x))),gather=smooth(progress/.65);
 return units.map(unit=>{
  if(unit.side!==0||unit.hp<=0)return unit;
  const slot=(version>=8?formationPoint:version===7?verticalFormationPoint:legacyFormationPoint)(Number(unit.id.split('-')[1]),0);
  if(version>=7)return {...unit,x:unit.x+(slot.x-unit.x)*smooth(progress),y:unit.y+(slot.y-unit.y)*smooth(progress)};
  const targetX=anchor+slot.x-315;
  return {...unit,x:unit.x+(targetX-unit.x)*gather+progress*120,y:unit.y+(slot.y-unit.y)*gather};
 });
}
