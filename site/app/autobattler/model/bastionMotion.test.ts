import {expect,it} from 'vitest';
import {simulate} from '@/lib/autobattler/simulation';
import {starter} from '@/lib/autobattler/catalog';
import {bastionMotion,bastionIdle,bastionActionWeight,bastionAttackPhase} from './bastionMotion';
import {bastionClip} from './bastionClips';
import {createBastionGait,updateBastionGait,solveBastionLeg} from './bastionGait';
import type {CombatEvent} from './combatPresentation';

it('keeps old recordings on their original action windows and explicit recorded preparations',()=>{
 const events:CombatEvent[]=[{actor:'a',target:'b',time:600,kind:'damage',delivery:'attack',amount:10}];
 expect(bastionMotion(events,'a',250,false,14).attackAge).toBeUndefined();
 expect(bastionMotion(events,'a',250,false,16).attackAge).toBe(-350);
 expect(bastionMotion(events,'a',950,false,14).attackAge).toBeUndefined();
 const old=bastionMotion(events,'a',600,false,14),modern=bastionMotion(events,'a',600,false,16);
 expect(bastionAttackPhase(old)).toBe(bastionAttackPhase(modern));expect(bastionActionWeight(old,'attack')).toBe(1);
 const recorded:CombatEvent[]=[{actor:'a',target:'b',time:0,kind:'prepare',action:'basic',duration:800,amount:0},{actor:'a',target:'b',time:800,kind:'basic',amount:0}];
 expect(bastionMotion(recorded,'a',200,false,14)).toMatchObject({basicAge:-600,legacyTiming:{windup:800}});
});

it('plants stance feet in world coordinates at different speeds, scales and diagonal directions',()=>{
 for(const speed of [.6,1,1.5])for(const facing of [-1,1])for(const slope of [-.15,0,.15]){
  const gait=createBastionGait();let previous:ReturnType<typeof updateBastionGait>|undefined,locked=0,lifted=0;
  for(let time=0;time<4000;time+=16){
   const feet=updateBastionGait(gait,{x:500+time*.07*speed*facing,y:250+time*.07*speed*slope,scale:1.2,facing},time,true);
   feet.forEach((foot,index)=>{if(foot.isPlanted&&previous?.[index].isPlanted){expect(foot.world.x).toBeCloseTo(previous[index].world.x,8);expect(foot.world.y).toBeCloseTo(previous[index].world.y,8);locked++;}else lifted++;});previous=feet;
  }
  expect(locked).toBeGreaterThan(100);expect(lifted).toBeGreaterThan(50);
 }
});
it('settles a final step and preserves fixed leg lengths with ankle compensation',()=>{
 const gait=createBastionGait();let feet;
 for(let time=0;time<2500;time+=16)feet=updateBastionGait(gait,{x:Math.min(time,1000)*.08,y:200,scale:1,facing:1},time,time<1000);
 expect(feet?.map(foot=>foot.x)).toEqual(expect.arrayContaining([expect.closeTo(-11,3),expect.closeTo(11,3)]));
 for(const x of [-15,0,15]){const pose=solveBastionLeg(x,39),upper=pose.hip+Math.PI/2,lower=upper+pose.knee;expect(Math.cos(upper)*22+Math.cos(lower)*22).toBeCloseTo(x,6);expect(Math.sin(upper)*22+Math.sin(lower)*22).toBeCloseTo(39,6);expect(pose.hip+pose.knee+pose.ankle).toBeCloseTo(0,6);}
});
it('cycles four attacks from recorded events identically during replay, reverse seeking and speed changes',()=>{
 const battle=simulate(starter,starter,42,.75),id=battle.frames[0].units[0].id,attacks=battle.events.filter(event=>event.actor===id&&event.kind==='damage'&&event.delivery==='attack');
 expect(attacks.length).toBeGreaterThanOrEqual(4);const original=JSON.stringify(battle.events);
 for(const [index,event] of attacks.entries())expect(bastionMotion(battle.events,id,event.time).variant).toBe(index%4);
 for(const event of [...attacks].reverse())expect(bastionMotion(battle.events,id,event.time).variant).toBe(attacks.indexOf(event)%4);
 expect(JSON.stringify(battle.events)).toBe(original);
});
it('has four full clips that return to the same stance, two unsynchronized idle gestures and distinct shield actions',()=>{
 const base=bastionMotion([],'0-0',0),windups=[];
 for(let variant=0;variant<4;variant++){
  const start=bastionClip({...base,variant,attackAge:-420},0,false),end=bastionClip({...base,variant,attackAge:380},0,false);
  for(const key of ['pelvisX','pelvisY','chest','shoulder','elbow','blade'] as const)expect(end[key]).toBeCloseTo(start[key],6);
  windups.push(JSON.stringify(bastionClip({...base,variant,attackAge:-80},0,false)));
 }
 expect(new Set(windups).size).toBe(4);
 const gestures=new Set<number>();let differed=false;
 for(let time=0;time<60000;time+=100){const a=bastionIdle(time,base.seed),b=bastionIdle(time,bastionMotion([],'1-0',0).seed);if(a.weight>.5)gestures.add(a.kind);if(Math.abs(a.weight-b.weight)>.3)differed=true;}
 expect([...gestures].sort()).toEqual([0,1]);expect(differed).toBe(true);
 const basic=bastionClip({...base,basicAge:0},0,false),ultimate=bastionClip({...base,ultimateAge:0},0,false);expect(basic.guardElbow).not.toBe(ultimate.guardElbow);expect(ultimate.pelvisY).toBeGreaterThan(basic.pelvisY);
 const stunned=bastionMotion([{time:500,actor:'0-0',target:'1-0',kind:'damage',amount:10,delivery:'attack'}],'0-0',500,true);expect(stunned.attackAge).toBeUndefined();
});

it('retains planted world anchors when facing changes during a turn',()=>{
 const gait=createBastionGait(),before=updateBastionGait(gait,{x:100,y:200,scale:1,facing:1},0,false);
 const turned=updateBastionGait(gait,{x:100,y:200,scale:1,facing:-1,widthScale:.7},16,false);
 expect(turned.map(foot=>foot.world)).toEqual(before.map(foot=>foot.world));
 for(const foot of turned)expect(100+foot.x*-.7).toBeCloseTo(foot.world.x,8);
});

it('holds the sword point upward in all ready stances and avoids wrist inversion in the four cuts',()=>{
 const base=bastionMotion([],'0-0',0);
 for(let time=0;time<60000;time+=100)for(const patch of [{},{basicAge:0},{ultimateAge:0},{isStunned:true}]){
  const pose=bastionClip({...base,...patch},time,false);expect(Math.cos(pose.blade)).toBeGreaterThan(.4);expect(Math.sin(pose.blade)).toBeGreaterThan(0);
 }
 for(let variant=0;variant<4;variant++)for(let age=-400;age<=380;age+=10){
  const pose=bastionClip({...base,variant,attackAge:age},0,false),wrist=pose.blade-pose.chest-pose.shoulder-pose.elbow;
  expect(Math.abs(wrist)).toBeLessThan(1.8);
 }
});
