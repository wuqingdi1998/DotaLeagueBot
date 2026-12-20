import {expect,it} from 'vitest';
import {arenaSize,combatFigureSize} from './arenaSizing';
it('uses viewport pixels without preserving a stale orientation aspect',()=>{
 expect(arenaSize(390,600)).toEqual({width:390,height:600});expect(arenaSize(844,200)).toEqual({width:844,height:200});
 expect(arenaSize(0,0)).toEqual({width:1,height:1});
 expect(combatFigureSize(1920,950)/combatFigureSize(1366,600)).toBeCloseTo(1920/1366);
 expect(combatFigureSize(390,600)).toBe(70);expect(combatFigureSize(844,200)).toBe(60);
});
