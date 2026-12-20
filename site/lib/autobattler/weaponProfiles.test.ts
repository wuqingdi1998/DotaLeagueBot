import {expect,it} from 'vitest';
import {heroes} from './catalog';
import {heroAction,heroWeapon} from './weaponProfiles';
it('explicitly assigns both hands and all action deliveries for each active hero',()=>{
 for(const hero of heroes){expect(hero.weaponProfileId).toBeDefined();expect(hero.actionProfiles).toBeDefined();for(const kind of ['attack','basic','skill'] as const){const profile=heroAction(hero.id,kind)!;expect(profile).toBeDefined();expect(profile.hitsPerTarget).toBe(1);expect(profile.release+profile.flight).toBe(profile.windup);}}
 expect(heroAction('ruta','attack')?.delivery).toBe('projectile');expect(heroAction('orion','attack')?.trajectory).toBe('thrust');expect(heroAction('bastion','basic')?.contact).toBe('surface');expect(heroAction('selena','attack')?.hands).toBe('alternating');expect(heroWeapon('orion')?.off).toBe('round-star-shield');expect(heroWeapon('historical-unknown')).toBeUndefined();
});
