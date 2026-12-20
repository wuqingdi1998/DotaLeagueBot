import type {Battle,Unit} from '@/lib/autobattler/simulation';
/** Presentation follows the recorded action clock, including interruptions. */
export function actionReadiness(unit:Unit,time:number,events:Battle['events']){
 if(unit.hp<=0)return {progress:0,label:'Выбыл из боя'};
 if(unit.stunnedUntil>time)return {progress:0,label:'Оглушён'};
 const preparation=events.findLast(event=>event.actor===unit.id&&event.kind==='prepare'&&event.time<=time);
 if(preparation&&time<preparation.time+(preparation.duration??400)&&!events.some(event=>event.actor===unit.id&&event.kind==='interrupt'&&event.time>=preparation.time&&event.time<=time))return {progress:1,label:'Готовит действие'};
 const interval=unit.interval/(unit.hasteUntil>time?unit.hasteFactor:1);
 const progress=Math.max(0,Math.min(1,1-(unit.nextAttack-time)/Math.max(1,interval)));
 return {progress,label:progress>=1?'Атака готова':'До следующей атаки'};
}
