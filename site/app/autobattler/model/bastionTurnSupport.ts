import type {BastionGait,GaitGround} from './bastionGait';

/** The authored pivot clip steps into this exit stance before returning ownership to the gait. */
export function finishBastionTurn(gait:BastionGait,ground:GaitGround,halfStance:number){
 gait.feet=[-halfStance,halfStance].map(x=>{const point={x:ground.x+x*ground.facing*ground.scale,y:ground.y};return {point:{...point},anchor:{...point},start:{...point},landing:undefined,isPlanted:true};});
 gait.previous={...ground};gait.wasWalking=false;gait.settling=1;gait.stop=undefined;
}
