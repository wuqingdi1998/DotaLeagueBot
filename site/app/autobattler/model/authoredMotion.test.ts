import {expect,it} from 'vitest';
import {authoredMotion} from './authoredMotion';
import type {CombatEvent} from './combatPresentation';

const hit=(time:number):CombatEvent=>({time,actor:'sword',target:'target',kind:'damage',delivery:'attack',amount:20});
it('keeps four variants and exact impact ages stable through reverse seeks without mutating the record',()=>{
 const events=[600,2000,3400,4800].flatMap(time=>[{time:time-400,actor:'sword',target:'target',kind:'prepare',action:'attack',duration:400,amount:0} as CombatEvent,hit(time)]),before=JSON.stringify(events);
 for(const ordinal of [0,3,1,2,0])expect(authoredMotion(events,'iskra','sword',events[ordinal*2+1].time)).toMatchObject({kind:'attack',age:0,variant:ordinal,windup:400,recovery:380});
 expect(JSON.stringify(events)).toBe(before);
});
it('begins a new preparation during the previous recovery and obeys a recorded interruption',()=>{
 const events:CombatEvent[]=[{time:200,actor:'sword',target:'target',kind:'prepare',action:'attack',duration:400,amount:0},hit(600),{time:700,actor:'sword',target:'target',kind:'prepare',action:'basic',duration:400,amount:0},{time:900,actor:'sword',target:'target',kind:'interrupt',action:'basic',amount:0}];
 expect(authoredMotion(events,'iskra','sword',800)).toMatchObject({kind:'basic',age:-300});
 expect(authoredMotion(events,'iskra','sword',901).kind).not.toBe('basic');
 expect(authoredMotion(events,'iskra','sword',800,true)).toMatchObject({isStunned:true,key:''});
});
it('anchors a released staff gesture to release, while keeping its impact separate',()=>{
 const events:CombatEvent[]=[{time:200,actor:'staff',target:'target',kind:'prepare',action:'attack',duration:400,amount:0},{time:400,actor:'staff',target:'target',kind:'release',action:'attack',duration:200,amount:0},{...hit(600),actor:'staff'}];
 expect(authoredMotion(events,'ruta','staff',400)).toMatchObject({kind:'attack',age:0,windup:200,variant:0});
});
it('uses the same pre-release staff timing when preparation is cancelled before firing',()=>{
 const events:CombatEvent[]=[{time:200,actor:'staff',target:'target',kind:'prepare',action:'attack',duration:400,amount:0},{time:350,actor:'staff',target:'target',kind:'interrupt',action:'attack',amount:0}],before=JSON.stringify(events);
 expect(authoredMotion(events,'ruta','staff',300)).toMatchObject({kind:'attack',age:-100,windup:200,key:'attack:400'});
 expect(authoredMotion(events,'ruta','staff',351).kind).toBeUndefined();
 expect(events.some(event=>event.kind==='release')).toBe(false);expect(JSON.stringify(events)).toBe(before);
});
it('keeps the original preparation and recovery windows of historic recordings',()=>{
 const events=[hit(600)],before=JSON.stringify(events);
 expect(authoredMotion(events,'iskra','sword',300,false,14).kind).toBeUndefined();
 expect(authoredMotion(events,'iskra','sword',340,false,14)).toMatchObject({kind:'attack',age:-260,windup:260,recovery:340});
 expect(authoredMotion(events,'iskra','sword',950,false,14).kind).toBeUndefined();
 expect(authoredMotion(events,'iskra','sword',200,false,16)).toMatchObject({kind:'attack',age:-400,windup:400,recovery:380});
 expect(JSON.stringify(events)).toBe(before);
});
