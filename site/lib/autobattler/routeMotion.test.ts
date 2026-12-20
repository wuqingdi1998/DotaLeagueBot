import {expect,it} from 'vitest';
import {planRouteSegment,routePointAt,sampleRouteSegment,recordedRoutePoint} from './routeMotion';

it('starts and stops at rest, keeps the validated corridor and never exceeds speed or acceleration',()=>{
 for(const length of [.1,5,50,250])for(const maxSpeed of [70,85,140]){
  const segment=planRouteSegment({x:450,y:100},{x:450+length*.6,y:100+length*.8},0,maxSpeed),start=sampleRouteSegment(segment,0),end=sampleRouteSegment(segment,segment.duration);
  expect(start).toMatchObject({x:450,y:100,vx:0,vy:0});expect(end.x).toBeCloseTo(segment.to.x,8);expect(end.y).toBeCloseTo(segment.to.y,8);expect(Math.hypot(end.vx,end.vy)).toBeLessThan(.000001);
  let previous=start;
  for(let time=1;time<segment.duration;time++){
   const point=sampleRouteSegment(segment,time),speed=Math.hypot(point.vx,point.vy);
   expect(speed).toBeLessThanOrEqual(maxSpeed/1000+.000001);
   expect(Math.hypot(point.vx-previous.vx,point.vy-previous.vy)).toBeLessThanOrEqual(segment.acceleration/1000000+.000001);
   expect(Math.abs((point.x-450)*.8-(point.y-100)*.6)).toBeLessThan(.000001);previous=point;
  }
 }
});

it('freezes a route at its accepted interruption and does not reuse a previous wave position',()=>{
 const segment={...planRouteSegment({x:430,y:100},{x:570,y:100},0,100),unit:'0-0',end:350};
 const accepted=sampleRouteSegment(segment,350),routes=[segment];
 expect(recordedRoutePoint(routes,'0-0',350)).toEqual({x:accepted.x,y:accepted.y});
 expect(recordedRoutePoint(routes,'0-0',2000)).toEqual({x:accepted.x,y:accepted.y});
 expect(recordedRoutePoint(routes,'0-0',2000,1500)).toBeUndefined();
 expect(recordedRoutePoint(routes,'other',350)).toBeUndefined();
});

it('replays a stopped corner on its recorded segments instead of cutting diagonally across it',()=>{
 const first=planRouteSegment({x:0,y:0},{x:80,y:0},0,100),second=planRouteSegment({x:80,y:0},{x:80,y:80},first.duration,100),keys=[];
 for(const segment of [first,second]){for(let t=segment.start;t<segment.start+segment.duration;t+=20)keys.push(sampleRouteSegment(segment,t));keys.push(sampleRouteSegment(segment,segment.start+segment.duration));}
 for(let time=0;time<second.start+second.duration;time+=3){const point=routePointAt(keys,time);if(time<first.duration)expect(point.y).toBe(0);else expect(point.x).toBe(80);}
 const h=.01,before=routePointAt(keys,first.duration-h),after=routePointAt(keys,first.duration+h);
 expect(Math.hypot(after.x-before.x,after.y-before.y)/(.02)).toBeLessThan(.00001);
});
