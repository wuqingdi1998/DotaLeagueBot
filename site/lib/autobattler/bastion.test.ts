import {expect,it} from 'vitest';
import {simulate} from './simulation';
import {simulateCampaign} from './campaign';
import {heroById,starter} from './catalog';
import {heroStats,heroAbilities} from './abilities';
import {newProfile,levelUp} from './progression';
it('keeps Bastion a personal defensive tank with a real paid stat increase and two shield targets',()=>{
 const hero=heroById.bastion,before=heroStats(hero),profile=newProfile();
 expect(before.defense).toBe(Math.round(hero.defense*1.15));expect(heroAbilities(hero)[2].type).toBe('Пассивка');
 levelUp(profile,'bastion');const after=heroStats(hero,2);expect(after.hp).toBeGreaterThan(before.hp);expect(profile.experience).toBe(260);
 const battle=simulate(starter,starter,42),id=battle.frames[0].units.find(unit=>unit.hero==='bastion'&&unit.side===0)!.id;
 const ultimate=battle.events.find(event=>event.actor===id&&event.kind==='skill')!;expect(ultimate).toBeDefined();
 const shields=battle.events.filter(event=>event.actor===id&&event.time===ultimate.time&&event.kind==='shield');expect(shields).toHaveLength(2);expect(shields.every(event=>event.duration===5000&&event.amount===600)).toBe(true);
 const absorbed=battle.events.filter(event=>event.kind==='damage'&&(event.absorbed??0)>0);expect(absorbed.length).toBeGreaterThan(0);expect(absorbed.every(event=>Number.isFinite(event.absorbed)&&event.absorbed!>0)).toBe(true);
});
it('allows last stand once per wave while preserving death and recorded health',()=>{
 const battle=simulateCampaign(starter,starter,2026,.9),id=battle.frames[0].units.find(unit=>unit.hero==='bastion'&&unit.side===0)!.id;
 const wounded=simulate(starter,starter,42).frames[0].units.filter(unit=>unit.side===0).map(unit=>unit.hero==='bastion'?{...unit,hp:Math.floor(unit.maxHp*.29),hasLastStand:true}:unit);
 const nextWave=simulate(starter,starter,2026,1,{}, {},wounded),passives=nextWave.events.filter(event=>event.actor===id&&event.kind==='passive');
 expect(passives).toHaveLength(1);
 const shield=nextWave.events.find(event=>event.actor===id&&event.kind==='shield'&&event.time===passives[0].time)!;
 expect(shield.duration).toBe(3000);expect(shield.amount).toBe(Math.round(wounded.find(unit=>unit.id===id)!.maxHp*.1));
 for(const wave of battle.waves!){const passives=battle.events.filter(event=>event.actor===id&&event.kind==='passive'&&event.time>=wave.start&&event.time<=wave.end);expect(passives.length).toBeLessThanOrEqual(1);}
 for(const event of battle.events.filter(event=>event.kind==='damage')){expect(event.health).toBeGreaterThanOrEqual(0);expect(event.absorbed).toBeGreaterThanOrEqual(0);}
});
