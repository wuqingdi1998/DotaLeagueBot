import {expect,it} from 'vitest';
import {simulate} from '@/lib/autobattler/simulation';
import {starter} from '@/lib/autobattler/catalog';
import {formationPoint,projectFormation} from '@/lib/autobattler/formationGeometry';
import {combatLayout,combatScreenPoint} from './combatLayout';

it('compresses only the camera depth, preserves oblique triples and supports legacy recordings',()=>{
 for(const side of [0,1]){
  const points=[0,1,2].map(index=>combatScreenPoint(formationPoint(index,side),1366,592,10));
  const byX=[...points].sort((a,b)=>a.x-b.x);expect(byX[0].y).toBeGreaterThan(byX[1].y);expect(byX[1].y).toBeGreaterThan(byX[2].y);
 }
 const unit={x:315,y:142},old=projectFormation(unit,6),screen=combatScreenPoint(unit,1000,500,6);
 expect(screen).toEqual({x:old.x*10,y:old.y*5});
});

it('separates crowded living figures deterministically with bounded offsets and never edits recorded units',()=>{
 const units=simulate(starter,starter,42).frames[0].units.map(unit=>({...unit,x:500,y:250})),original=JSON.stringify(units),layout=combatLayout(units,1366,592,143,10);
 expect(combatLayout(units,1366,592,143,10)).toEqual(layout);expect(JSON.stringify(units)).toBe(original);
 const base=combatScreenPoint(units[0],1366,592,10);
 expect(new Set(Object.values(layout).map(point=>`${point.x}/${point.y}`)).size).toBeGreaterThan(1);
 for(const point of Object.values(layout)){expect(Math.abs(point.x-base.x)).toBeLessThanOrEqual(143*.4+.001);expect(Math.abs(point.y-base.y)).toBeLessThanOrEqual(143*.3+.001);}
});

it('never applies visual repulsion to version 11 recordings',()=>{
 const units=simulate(starter,starter,42).frames[0].units;
 expect(combatLayout(units,1366,592,143,11)).toEqual(Object.fromEntries(units.map(unit=>[unit.id,combatScreenPoint(unit,1366,592,11)])));
});
