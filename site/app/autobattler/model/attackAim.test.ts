import {expect,it} from 'vitest';
import {attackAim} from './attackAim';
it('aims at actual target elevation on both facing directions without extreme joint rotation',()=>{
 const source={x:100,y:100};
 expect(attackAim(source,{x:200,y:100})).toBe(0);
 expect(attackAim(source,{x:200,y:50})).toBeLessThan(0);
 expect(attackAim(source,{x:200,y:150})).toBeGreaterThan(0);
 expect(attackAim(source,{x:0,y:50})).toBe(attackAim(source,{x:200,y:50}));
 expect(attackAim(source,{x:100,y:1000})).toBe(.65);
 expect(attackAim(source,{x:100,y:-1000})).toBe(-.65);
});
