import {expect,it} from 'vitest';
import {combatNumbers,placeCombatNumber,type ScreenRect} from './combatNumbers';
it('combines simultaneous healing without mixing recipients, time or poison damage',()=>{
 const events=[{time:100,actor:'a',target:'b',kind:'heal',amount:20},{time:100,actor:'a',target:'b',kind:'heal',amount:30},{time:100,actor:'a',target:'b',kind:'heal',amount:0},{time:100,actor:'a',target:'c',kind:'heal',amount:10},{time:200,actor:'a',target:'b',kind:'heal',amount:5},{time:100,actor:'a',target:'b',kind:'damage',amount:7,delivery:'dot' as const}];
 const original=JSON.stringify(events),numbers=combatNumbers(events);
 expect(numbers).toHaveLength(4);expect(numbers[0].amount).toBe(50);expect(numbers[3].kind).toBe('poison');expect(JSON.stringify(events)).toBe(original);
});
it('keeps a crowded burst inside the arena and away from existing labels',()=>{
 const occupied:ScreenRect[]=[{x:120,y:210,width:60,height:70}],viewport={x:8,y:120,width:344,height:480};
 for(let i=0;i<12;i++){
  const point=placeCombatNumber(150,230,40,20,viewport,occupied),rect={x:point.x-20,y:point.y-10,width:40,height:20};
  expect(rect.x).toBeGreaterThanOrEqual(viewport.x);expect(rect.x+40).toBeLessThanOrEqual(352);expect(rect.y).toBeGreaterThanOrEqual(120);
  expect(occupied.some(b=>rect.x<b.x+b.width&&rect.x+40>b.x&&rect.y<b.y+b.height&&rect.y+20>b.y)).toBe(false);occupied.push(rect);
 }
});

it('separates absorbed damage from health loss and retains old full-block records',()=>{
 const events=[{time:100,actor:'a',target:'b',kind:'damage',amount:20,absorbed:35},{time:200,actor:'a',target:'b',kind:'damage',amount:0,absorbed:40},{time:300,actor:'a',target:'b',kind:'damage',amount:0}];
 expect(combatNumbers(events)).toEqual([{target:'b',time:100,kind:'blocked',amount:35},{target:'b',time:100,kind:'damage',amount:20},{target:'b',time:200,kind:'blocked',amount:40},{target:'b',time:300,kind:'blocked',amount:0}]);
});
