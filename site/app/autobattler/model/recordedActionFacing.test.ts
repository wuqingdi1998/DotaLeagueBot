import {expect,it} from 'vitest';
import {recordedActionFacing} from './recordedActionFacing';
import {lastEnemyShowcase} from './combatShowcase';
import {stageCamera} from './stageCamera';
import {battleFrame} from './combatPresentation';

it('anticipates the opponent crossing behind Selena during the recorded preparation',()=>{
 const battle=lastEnemyShowcase(),camera=stageCamera(1920,940,1,battle.version),event={actor:'0-8',target:'1-0',time:11200};
 const originals=battle.frames[0].units;
 battle.frames=[{time:10800,units:originals.map(unit=>({...unit,x:unit.id===event.actor?500:520,y:250}))},{time:11200,units:originals.map(unit=>({...unit,x:unit.id===event.actor?500:480,y:250}))}];battle.routes=[];
 const initial=battleFrame(battle,event.time-400).units,source=initial.find(unit=>unit.id===event.actor)!,target=initial.find(unit=>unit.id===event.target)!;
 expect(camera.worldPoint(target).x).toBeGreaterThan(camera.worldPoint(source).x);
 const planned=recordedActionFacing(battle,event.actor,event.target,event.time)!;
 expect(camera.worldPoint(planned.target).x).toBeLessThan(camera.worldPoint(planned.source).x);
 expect(recordedActionFacing(battle,event.actor,event.target,event.time)).toEqual(planned);
});
