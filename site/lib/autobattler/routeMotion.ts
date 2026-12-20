import type {MovePoint} from './movementPath';
import {routePointAtDistance,routeLength} from './routeCurve';

export interface RouteMotionKey extends MovePoint{time:number;vx:number;vy:number;reason?:'blocked'|'stun'|'action'}
export interface RouteSegment{from:MovePoint;to:MovePoint;control?:MovePoint;initialSpeed?:number;finalSpeed?:number;decelerationTime?:number;start:number;length:number;acceleration:number;peak:number;ramp:number;cruise:number;duration:number}
export interface RecordedRouteSegment extends RouteSegment{unit:string;end:number}
const playbackIndexes=new WeakMap<RecordedRouteSegment[],{length:number;units:Map<string,RecordedRouteSegment[]>}>();

/** Sample only the portion accepted by collision checks in the authoritative simulation. */
export function recordedRoutePoint(segments:RecordedRouteSegment[],unit:string,time:number,startTime=0):MovePoint|undefined{
 let index=playbackIndexes.get(segments);
 if(!index||index.length!==segments.length){
  const units=new Map<string,RecordedRouteSegment[]>();
  for(const segment of segments){const list=units.get(segment.unit)??[];list.push(segment);units.set(segment.unit,list);}
  index={length:segments.length,units};playbackIndexes.set(segments,index);
 }
 const route=index.units.get(unit);if(!route?.length||time<route[0].start)return undefined;
 let low=0,high=route.length-1;
 while(low<high){const middle=Math.ceil((low+high)/2);if(route[middle].start<=time)low=middle;else high=middle-1;}
 const segment=route[low];
 if(segment.start<startTime)return undefined;
 const sample=sampleRouteSegment(segment,Math.min(time,segment.end));
 return {x:sample.x,y:sample.y};
}

/** A bounded trapezoid along an already validated straight segment; corners end at rest. */
export function planRouteSegment(from:MovePoint,to:MovePoint,start:number,maxSpeed:number):RouteSegment{
 const length=Math.hypot(to.x-from.x,to.y-from.y),acceleration=maxSpeed*3;
 const peak=Math.min(maxSpeed,Math.sqrt(length*acceleration)),ramp=peak/acceleration,cruise=peak?Math.max(0,(length-peak*ramp)/peak):0;
 return {from:{...from},to:{...to},start,length,acceleration,peak,ramp,cruise,duration:(2*ramp+cruise)*1000};
}

/** New recordings can carry velocity across a validated bend. Old segments have
 * no optional fields and retain their original zero-to-zero trapezoid. */
export function planContinuousSegment(from:MovePoint,to:MovePoint,start:number,maxSpeed:number,initialSpeed:number,finalSpeed:number,acceleration:number,control?:MovePoint):RouteSegment{
 const geometry={from:{...from},to:{...to},...(control?{control:{...control}}:{})},length=routeLength(geometry),peak=Math.min(maxSpeed,Math.sqrt(acceleration*length+(initialSpeed**2+finalSpeed**2)/2)),ramp=Math.max(0,(peak-initialSpeed)/acceleration),decelerationTime=Math.max(0,(peak-finalSpeed)/acceleration),cruise=peak?Math.max(0,(length-(initialSpeed+peak)*ramp/2-(finalSpeed+peak)*decelerationTime/2)/peak):0;
 return {...geometry,start,length,acceleration,peak,ramp,cruise,decelerationTime,initialSpeed,finalSpeed,duration:(ramp+cruise+decelerationTime)*1000};
}

export function sampleRouteSegment(segment:RouteSegment,time:number):RouteMotionKey{
 const t=Math.max(0,Math.min(segment.duration,time-segment.start))/1000,{length,acceleration:a,peak,ramp,cruise}=segment,initial=segment.initialSpeed??0,final=segment.finalSpeed??0;
 let distance:number,speed:number;
 if(t<ramp){distance=initial*t+.5*a*t*t;speed=initial+a*t;}
 else if(t<ramp+cruise){distance=(initial+peak)*ramp/2+peak*(t-ramp);speed=peak;}
 else{const remaining=Math.max(0,segment.duration/1000-t);distance=length-final*remaining-.5*a*remaining*remaining;speed=final+a*remaining;}
 const point=routePointAtDistance(segment,Math.max(0,Math.min(length,distance)));
 return {time,x:point.x,y:point.y,vx:point.dx*speed/1000,vy:point.dy*speed/1000};
}

/** Recorded positions and velocities reconstruct the segment without cutting a spatial corner. */
export function routePointAt(keys:RouteMotionKey[],time:number):MovePoint{
 if(!keys.length)throw new Error('Route playback requires a recorded point');
 let low=0,high=keys.length-1;
 while(low<high){const middle=Math.ceil((low+high)/2);if(keys[middle].time<=time)low=middle;else high=middle-1;}
 const a=keys[low],b=keys[Math.min(low+1,keys.length-1)],duration=b.time-a.time;
 if(duration<=0||time<=a.time)return {x:a.x,y:a.y};
 const t=Math.max(0,Math.min(1,(time-a.time)/duration)),distance=Math.hypot(b.x-a.x,b.y-a.y);
 if(!distance)return {x:a.x,y:a.y};
 const dx=(b.x-a.x)/distance,dy=(b.y-a.y)/distance;
 // Project endpoint speeds onto this segment. A discontinuity is never rounded across its corner.
 const along=(key:RouteMotionKey)=>Math.max(0,Math.min(3*distance,(key.vx*dx+key.vy*dy)*duration));
 const m0=along(a),m1=along(b),s=Math.max(0,Math.min(distance,(-2*t*t*t+3*t*t)*distance+(t*t*t-2*t*t+t)*m0+(t*t*t-t*t)*m1));
 return {x:a.x+dx*s,y:a.y+dy*s};
}
