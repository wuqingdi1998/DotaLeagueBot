import {expect,it} from 'vitest';
import {simulate} from '@/lib/autobattler/simulation';
import {starter} from '@/lib/autobattler/catalog';
import {bodyRadius} from '@/lib/autobattler/combatMovement';
import {battleFrame} from './combatPresentation';

it('plays accepted routes through authoritative snapshots and keeps bodies separated between snapshots',()=>{
 const battle=simulate(starter,starter,42,.8),original=JSON.stringify(battle);
 expect(battle.routes?.length).toBeGreaterThan(0);
 for(const frame of battle.frames.slice(0,30)){
  const playback=battleFrame(battle,frame.time);
  frame.units.forEach((unit,index)=>{expect(playback.units[index].x).toBeCloseTo(unit.x,6);expect(playback.units[index].y).toBeCloseTo(unit.y,6);});
 }
 for(let time=0;time<4000;time+=10){
  const units=battleFrame(battle,time).units;
  for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++)if(units[i].hp>0&&units[j].hp>0){
   expect(Math.hypot(units[i].x-units[j].x,units[i].y-units[j].y)).toBeGreaterThanOrEqual(bodyRadius(units[i])+bodyRadius(units[j])+1.98);
  }
 }
 const legacy={...battle,version:15},a=battle.frames[0],b=battle.frames[1],half=battleFrame(legacy,100);
 expect(half.units[0].x).toBe((a.units[0].x+b.units[0].x)/2);
 expect(half.units[0].y).toBe((a.units[0].y+b.units[0].y)/2);
 expect(JSON.stringify(battle)).toBe(original);
});
