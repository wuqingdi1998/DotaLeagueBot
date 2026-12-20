import {pointDistance,segmentIsFree,type MovePoint,type MoveObstacle} from './movementPath';
import {curvePoint,maximumCurvature,routeLength,type RouteGeometry} from './routeCurve';
import {planContinuousSegment,type RouteSegment} from './routeMotion';

interface Part extends RouteGeometry{limit:number;stop?:boolean}
function safeCurve(curve:RouteGeometry,obstacles:MoveObstacle[]){
 let previous=curve.from;
 for(let i=1;i<=32;i++){const next=curvePoint(curve,i/32);if(!segmentIsFree(previous,next,obstacles.map(obstacle=>({...obstacle,radius:obstacle.radius+.05}))))return false;previous=next;}
 return true;
}
/** Round only verified empty corners. Velocity and tangent continue through
 * bends; a true dead end, blocked corner or final combat position ends at rest. */
export function continuousRoute(from:MovePoint,path:MovePoint[],start:number,maxSpeed:number,obstacles:MoveObstacle[]):RouteSegment[]{
 const parts:Part[]=[],acceleration=maxSpeed*2;let current=from;
 const line=(to:MovePoint,stop=false)=>{if(pointDistance(current,to)>.00001)parts.push({from:{...current},to:{...to},limit:maxSpeed,stop});else if(stop&&parts.length)parts.at(-1)!.stop=true;current=to;};
 for(let i=0;i<path.length-1;i++){
  const corner=path[i],next=path[i+1],a=pointDistance(current,corner),b=pointDistance(corner,next);let chosen:RouteGeometry|undefined;
  for(let trim=Math.min(10,a*.35,b*.35),attempt=0;attempt<6&&trim>.15;attempt++,trim*=.5){
   const entry={x:corner.x+(current.x-corner.x)*trim/a,y:corner.y+(current.y-corner.y)*trim/a},exit={x:corner.x+(next.x-corner.x)*trim/b,y:corner.y+(next.y-corner.y)*trim/b},curve={from:entry,to:exit,control:corner};
   if(safeCurve(curve,obstacles)){chosen=curve;break;}
  }
  if(chosen){line(chosen.from);const curvature=maximumCurvature(chosen);parts.push({...chosen,limit:Math.min(maxSpeed,curvature?Math.sqrt(maxSpeed/curvature):maxSpeed)});current=chosen.to;}
  else line(corner,true);
 }
 if(path.length)line(path.at(-1)!,true);
 const speeds=Array<number>(parts.length+1).fill(0);
 for(let i=1;i<parts.length;i++)speeds[i]=parts[i-1].stop?0:Math.min(parts[i-1].limit,parts[i].limit);
 for(let i=0;i<parts.length;i++)speeds[i+1]=Math.min(speeds[i+1],Math.sqrt(speeds[i]**2+2*acceleration*routeLength(parts[i])));
 for(let i=parts.length-1;i>=0;i--)speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[i+1]**2+2*acceleration*routeLength(parts[i])));
 let time=start;return parts.map((part,index)=>{const segment=planContinuousSegment(part.from,part.to,time,part.limit,speeds[index],speeds[index+1],acceleration,part.control);time+=segment.duration;return segment;});
}
