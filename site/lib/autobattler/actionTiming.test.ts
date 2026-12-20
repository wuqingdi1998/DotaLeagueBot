import {expect,it} from 'vitest';
import {simulate} from './simulation';
import {starter} from './catalog';

it('records preparation before damage and holds the actor through the wind-up',()=>{
 const battle=simulate(starter,starter,42,.8);expect(battle.version).toBe(17);
 const attacks=battle.events.filter(event=>event.kind==='damage'&&event.delivery==='attack');expect(attacks.length).toBeGreaterThan(5);
 for(const hit of attacks){
  const prepare=battle.events.find(event=>event.kind==='prepare'&&event.action==='attack'&&event.actor===hit.actor&&event.time+(event.duration??0)===hit.time)!;expect(prepare).toBeDefined();expect(prepare.duration).toBe(400);
  const poses=battle.frames.filter(frame=>frame.time>=prepare.time&&frame.time<=hit.time).map(frame=>frame.units.find(unit=>unit.id===hit.actor)!);
  for(const pose of poses){expect(pose.x).toBeCloseTo(poses[0].x,6);expect(pose.y).toBeCloseTo(poses[0].y,6);}
 }
 for(const cast of battle.events.filter(event=>event.kind==='basic'||event.kind==='skill'))expect(battle.events.some(event=>event.kind==='prepare'&&event.action===cast.kind&&event.actor===cast.actor&&event.time+(event.duration??0)===cast.time)).toBe(true);
});

it('interrupts a preparation without applying its scheduled strike',()=>{
 const battles=[42,71,2026].map(seed=>simulate(starter,starter,seed,.2)),interruptions=battles.flatMap(battle=>battle.events.filter(event=>event.kind==='interrupt').map(event=>({event,battle})));
 expect(interruptions.length).toBeGreaterThan(0);
 for(const {event,battle}of interruptions){const prepare=battle.events.findLast(other=>other.actor===event.actor&&other.kind==='prepare'&&other.time<=event.time)!;expect(prepare).toBeDefined();expect(battle.events.some(other=>other.actor===event.actor&&other.kind==='damage'&&other.delivery==='attack'&&other.time===prepare.time+(prepare.duration??0))).toBe(false);}
});
