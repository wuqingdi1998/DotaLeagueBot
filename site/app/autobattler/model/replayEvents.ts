import type {Battle,Unit} from '@/lib/autobattler/simulation';
/** Apply recorded results only; replay never calculates damage or chooses targets. */
export function applyReplayEvent(target:Unit,event:Battle['events'][number]){
 if(event.kind==='damage'||event.kind==='heal'){
  target.hp=event.health??(event.kind==='heal'?Math.min(target.maxHp,target.hp+event.amount):Math.max(0,target.hp-event.amount));
  if(event.shield!==undefined)target.shield=event.shield;
 }
 const duration=event.duration;
 if(duration===undefined)return;
 const until=event.time+duration;
 switch(event.kind){
  case 'shield':target.shield=event.amount;target.shieldUntil=until;break;
  case 'haste':target.hasteUntil=until;target.hasteFactor=event.power??target.hasteFactor;break;
  case 'poison':target.poisonUntil=until;target.poisonPower=event.power??target.poisonPower;target.poisonSource=event.actor;break;
  case 'weaken':target.weakUntil=until;break;
  case 'stun':target.stunnedUntil=until;target.immuneUntil=until+2500;break;
  default:return;
 }
 (target.effectDurations??={})[event.kind as 'shield'|'haste'|'poison'|'weaken'|'stun']=duration;
}
