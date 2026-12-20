import {updateBastionGait,type BastionGait,type GaitGround} from './bastionGait';

/** Locomotion advances from the recorded route; a lunge only changes local leg targets. */
export function bastionSupport(state:BastionGait,ground:GaitGround,route:GaitGround,time:number,isWalking:boolean,style:Parameters<typeof updateBastionGait>[4]){
 const feet=updateBastionGait(state,route,time,isWalking,style);
 return feet.map(foot=>({...foot,x:(foot.world.x-ground.x)*ground.facing/(ground.scale*(ground.widthScale??1)),y:(foot.world.y-ground.y)/ground.scale}));
}
