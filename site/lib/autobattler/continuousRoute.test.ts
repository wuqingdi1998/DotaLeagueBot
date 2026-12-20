import {expect,it} from 'vitest';
import {continuousRoute} from './continuousRoute';
import {movementPath,segmentIsFree} from './movementPath';
import {sampleRouteSegment,recordedRoutePoint} from './routeMotion';

it('passes a safe corner without stopping or changing velocity at segment joins',()=>{
 const route=continuousRoute({x:430,y:100},[{x:500,y:100},{x:500,y:200}],0,80,[]);
 expect(route.some(segment=>segment.control)).toBe(true);
 for(let i=1;i<route.length;i++){
  const previous=route[i-1],a=sampleRouteSegment(previous,previous.start+previous.duration),b=sampleRouteSegment(route[i],route[i].start);
  expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThan(.000001);
  expect(Math.hypot(a.vx-b.vx,a.vy-b.vy)).toBeLessThan(.000001);
  expect(Math.hypot(a.vx,a.vy)).toBeGreaterThan(.001);
 }
 let previous=sampleRouteSegment(route[0],0);
 for(const segment of route)for(let time=segment.start+1;time<segment.start+segment.duration;time++){
  const point=sampleRouteSegment(segment,time);expect(Math.hypot(point.vx,point.vy)).toBeLessThanOrEqual(.080001);
  const dt=point.time-previous.time;if(dt>0)expect(Math.hypot(point.vx-previous.vx,point.vy-previous.vy)/dt).toBeLessThan(.000245);
  previous=point;
 }
 const last=route.at(-1)!,end=sampleRouteSegment(last,last.start+last.duration);expect(end).toMatchObject({x:500,y:200,vx:0,vy:0});
});
it('validates rounded corners against the obstacle and replays only accepted portions',()=>{
 const from={x:430,y:250},goal={x:570,y:250},obstacles=[{x:500,y:250,radius:35}],path=movementPath(from,goal,obstacles),route=continuousRoute(from,path,0,85,obstacles);
 let previous=from;
 for(const segment of route)for(let time=segment.start;time<=segment.start+segment.duration;time+=1){const point=sampleRouteSegment(segment,time);expect(segmentIsFree(previous,point,obstacles)).toBe(true);previous=point;}
 const first=route[0],end=first.start+first.duration*.5,recorded={...first,unit:'a',end},accepted=sampleRouteSegment(recorded,end);
 expect(recordedRoutePoint([recorded],'a',end+1000)).toEqual({x:accepted.x,y:accepted.y});
});
