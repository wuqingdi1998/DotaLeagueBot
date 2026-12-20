import type {Unit} from './simulation';
/** Leader conditions are evaluated per ordinary hit, without accumulating between waves. */
export function leaderAttackBonus(units:readonly Unit[],actor:Unit,target:Unit,time:number){
 const hasLeader=(hero:string)=>units.some(unit=>unit.side===actor.side&&unit.hero===hero&&unit.hp>0);
 return (actor.shield>0&&hasLeader('orion')?.12:0)+(target.poisonUntil>time&&hasLeader('selena')?.1:0);
}
