import {heroAction,heroWeapon} from '@/lib/autobattler/weaponProfiles';
import type {CombatEvent} from './combatPresentation';
import {actorMotionSeed} from './authoredMotion';
import {iskraGesturePeak} from './iskraClips';
import {rutaGesturePeak} from './rutaClips';
import {orionGesturePeak} from './orionClips';
import {selenaGesturePeak} from './selenaClips';
export const authoredReviewModes=['Ожидание','Жест','Ходьба','Разворот','Атака 1','Атака 2','Атака 3','Атака 4','Навык','Ультимейт','Попадание','Оглушение','Смерть','Цепочка','Переходы','Жест → атака'] as const;
export interface AuthoredReviewControl{hero:string;mode:string;position:number;revision:number;isPlaying:boolean;speed:number;facing:number;distance:number;diagonal:number;appearance:'color'|'gray'|'silhouette';showEffects:boolean;showLabels:boolean;native:boolean;isMuted:boolean;deathFrom:string;turnStop:'none'|'stun'|'death'}
export function authoredReviewDistances(hero:string){const reach=heroWeapon(hero)?.contactReach||1.4;return [.68,.84,1].map(scale=>Number((reach*scale).toFixed(2)));}
export function authoredReviewDuration(mode:string){return mode==='Ожидание'?33000:mode==='Ходьба'?6000:mode==='Цепочка'?6500:mode==='Переходы'?6000:mode==='Смерть'?3400:mode==='Разворот'||mode==='Жест'?3000:mode==='Жест → атака'?2600:2000;}
export function authoredReviewTime(hero:string,mode:string,source:string,time:number){const peak=hero==='iskra'?iskraGesturePeak:hero==='ruta'?rutaGesturePeak:hero==='orion'?orionGesturePeak:hero==='selena'?selenaGesturePeak:undefined;return peak&&(mode==='Жест → атака'||mode==='Жест')?peak(actorMotionSeed(source))-(mode==='Жест'?1250:300)+time:time;}
export function authoredReviewEvents(hero:string,mode:string,source:string,target:string,deathFrom='Ожидание',turnStop='none'):CombatEvent[]{
 const hit=(time:number,actor=source,recipient=target,amount=30,delivery:'attack'|'skill'='attack'):CombatEvent=>({time,actor,target:recipient,amount,kind:'damage',delivery});
 const prepare=(event:CombatEvent,kind:'attack'|'basic'|'skill'):CombatEvent=>({time:event.time-(heroAction(hero,kind)?.windup??400),actor:source,target:event.target,amount:0,kind:'prepare',action:kind,duration:heroAction(hero,kind)?.windup??400});
 const attack=(time:number)=>{const event=hit(time),flight=heroAction(hero,'attack')?.flight??0,release:CombatEvent={time:time-flight,actor:source,target,kind:'release',action:'attack',duration:flight,amount:0};return [prepare(event,'attack'),...(flight?[release]:[]),event];};
 if(mode==='Жест → атака')return attack(authoredReviewTime(hero,mode,source,700));
 if(mode==='Разворот'&&turnStop==='stun')return [{time:450,actor:target,target:source,kind:'stun',duration:600,amount:0}];
 if(mode==='Разворот'&&turnStop==='death')return [hit(450,target,source,100000)];
 if(mode.startsWith('Атака ')){const variant=Number(mode.at(-1))-1;return [...Array.from({length:variant},(_,index)=>attack(-6000+index*1400).map(event=>({...event,target:'history'}))).flat(),...attack(600)];}
 if(mode==='Цепочка')return [600,2000,3400,4800].flatMap(attack);
 if(mode==='Навык'||mode==='Ультимейт'){
  const kind=mode==='Навык'?'basic':'skill',event:CombatEvent={time:800,actor:source,target:hero==='ruta'?source:target,amount:0,kind};return [prepare(event,kind),event,hero==='ruta'?{time:800,actor:source,target:source,kind:'heal',amount:45,delivery:'skill' as const}:hit(800,source,target,45,'skill')];
 }
 if(mode==='Попадание')return [hit(600,target,source)];
 if(mode==='Оглушение')return [{time:500,actor:target,target:source,amount:0,kind:'stun',duration:900}];
 if(mode==='Смерть'){
  const profile=heroAction(hero,'attack'),windup=profile?.windup??400,prepareAt=1200-Math.min(300,Math.max(1,windup-(profile?.flight??0)-50));
  const preparation:CombatEvent[]=[{time:prepareAt,actor:source,target,kind:'prepare',action:'attack',duration:windup,amount:0},{time:1200,actor:source,target,kind:'interrupt',action:'attack',amount:0}];
  const prior=deathFrom==='Подготовка атаки'?preparation:['Навык','Ультимейт'].includes(deathFrom)||deathFrom.startsWith('Атака ')?authoredReviewEvents(hero,deathFrom,source,target).map(event=>({...event,time:event.time+(deathFrom.startsWith('Атака ')?550:350)})):[];
  return [...prior,hit(1200,target,source,100000)];
 }
 if(mode==='Переходы')return [...attack(2100),...attack(3500)];
 return [];
}
