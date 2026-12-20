import {expect,it} from 'vitest';
import {attackPose,battleFrame,wavePresentation,actorAction,spreadPortraitFormation,marchingFormation} from './combatPresentation';
import {simulateCampaign} from '@/lib/autobattler/campaign';
import {starter} from '@/lib/autobattler/catalog';

it('peaks at impact, winds up before it and returns to rest without depending on playback speed',()=>{
 for(const isCast of [false,true]){
  expect(attackPose(2000,2000,isCast)).toBe(1);
  expect(attackPose(1850,2000,isCast)).toBeLessThan(0);
  expect(attackPose(1000,2000,isCast)).toBe(0);
  expect(attackPose(3000,2000,isCast)).toBe(0);
  expect(attackPose(1999.99,2000,isCast)).toBeCloseTo(1,5);
  expect(attackPose(2000.01,2000,isCast)).toBeCloseTo(1,5);
 }
});
it('changes health on the damage event rather than the next 200ms snapshot',()=>{
 const battle=simulateCampaign(starter,starter,42,.2);
 const event=battle.events.find(event=>event.kind==='damage'&&event.amount>0&&event.time%200!==0)!;
 const before=battleFrame(battle,event.time-.01).units.find(unit=>unit.id===event.target)!;
 const after=battleFrame(battle,event.time).units.find(unit=>unit.id===event.target)!;
 expect(before.hp).toBeGreaterThan(after.hp);expect(after.hp).toBe(event.health);
 expect(actorAction(battle.events,event.actor,event.time).attack).toBe(1);
});
it('keeps the same authoritative survivors while presenting the march and final boss',()=>{
 const battle=simulateCampaign(starter,starter,42,.2),original=JSON.stringify(battle);
 const middle=(battle.waves![0].end+battle.waves![1].start)/2;
 expect(wavePresentation(battle,middle)).toMatchObject({index:0,isMarching:true,isBoss:false});
 const end=wavePresentation(battle,battle.waves![2].start);
 expect(end).toMatchObject({index:2,isBoss:true,isMarching:false,count:3});
 expect(end.bossId).toBeUndefined();
 const legacy=wavePresentation({...battle,version:8},battle.waves![2].start);
 expect(battle.frames[0].units.find(unit=>unit.id===legacy.bossId)?.side).toBe(1);
 for(let time=0;time<battle.duration;time+=31){const frame=battleFrame(battle,time);spreadPortraitFormation(frame.units,540,800);wavePresentation(battle,time);marchingFormation(frame.units,.5,battle.version);}
 expect(JSON.stringify(battle)).toBe(original);
});
it('shows second-wave shields for their actual duration on the global replay clock',()=>{
 const battle=simulateCampaign(starter,starter,42,.2),start=battle.waves![1].start;
 const frame=battle.frames.find(frame=>frame.time>=start&&frame.time<battle.waves![1].end&&frame.units.some(unit=>unit.shield>0&&unit.shieldUntil>frame.time-start))!;
 expect(frame).toBeDefined();
 const unit=frame.units.find(unit=>unit.shield>0&&unit.shieldUntil>frame.time-start)!;
 const displayed=battleFrame(battle,frame.time).units.find(other=>other.id===unit.id)!;
 expect(displayed.shieldUntil).toBe(unit.shieldUntil+start);
 expect(displayed.shieldUntil).toBeGreaterThan(frame.time);
});

it('shows shields and poison at the recorded instant, including the next wave',()=>{
 const battle=simulateCampaign(starter,starter,42,.2),original=JSON.stringify(battle);
 for(const kind of ['shield','poison']){
  const fight=kind==='poison'?simulateCampaign([...starter.slice(0,4),'lira'],starter,42,1):battle;
  const event=fight.events.find(e=>e.kind===kind&&e.duration)!;
  expect(event).toBeDefined();
  const target=battleFrame(fight,event.time).units.find(unit=>unit.id===event.target)!;
  expect(kind==='shield'?target.shieldUntil:target.poisonUntil).toBe(event.time+event.duration!);
  if(kind==='shield')expect(target.shield).toBe(event.amount);
 }
 const second=battle.events.find(e=>e.kind==='shield'&&e.time>=battle.waves![1].start)!;
 expect(second).toBeDefined();
 const target=battleFrame(battle,second.time).units.find(unit=>unit.id===second.target)!;
 expect(target.shieldUntil).toBe(second.time+second.duration!);
 const damage=battle.events.find(e=>e.kind==='damage'&&e.shield!==undefined&&e.time%200!==0)!;
 const last=battle.events.findLast(e=>e.target===damage.target&&e.time===damage.time&&e.shield!==undefined)!;
 expect(battleFrame(battle,damage.time).units.find(u=>u.id===damage.target)!.shield).toBe(last.shield);
 expect(JSON.stringify(battle)).toBe(original);
});

it('expires a shield between recorded frames and preserves the old health-only event format',()=>{
 const base=simulateCampaign(starter,starter,42,.2),unit=structuredClone(base.frames[0].units[0]);
 unit.effectDurations={shield:900};
 const battle={...base,frames:[{time:0,units:[unit]},{time:200,units:[{...unit}]}],events:[{time:100,actor:unit.id,target:unit.id,kind:'shield',amount:125,duration:50}]};
 const original=JSON.stringify(battle);
 expect(battleFrame(battle,99).units[0].shield).toBe(0);
 expect(battleFrame(battle,100).units[0].shield).toBe(125);
 expect(battleFrame(battle,150).units[0].shield).toBe(0);
 expect(JSON.stringify(battle)).toBe(original);
 const legacy={...battle,version:6,events:[{time:100,actor:unit.id,target:unit.id,kind:'damage',amount:20,health:unit.hp-20}]};
 expect(battleFrame(legacy,100).units[0].hp).toBe(unit.hp-20);
});

it('aims the current impact at its own victim during recovery from an earlier skill',()=>{
 const events=[{time:100,actor:'a',target:'a',kind:'basic',amount:0},{time:100,actor:'a',target:'previous',kind:'damage',amount:10,delivery:'skill' as const},{time:500,actor:'a',target:'current',kind:'damage',amount:10,delivery:'attack' as const}];
 expect(actorAction(events,'a',100).targetId).toBe('previous');expect(actorAction(events,'a',500).targetId).toBe('current');
});
