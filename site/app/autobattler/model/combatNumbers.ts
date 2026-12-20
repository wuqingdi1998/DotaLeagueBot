import type {Battle} from '@/lib/autobattler/simulation';
export interface ScreenRect{x:number;y:number;width:number;height:number}
export type CombatNumber={target:string;time:number;kind:'damage'|'heal'|'poison'|'blocked';amount:number};
/** Only presentation is combined; the recorded health results remain individual. */
export function combatNumbers(events:Battle['events']){
 const groups=new Map<string,CombatNumber>();
 for(const event of events){
  if(!['damage','heal'].includes(event.kind)||(event.kind==='heal'&&event.amount<=0))continue;
  const append=(kind:CombatNumber['kind'],amount:number)=>{const key=`${event.time}:${event.target}:${kind}`,previous=groups.get(key);if(previous)previous.amount+=amount;else groups.set(key,{target:event.target,time:event.time,kind,amount});};
  if(event.kind==='damage'&&(event.absorbed??0)>0)append('blocked',event.absorbed!);
  if(event.kind==='damage'&&event.amount===0){if(!event.absorbed)append('blocked',0);continue;}
  append(event.kind==='heal'?'heal':event.delivery==='dot'?'poison':'damage',event.amount);
 }
 return [...groups.values()];
}
const intersection=(a:ScreenRect,b:ScreenRect)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
/** Prefer the impact location, then nearby free space inside the visible arena. */
export function placeCombatNumber(x:number,y:number,labelWidth:number,labelHeight:number,viewport:ScreenRect,occupied:ScreenRect[]){
 let best={x,y},least=Infinity;
 for(let ring=0;ring<8;ring++)for(const column of (ring===0?[0]:[0,-1,1,-2,2]))for(const direction of (ring===0?[0]:[-1,1])){
  const cx=Math.max(viewport.x+labelWidth/2,Math.min(viewport.x+viewport.width-labelWidth/2,x+column*(labelWidth+6))),cy=Math.max(viewport.y+labelHeight/2,Math.min(viewport.y+viewport.height-labelHeight/2,y+direction*ring*(labelHeight+6)));
  const rect={x:cx-labelWidth/2-2,y:cy-labelHeight/2-2,width:labelWidth+4,height:labelHeight+4};
  const score=occupied.reduce((sum,other)=>sum+intersection(rect,other),0);
  if(score<least){least=score;best={x:cx,y:cy};}if(score===0)return best;
 }
 return best;
}
