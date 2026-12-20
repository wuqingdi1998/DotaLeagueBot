import {expect,it} from 'vitest';
import {simulate} from './simulation';
import {starter} from './catalog';
import {actorAction} from '../../app/autobattler/model/combatPresentation';

it('releases one staff projectile before its one recorded hit and peaks the gesture at release',()=>{
 const battle=simulate(starter,starter,42),releases=battle.events.filter(event=>event.kind==='release');expect(releases.length).toBeGreaterThan(5);
 for(const event of releases){
  expect(event.duration).toBe(200);
  expect(battle.events.some(prepare=>prepare.kind==='prepare'&&prepare.actor===event.actor&&prepare.time+200===event.time)).toBe(true);
  const hits=battle.events.filter(hit=>hit.actor===event.actor&&hit.target===event.target&&hit.kind==='damage'&&hit.delivery==='attack'&&hit.time===event.time+200);expect(hits.length).toBeLessThanOrEqual(1);
  expect(actorAction(battle.events,event.actor,event.time).attack).toBeCloseTo(1);
 }
});

it('lets a released projectile land after its caster dies, but cancels preparations on death',()=>{
 const team=Array<string>(5).fill('ruta'),survivors=simulate(team,team,2).frames[0].units.map(unit=>({...unit,hp:1}));
 const battle=simulate(team,team,2,1,{}, {},survivors),release=battle.events.find(event=>event.kind==='release'&&event.actor==='0-2'&&event.time===500)!;expect(release).toBeDefined();
 expect(battle.events.some(event=>event.target===release.actor&&event.kind==='damage'&&event.health===0&&event.time>=release.time&&event.time<release.time+200)).toBe(true);
 expect(battle.events.filter(event=>event.actor===release.actor&&event.kind==='damage'&&event.delivery==='attack'&&event.time===700)).toHaveLength(1);
 for(const event of battle.events.filter(event=>event.kind==='interrupt')){const prepare=battle.events.findLast(other=>other.actor===event.actor&&other.kind==='prepare'&&other.time<=event.time)!;expect(battle.events.some(other=>other.kind==='release'&&other.actor===event.actor&&other.time>event.time&&other.time<prepare.time+400)).toBe(false);}
 expect(simulate(team,team,2,1,{}, {},survivors)).toEqual(battle);
});
