import type {Hero} from './catalog';
import type {Unit,Battle} from './simulation';
/** A fresh application replaces the previous poison and restarts its tick clock. */
export function applyPoison(target:Unit,source:Unit,time:number,poison:NonNullable<Hero['skill']['poison']>):Battle['events'][number]{
 target.poisonUntil=time+poison.duration;target.poisonPower=source.attack*poison.power;
 target.poisonSource=source.id;target.nextPoisonTick=time+poison.interval;target.poisonInterval=poison.interval;
 (target.effectDurations??={}).poison=poison.duration;
 return {time,actor:source.id,target:target.id,kind:'poison',amount:0,duration:poison.duration,power:target.poisonPower};
}
/** The final tick at the expiry instant is included, giving exactly three one-second ticks. */
export function takePoisonTick(target:Unit,time:number){
 if(target.hp<=0||target.nextPoisonTick===undefined||time>target.poisonUntil||time<target.nextPoisonTick)return;
 target.nextPoisonTick+=target.poisonInterval??1000;
 return {source:target.poisonSource,power:target.poisonPower};
}
