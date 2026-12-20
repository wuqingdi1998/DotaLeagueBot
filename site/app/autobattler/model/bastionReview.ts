import {bastionGesturePeak} from './bastionMotion';
import type {CombatEvent} from './combatPresentation';
export const bastionReviewModes=['Ожидание','Проверить меч','Поправить щит','Ходьба','Разворот','Атака 1','Атака 2','Атака 3','Атака 4','Удар щитом','Каменный обет','Получение урона','Блок щитом','Оглушение','Состояния','Смерть','Цепочка атак','Переходы','Жест мечом → атака','Жест щитом → атака'] as const;
export interface BastionReviewControl {mode:string;turnStop?:'none'|'stun'|'death';position:number;revision:number;isPlaying:boolean;speed:number;facing:number;distance:number;diagonal:number;walkSpeed:number;isMuted:boolean;showFeet:boolean;deathFrom:string;showEffects?:boolean;appearance?:'color'|'gray'|'silhouette';showLabels?:boolean;figureScale?:'detail'|'battle'}
export function bastionReviewDuration(mode:string){return mode==='Разворот'?3200:mode.includes('→ атака')?2600:mode==='Состояния'?4500:['Ожидание','Проверить меч','Поправить щит'].includes(mode)?36000:mode==='Ходьба'?6000:mode==='Цепочка атак'?7400:mode==='Переходы'?6500:mode==='Смерть'?3200:1800;}
/** Isolated motion fixtures; profile mutations and game rewards are never invoked. */
export function bastionReviewEvents(mode:string,source:string,target:string,ally:string,deathFrom:string,turnStop='none'):CombatEvent[]{
 const damage=(time:number,actor=source,recipient=target,amount=60,delivery:'attack'|'skill'='attack'):CombatEvent=>({time,actor,target:recipient,kind:'damage',amount,delivery});
 if(mode==='Разворот'&&turnStop==='stun')return [{time:450,actor:target,target:source,kind:'stun',duration:600,amount:0}];
 if(mode==='Разворот'&&turnStop==='death')return [damage(450,target,source,10000)];
 if(mode.includes('→ атака'))return [damage(bastionGesturePeak(source,mode.includes('щитом')?1:0)+400)];
 if(mode.startsWith('Атака ')){
  const variant=Number(mode.slice(-1))-1;
  return [...Array.from({length:variant},(_,index)=>damage(-6000+index*1400,source,'history')),damage(600)];
 }
 if(mode==='Удар щитом')return [{time:800,actor:source,target:source,kind:'basic',amount:0},damage(800,source,target,90,'skill')];
 if(mode==='Каменный обет')return [{time:800,actor:source,target:source,kind:'skill',amount:0},...([source,ally].map(target=>({time:800,actor:source,target,kind:'shield',amount:600,duration:5000})))];
 if(mode==='Получение урона')return [damage(600,target,source)];
 if(mode==='Блок щитом')return [damage(600,target,source,0)];
 if(mode==='Состояния')return [damage(800,target,source,25),{time:1000,actor:target,target:source,kind:'stun',amount:0,duration:800},damage(1500,target,source,12,'skill')];
 if(mode==='Оглушение')return [{time:500,actor:target,target:source,kind:'stun',amount:0,duration:900}];
 if(mode==='Цепочка атак')return [600,2000,3400,4800].map(time=>damage(time));
 if(mode==='Переходы')return [damage(2200),{time:4000,actor:source,target:source,kind:'basic',amount:0},damage(4000,source,target,90,'skill')];
 if(mode==='Смерть')return [...(deathFrom.startsWith('Атака')?[...Array.from({length:Math.max(0,Number(deathFrom.slice(-1))-1)},(_,index)=>damage(-6000+index*1400,source,'history')),damage(1150)]:deathFrom==='Навык'?[{time:1150,actor:source,target:source,kind:'basic',amount:0},damage(1150,source,target,90,'skill')]:deathFrom==='Ультимейт'?[{time:1150,actor:source,target:source,kind:'skill',amount:0}]:[]),damage(1200,target,source,10000)];
 return [];
}
