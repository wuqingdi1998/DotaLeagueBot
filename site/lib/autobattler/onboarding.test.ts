import {expect,it} from 'vitest';
import {newProfile,rewardStage,levelUp} from './progression';
import {simulateCampaign} from './campaign';
import {stages} from './catalog';
it('allows the initial fight, first reward and a useful saved upgrade without changing economy',()=>{
 const profile=newProfile(),stage=stages[0];
 const before=simulateCampaign(profile.team,stage.team,17,stage.scale);
 expect(before.waves).toHaveLength(3);expect(before.winner).toBe(0);
 expect(rewardStage(profile,1,true)).toBe(2);expect(profile.experience).toBe(740);
 levelUp(profile,'bastion');expect(profile.experience).toBe(700);
 const after=simulateCampaign(profile.team,stage.team,17,stage.scale,{bastion:2});
 expect(after.frames[0].units.find(u=>u.hero==='bastion'&&u.side===0)!.maxHp).toBeGreaterThan(before.frames[0].units.find(u=>u.hero==='bastion'&&u.side===0)!.maxHp);
});
