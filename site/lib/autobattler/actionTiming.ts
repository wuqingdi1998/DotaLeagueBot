import {heroAction} from './weaponProfiles';
export type ActionKind='attack'|'basic'|'skill';
export function actionPreparation(hero:string,kind:ActionKind){return heroAction(hero,kind)?.windup??(hero==='bastion'&&kind==='basic'?800:400);}
export function actionRecovery(kind:ActionKind){return kind==='attack'?380:650;}
