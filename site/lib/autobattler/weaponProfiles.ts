import type {ActionKind} from './actionTiming';
export type Delivery='melee'|'projectile'|'beam'|'ground'|'self';
export type WeaponProfileId='sword-shield'|'sword-one-hand'|'daggers-dual'|'spear-shield'|'staff-cast';
export interface ActionProfile {id:string;delivery:Delivery;trajectory:'cut'|'thrust'|'bolt'|'shield-bash'|'ward'|'crescent'|'growth';source:'blade'|'tip'|'staff-top'|'shield'|'body';contact:'edge'|'point'|'surface'|'effect';hands:'main'|'alternating'|'both'|'off';windup:number;release:number;flight:number;recovery:number;hitsPerTarget:number;interrupt:'before-release';}
export interface WeaponProfile {id:WeaponProfileId;main:string;off:string;grip:'direct'|'shaft';stance:string;stride:number;lift:number;armSwing:number;bodySway:number;contactReach:number;}
export const weaponProfiles:Record<WeaponProfileId,WeaponProfile>={
 'sword-shield':{id:'sword-shield',main:'sword',off:'lion-shield',grip:'direct',stance:'guarded',stride:54,lift:4,armSwing:.08,bodySway:.018,contactReach:.88},
 'sword-one-hand':{id:'sword-one-hand',main:'flame-sword',off:'free-hand',grip:'direct',stance:'spring',stride:58,lift:6,armSwing:.18,bodySway:.035,contactReach:.88},
 'daggers-dual':{id:'daggers-dual',main:'crescent-dagger',off:'crescent-dagger',grip:'direct',stance:'low',stride:48,lift:5,armSwing:.10,bodySway:.025,contactReach:.80},
 'spear-shield':{id:'spear-shield',main:'star-spear',off:'round-star-shield',grip:'shaft',stance:'axial',stride:52,lift:4,armSwing:.04,bodySway:.015,contactReach:1.04},
 'staff-cast':{id:'staff-cast',main:'leaf-staff',off:'free-hand',grip:'shaft',stance:'upright',stride:46,lift:4,armSwing:.06,bodySway:.02,contactReach:0},
};
const action=(id:string,delivery:Delivery,trajectory:ActionProfile['trajectory'],source:ActionProfile['source'],contact:ActionProfile['contact'],hands:ActionProfile['hands'],windup=400,flight=0,recovery=380):ActionProfile=>({id,delivery,trajectory,source,contact,hands,windup,release:windup-flight,flight,recovery,hitsPerTarget:1,interrupt:'before-release'});
export const heroCombatProfiles:Record<string,{weaponProfileId:WeaponProfileId;actionProfiles:Record<ActionKind,ActionProfile>}>= {
 bastion:{weaponProfileId:'sword-shield',actionProfiles:{attack:action('bastion-cut','melee','cut','blade','edge','main'),basic:action('bastion-bash','melee','shield-bash','shield','surface','off',800,0,650),skill:action('bastion-oath','ground','ward','shield','effect','off',400,0,650)}},
 iskra:{weaponProfileId:'sword-one-hand',actionProfiles:{attack:action('iskra-cut','melee','cut','blade','edge','main'),basic:action('iskra-embers','melee','cut','blade','edge','main',400,0,650),skill:action('iskra-arc','ground','crescent','blade','effect','main',400,0,650)}},
 selena:{weaponProfileId:'daggers-dual',actionProfiles:{attack:action('selena-dagger','melee','cut','blade','edge','alternating'),basic:action('selena-sickle','melee','thrust','tip','point','main',400,0,650),skill:action('selena-harvest','ground','crescent','blade','effect','both',400,0,650)}},
 orion:{weaponProfileId:'spear-shield',actionProfiles:{attack:action('orion-thrust','melee','thrust','tip','point','main'),basic:action('orion-lunge','melee','thrust','tip','point','main',400,0,650),skill:action('orion-aegis','ground','ward','shield','effect','off',400,0,650)}},
 ruta:{weaponProfileId:'staff-cast',actionProfiles:{attack:action('ruta-pulse','projectile','bolt','staff-top','effect','main',400,200),basic:action('ruta-shelter','ground','growth','staff-top','effect','both',400,0,650),skill:action('ruta-canopy','ground','growth','staff-top','effect','both',400,0,650)}},
};
export function heroAction(hero:string,kind:ActionKind){return heroCombatProfiles[hero]?.actionProfiles[kind];}
export function heroWeapon(hero:string){const id=heroCombatProfiles[hero]?.weaponProfileId;return id?weaponProfiles[id]:undefined;}
