import {expect,it} from 'vitest';
import {simulate} from './simulation';
import {starter,heroById} from './catalog';
import {bodyRadius,createCombatMovement} from './combatMovement';
import {movementPath,pointDistance,segmentIsFree} from './movementPath';
import {sampleRouteSegment} from './routeMotion';

it('routes around an occupied body without moving it and refuses a sealed passage',()=>{
 const obstacle={x:500,y:250,radius:35},start={x:430,y:250},goal={x:570,y:250},path=movementPath(start,goal,[obstacle]);
 expect(path.length).toBeGreaterThan(1);let previous=start;
 for(const next of path){expect(segmentIsFree(previous,next,[obstacle])).toBe(true);previous=next;}
 expect(obstacle).toEqual({x:500,y:250,radius:35});
 expect(movementPath({x:500,y:100},{x:500,y:400},[{x:440,y:250,radius:40},{x:500,y:250,radius:40},{x:560,y:250,radius:40}])).toEqual([]);
});

it('finds a narrow valid corridor instead of repeatedly treating it as a sealed wall',()=>{
 const start={x:500,y:100},goal={x:500,y:400},wall=[{x:415,y:250,radius:20},{x:467.5,y:250,radius:35},{x:542.5,y:250,radius:35},{x:585,y:250,radius:20}];
 expect(segmentIsFree(start,goal,wall)).toBe(false);
 const path=movementPath(start,goal,wall);expect(path.length).toBeGreaterThan(0);
 let previous=start;for(const point of path){expect(segmentIsFree(previous,point,wall)).toBe(true);previous=point;}
 expect(path.at(-1)).toEqual(goal);
});

it('reserves distinct places for five melee attackers at one target and never pushes neighbours',()=>{
 const bases=simulate(starter,starter,42).frames[0].units,allies=bases.filter(unit=>unit.side===0).map((unit,index)=>({...unit,hero:index===2?'iskra':unit.hero,x:420+index*40,y:390+(2-Math.abs(index-2))*10})),target={...bases[5],x:500,y:250},units=[...allies,target],movement=createCombatMovement();
 const targets=new Map(allies.map(unit=>[unit.id,target]));
 for(let time=100;time<=20000;time+=100){
  movement.step(units,targets,time);
  expect(target.x).toBe(500);expect(target.y).toBe(250);
  for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++)expect(pointDistance(units[i],units[j])).toBeGreaterThanOrEqual(bodyRadius(units[i])+bodyRadius(units[j])+1.99);
 }
 const reservations=movement.inspect();expect(reservations).toHaveLength(5);expect(new Set(reservations.map(r=>`${r.goal.x},${r.goal.y}`)).size).toBe(5);
 expect(allies.filter(unit=>movement.canAttack(unit,target))).toHaveLength(5);
 const still=structuredClone(allies);movement.step(units,targets,20100);expect(allies).toEqual(still);
});

it('keeps ranged units at their existing free firing positions and holds an attacking unit still',()=>{
 const units=simulate(starter,starter,42).frames[0].units,unit=units.find(u=>u.hero==='ruta'&&u.side===0)!,target=units.find(u=>u.side===1)!;
 const movement=createCombatMovement(),targets=new Map([[unit.id,target]]),before={x:unit.x,y:unit.y};movement.step(units,targets,100);expect({x:unit.x,y:unit.y}).toEqual(before);
 movement.lock(unit,100,650);target.y-=80;movement.step(units,targets,500);expect({x:unit.x,y:unit.y}).toEqual(before);
});

it('records collision-free deterministic movement and releases targets between waves',()=>{
 const battle=simulate(starter,starter,71);expect(battle.version).toBe(17);expect(battle).toEqual(simulate(starter,starter,71));
 for(const frame of battle.frames)for(let i=0;i<frame.units.length;i++)for(let j=i+1;j<frame.units.length;j++){
  const a=frame.units[i],b=frame.units[j];if(a.hp<=0||b.hp<=0)continue;
  expect(pointDistance(a,b)).toBeGreaterThanOrEqual(bodyRadius(a)+bodyRadius(b)+1.99);
 }
 for(let index=1;index<battle.frames.length;index++){
  const previous=battle.frames[index-1],current=battle.frames[index];
  for(const unit of current.units){const before=previous.units.find(other=>other.id===unit.id)!;expect(pointDistance(unit,before)).toBeLessThanOrEqual((current.time-previous.time)/1000*heroById[unit.hero].movement+.001);}
 }
});
it('records moving joins on actual curved approaches instead of restarting at each waypoint',()=>{
 const battle=simulate(['bastion','iskra','orion','selena','ruta'],['orion','bastion','selena','iskra','ruta'],2026),routes=battle.routes!;
 expect(routes.some(segment=>segment.control)).toBe(true);let joins=0;
 for(const next of routes){
  if(!next.initialSpeed)continue;
  const previous=routes.findLast(segment=>segment.unit===next.unit&&Math.abs(segment.end-next.start)<.000001&&Math.abs(segment.end-segment.start-segment.duration)<.000001);
  expect(previous).toBeDefined();const a=sampleRouteSegment(previous!,previous!.end),b=sampleRouteSegment(next,next.start);
  expect(Math.hypot(a.vx-b.vx,a.vy-b.vy)).toBeLessThan(.000001);joins++;
 }
 expect(joins).toBeGreaterThan(5);
});

it('lets crossing allies go around each other and releases a dead target reservation',()=>{
 const bases=simulate(starter,starter,42).frames[0].units;
 const a={...bases[0],x:500,y:180},b={...bases[1],x:500,y:320},lower={...bases[5],x:500,y:420},upper={...bases[6],x:500,y:80},units=[a,b,lower,upper],movement=createCombatMovement(),targets=new Map([[a.id,lower],[b.id,upper]]);
 for(let time=100;time<=15000;time+=100){movement.step(units,targets,time);expect(pointDistance(a,b)).toBeGreaterThanOrEqual(bodyRadius(a)+bodyRadius(b)+1.99);}
 expect(movement.canAttack(a,lower)).toBe(true);expect(movement.canAttack(b,upper)).toBe(true);
 lower.hp=0;targets.set(a.id,upper);movement.step(units,targets,15100);expect(movement.inspect().every(state=>state.target!==lower.id)).toBe(true);
});

it('distributes opening melee engagements and retains a reciprocal opponent until death',()=>{
 const units=simulate(starter,starter,71).frames[0].units,movement=createCombatMovement(),targets=new Map(units.map(unit=>[unit.id,movement.target(unit,units)]));
 for(const side of [0,1]){const melee=units.filter(unit=>unit.side===side&&unit.hero!=='ruta');expect(new Set(melee.map(unit=>targets.get(unit.id)?.id)).size).toBe(4);}
 const unit=units.find(unit=>unit.hero==='bastion'&&unit.side===0)!,target=targets.get(unit.id)!;expect(target).toBeDefined();expect(movement.target(target,units)?.id).toBe(unit.id);
 unit.hp=1;expect(movement.target(unit,units)?.id).toBe(target.id);
 target.hp=0;expect(movement.target(unit,units)?.id).not.toBe(target.id);
});
