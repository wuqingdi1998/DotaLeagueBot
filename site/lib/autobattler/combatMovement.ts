import {sampleRouteSegment,type RecordedRouteSegment,type RouteSegment} from './routeMotion';
import {continuousRoute} from './continuousRoute';
import {heroAction,heroWeapon} from './weaponProfiles';
import {silhouettePenalty,stageGroundPoint} from './stageGeometry';
import type {Unit} from './simulation';
import {heroById} from './catalog';
import {insideMovementBounds,movementPath,pointDistance,segmentIsFree,type MovePoint} from './movementPath';

interface Reservation{target:string;anchor:MovePoint;goal:MovePoint;created:number;replanned:number;path:MovePoint[];pathPlanned:number;blockedSince?:number;lockedUntil:number;visualAdjusted:boolean;visualChecked:number;speed:number;segment?:RecordedRouteSegment;route?:RouteSegment[]}
export const bodyRadius=(unit:Pick<Unit,'hero'>)=>unit.hero==='orion'?18:heroById[unit.hero].role==='Tank'?17:14;
/** Reservations never apply forces to another body. Only the travelling unit can change position. */
export function createCombatMovement(chapter=1){
 const recorded:RecordedRouteSegment[]=[];
 const reservations=new Map<string,Reservation>(),reserveAfter=new Map<string,number>(),plannedRoutes=new Map<string,MovePoint[]>(),assignments=new Map<string,string>();
 // In a stalemate the same blocked destinations recur every 400 ms.
 // Retain only failures for the exact geometry of each actor's last search.
 const failures=new Map<string,{geometry:string;goals:Set<string>}>();
 function routeTo(unit:Unit,goal:MovePoint,blockers:ReturnType<typeof obstacles>){
  const geometry=[unit.x,unit.y,...blockers.flatMap(b=>[b.x,b.y,b.radius])].join(',');
  let cache=failures.get(unit.id);
  if(cache?.geometry!==geometry){cache={geometry,goals:new Set()};failures.set(unit.id,cache);}
  const key=goal.x+','+goal.y;
  if(cache.goals.has(key))return [];
  const path=movementPath(unit,goal,blockers);
  if(!path.length)cache.goals.add(key);
  return path;
 }
 function obstacles(unit:Unit,units:Unit[]){return units.filter(other=>other.id!==unit.id&&other.hp>0).map(other=>({x:other.x,y:other.y,radius:bodyRadius(unit)+bodyRadius(other)+2}));}
 function visualCost(unit:Unit,point:MovePoint,units:Unit[]){return units.filter(other=>other.id!==unit.id&&other.hp>0).reduce((sum,other)=>sum+silhouettePenalty(point,reservations.get(other.id)?.goal??other,chapter,unit.hero,other.hero),0);}
 function projectedDistance(a:MovePoint,b:MovePoint){const first=stageGroundPoint(a,chapter),second=stageGroundPoint(b,chapter);return Math.hypot((first.x-second.x)*1672,(first.y-second.y)*941);}
 function withinVisibleReach(unit:Unit,target:Unit){return heroAction(unit.hero,'attack')?.delivery!=='melee'||projectedDistance(unit,target)<=941*.20*(heroWeapon(unit.hero)?.contactReach??.88);}
 function reserve(unit:Unit,target:Unit,units:Unit[],time:number){
  const hero=heroById[unit.hero],range=unit.hero==='bastion'&&unit.nextBasic<=time?55:hero.range,isRanged=range>=100;
  const occupied=[...reservations.entries()].filter(([id])=>id!==unit.id&&units.some(other=>other.id===id&&other.hp>0));
  const blockers=obstacles(unit,units);
  const isAvailable=(goal:MovePoint)=>insideMovementBounds(goal)&&blockers.every(other=>pointDistance(goal,other)>=other.radius)&&occupied.every(([id,other])=>pointDistance(goal,other.goal)>=bodyRadius(unit)+bodyRadius(units.find(u=>u.id===id)!)+2);
  const current=pointDistance(unit,target)<=range&&isAvailable(unit)&&withinVisibleReach(unit,target)?{x:unit.x,y:unit.y}:undefined;
  if(current&&visualCost(unit,current,units)<8)return current;
  const radius=isRanged?range*.85:Math.max(bodyRadius(unit)+bodyRadius(target)+3,range*(unit.hero==='orion'?.88:.72)),angle=Math.atan2(unit.y-target.y,unit.x-target.x);
  const candidates=Array.from({length:24},(_,i)=>{const turn=(i%2?1:-1)*Math.ceil(i/2)*Math.PI/12;const candidate={x:target.x+Math.cos(angle+turn)*radius,y:target.y+Math.sin(angle+turn)*radius},limit=941*.20*(heroWeapon(unit.hero)?.contactReach??.88),factor=isRanged?1:Math.min(1,limit*.97/Math.max(1,projectedDistance(candidate,target)));return {x:target.x+(candidate.x-target.x)*factor,y:target.y+(candidate.y-target.y)*factor};}).filter(isAvailable);
  if(current)candidates.push(current);
  const ordered=candidates.map(point=>({point,cost:pointDistance(unit,point)+Math.min(300,visualCost(unit,point,units)*6)})).sort((a,b)=>a.cost-b.cost);
  // Reject an attractive but unreachable place before committing to its reservation.
  for(const candidate of ordered.slice(0,6)){if(pointDistance(unit,candidate.point)<1)return candidate.point;const path=routeTo(unit,candidate.point,blockers);if(path.length){plannedRoutes.set(unit.id,path);return candidate.point;}}
  return current;

 }
 function step(units:Unit[],targets:Map<string,Unit>,time:number){
  for(const [id,r]of reservations)if(!units.some(u=>u.id===id&&u.hp>0)||!units.some(u=>u.id===r.target&&u.hp>0))reservations.delete(id);
  // Older reservations keep right of way; the ID breaks ties once and never alternates per frame.
  const travelling=units.filter(u=>u.hp>0).sort((a,b)=>(reservations.get(a.id)?.created??time)-(reservations.get(b.id)?.created??time)||a.id.localeCompare(b.id));
  for(const unit of travelling){
   const target=targets.get(unit.id);if(!target||unit.stunnedUntil>time){const stopped=reservations.get(unit.id);if(stopped){stopped.segment=undefined;stopped.route=undefined;stopped.path=[];stopped.speed=0;}continue;}
   let state=reservations.get(unit.id);if(state&&state.lockedUntil>time)continue;
   const reviewReadability=!!state&&!state.visualAdjusted&&time-state.visualChecked>=900&&pointDistance(unit,state.goal)<2;
   if(reviewReadability)state!.visualChecked=time;
   const improveReadability=reviewReadability&&visualCost(unit,unit,units)>20;
   const mustReplan=improveReadability||!state||state.target!==target.id||time-state.replanned>=600&&(pointDistance(state.anchor,target)>18||pointDistance(unit,state.goal)<2&&!withinVisibleReach(unit,target)||unit.hero==='bastion'&&unit.nextBasic<=time&&pointDistance(unit,target)>55||state.blockedSince!==undefined&&time-state.blockedSince>=1200);
   if(mustReplan&&!state?.segment){
    if(time<(reserveAfter.get(unit.id)??0))continue;plannedRoutes.delete(unit.id);
    const goal=reserve(unit,target,units,time);if(!goal){reserveAfter.set(unit.id,time+400);if(state)state.blockedSince??=time;continue;}
    state={target:target.id,anchor:{x:target.x,y:target.y},goal,created:state?.created??time,replanned:time,path:plannedRoutes.get(unit.id)??[],pathPlanned:plannedRoutes.has(unit.id)?time:-1000,lockedUntil:0,speed:0,visualChecked:time,visualAdjusted:improveReadability||state?.visualAdjusted||false};reservations.set(unit.id,state);
   }
   if(!state||pointDistance(unit,state.goal)<.001&&!state.segment)continue;
   const blockers=obstacles(unit,units);
   if(!state.segment&&state.path.length&&!segmentIsFree(unit,state.path[0],blockers)){state.path=[];state.route=undefined;state.speed=0;}
   if(!state.path.length){if(time-state.pathPlanned<300)continue;state.pathPlanned=time;state.path=routeTo(unit,state.goal,blockers);}
   if(!state.path.length){state.blockedSince??=time;continue;}
   let start=time-100;
   while(state.path.length){
    if(!state.segment){
     if(!state.route){state.route=continuousRoute(unit,state.path,start,heroById[unit.hero].movement,blockers);state.path=state.route.map(segment=>segment.to);}
     const planned=state.route.shift();if(!planned)break;
     state.segment={...planned,unit:unit.id,end:planned.start};recorded.push(state.segment);
    }
    const segment=state.segment,at=Math.min(time,segment.start+segment.duration),point=sampleRouteSegment(segment,at);
    if(!segmentIsFree(unit,point,blockers)){state.blockedSince??=time;state.segment=undefined;state.route=undefined;state.path=[];state.speed=0;break;}
    segment.end=at;unit.x=point.x;unit.y=point.y;state.speed=Math.hypot(point.vx,point.vy)*1000;state.blockedSince=undefined;
    if(at<segment.start+segment.duration-.001)break;
    start=segment.start+segment.duration;state.path.shift();state.segment=undefined;
    if(start>=time)break;
   }
  }
 }
 return {step,
  canAttack:(unit:Unit,target:Unit)=>{const state=reservations.get(unit.id);return !!state&&state.target===target.id&&pointDistance(unit,state.goal)<.001&&!state.segment&&withinVisibleReach(unit,target);},
  isLocked:(unit:Unit,time:number)=>(reservations.get(unit.id)?.lockedUntil??0)>time,
  release:(unit:Unit)=>{reservations.delete(unit.id);},
  unlock:(unit:Unit,time:number)=>{const state=reservations.get(unit.id);if(state)state.lockedUntil=time;},
  lock:(unit:Unit,time:number,duration:number)=>{const state=reservations.get(unit.id);if(state){state.lockedUntil=Math.max(state.lockedUntil,time+duration);state.speed=0;state.segment=undefined;state.route=undefined;state.path=[];}},
  target:(unit:Unit,units:Unit[])=>{
   for(const [id,target]of assignments)if(!units.some(other=>other.id===id&&other.hp>0)||!units.some(other=>other.id===target&&other.hp>0))assignments.delete(id);
   const existing=assignments.get(unit.id)??reservations.get(unit.id)?.target,previous=units.find(other=>other.id===existing&&other.hp>0);if(previous)return previous;
   if(heroAction(unit.hero,'attack')?.delivery!=='melee')return undefined;
   const enemies=units.filter(other=>other.side!==unit.side&&other.hp>0),claims=(target:Unit)=>[...assignments].filter(([id,value])=>value===target.id&&units.some(other=>other.id===id&&other.side===unit.side)).length;
   const cost=(target:Unit)=>pointDistance(unit,target)+claims(target)*180+(heroById[unit.hero].role==='Assassin'?target.hp/target.maxHp*120:0);
   const target=enemies.sort((a,b)=>cost(a)-cost(b)||a.id.localeCompare(b.id))[0];if(target){assignments.set(unit.id,target.id);if(heroAction(target.hero,'attack')?.delivery==='melee'&&!assignments.has(target.id))assignments.set(target.id,unit.id);}return target;
  },
  recorded,
  inspect:()=>structuredClone([...reservations].map(([id,state])=>({id,...state}))),
 };
}
