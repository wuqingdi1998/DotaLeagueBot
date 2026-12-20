import {expect,it} from 'vitest';
import {createActionSources} from './actionSources';
import type {CombatEvent} from './combatPresentation';

const release:CombatEvent={actor:'caster',target:'target',time:400,kind:'release',action:'attack',duration:200,amount:0};
const units=[{id:'caster',hero:'ruta'}];
it('keeps the release origin when the staff recovers, effects are hidden, and the viewport changes',()=>{
 const sources=createActionSources();sources.track([release],units,400,{caster:{x:0,y:0,tip:{x:10,y:20}}});
 sources.track([release],units,500,{caster:{x:0,y:0,tip:{x:80,y:90}}});expect(sources.get(release)).toEqual({x:10,y:20});
 const saved=sources.save(),resized=createActionSources();resized.restore(saved,p=>({x:p.x*2+3,y:p.y*2-5}));
 resized.track([release],units,550,{caster:{x:0,y:0,tip:{x:800,y:900}}});expect(resized.get(release)).toEqual({x:23,y:35});
 saved[0].point.x=999;expect(sources.get(release)).toEqual({x:10,y:20});
});
it('does not invent a projectile when preparation is cancelled before release',()=>{
 const events:CombatEvent[]=[{...release,time:200,kind:'prepare',duration:400},{...release,time:350,kind:'interrupt'}],sources=createActionSources();
 sources.track(events,units,350,{caster:{x:0,y:0,tip:{x:10,y:20}}});expect(sources.save()).toEqual([]);
});
it('records a staff-based ground cast separately and expires old sources',()=>{
 const cast:CombatEvent={...release,kind:'basic',time:800},sources=createActionSources();sources.track([cast],units,800,{caster:{x:0,y:0,tip:{x:30,y:40}}});
 expect(sources.get(cast)).toEqual({x:30,y:40});sources.track([cast],units,1801,{});expect(sources.save()).toEqual([]);
});
it('starts a shield ward at the actual off-hand shield rather than the spear tip',()=>{
 const cast:CombatEvent={...release,kind:'skill',time:800},sources=createActionSources(),units=[{id:'caster',hero:'orion'}];
 sources.track([cast],units,800,{caster:{x:0,y:0,tip:{x:130,y:50},shield:{x:20,y:70}}});
 sources.track([cast],units,850,{caster:{x:0,y:0,tip:{x:150,y:40},shield:{x:30,y:80}}});expect(sources.get(cast)).toEqual({x:20,y:70});
});
it('preserves both released dagger sources independently through recovery and resize',()=>{
 const cast:CombatEvent={...release,kind:'skill',time:800},sources=createActionSources(),units=[{id:'caster',hero:'selena'}];
 const blades=[{x:50,y:30},{x:65,y:70}];sources.track([cast],units,800,{caster:{x:0,y:0,blades}});
 blades[0].x=999;sources.track([cast],units,850,{caster:{x:0,y:0,blades:[{x:100,y:90},{x:110,y:95}]}});
 expect(sources.getPoints(cast)).toEqual([{x:50,y:30},{x:65,y:70}]);
 const saved=sources.save(),resized=createActionSources();resized.restore(saved,p=>({x:p.x*2,y:p.y*2}));saved[0].points![0].x=1000;
 expect(resized.getPoints(cast)).toEqual([{x:100,y:60},{x:130,y:140}]);
 expect(sources.getPoints(cast)).toEqual([{x:50,y:30},{x:65,y:70}]);
});
