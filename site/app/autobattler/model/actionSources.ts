import {heroAction} from '@/lib/autobattler/weaponProfiles';
import type {CombatEvent} from './combatPresentation';
import type {ContactPoint} from './weaponContact';

export interface SourceAnchor extends ContactPoint{tip?:ContactPoint;shield?:ContactPoint;blades?:ContactPoint[];size?:number}
interface SavedSource{actor:string;kind:string;time:number;point:ContactPoint;points?:ContactPoint[]}
const sourceKey=(event:Pick<CombatEvent,'actor'|'kind'|'time'>)=>`${event.actor}:${event.kind}:${event.time}`;

/** Remember the actual release point even while effects are hidden. Recovery and
 * viewport reconstruction must never replace it with the staff's current tip. */
export function createActionSources(){
 const sources=new Map<string,SavedSource>();
 function track(events:CombatEvent[],units:{id:string;hero:string}[],time:number,anchors:Record<string,SourceAnchor>){
  for(const event of events){
   const age=time-event.time;if(age<0)continue;
   const release=event.kind==='release'&&age<(event.duration??200),cast=(event.kind==='basic'||event.kind==='skill')&&age<180;
   if(!release&&!cast||sources.has(sourceKey(event)))continue;
   const unit=units.find(unit=>unit.id===event.actor),anchor=anchors[event.actor];if(!unit||!anchor)continue;
   const profile=heroAction(unit.hero,cast?event.kind as 'basic'|'skill':'attack'),source=profile?.source;
   const dual=source==='blade'&&profile?.hands==='both';
   if(cast&&source!=='staff-top'&&source!=='shield'&&!dual)continue;
   const points=dual?anchor.blades?.map(point=>({...point})):undefined;
   const point=(source==='shield'?anchor.shield:points?.[0]??anchor.tip)??{x:anchor.x,y:anchor.y-(anchor.size??145)*.7};
   sources.set(sourceKey(event),{actor:event.actor,kind:event.kind,time:event.time,point:{...point},...(points?{points}:{})});
  }
  for(const [key,source] of sources)if(time-source.time>1000)sources.delete(key);
 }
 const save=()=>[...sources.values()].map(source=>({...source,point:{...source.point},...(source.points?{points:source.points.map(point=>({...point}))}:{})}));
 function restore(saved:ReturnType<typeof save>,project:(point:ContactPoint)=>ContactPoint=point=>point){sources.clear();for(const source of saved)sources.set(sourceKey(source),{...source,point:project({...source.point}),...(source.points?{points:source.points.map(point=>project({...point}))}:{})});}
 return {track,get:(event:Pick<CombatEvent,'actor'|'kind'|'time'>)=>sources.get(sourceKey(event))?.point,getPoints:(event:Pick<CombatEvent,'actor'|'kind'|'time'>)=>sources.get(sourceKey(event))?.points,save,restore};
}
