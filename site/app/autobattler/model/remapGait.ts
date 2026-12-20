import type {BastionGait,GaitGround} from './gaitTypes';
import type {ContactPoint} from './weaponContact';

/** Camera resize reprojects both fixed supports and pending step targets, without advancing time. */
export function remapGait(state:BastionGait,ground:GaitGround){
 const previous=state.previous;if(!previous)return;
 const project=(point:ContactPoint)=>{point.x=ground.x+(point.x-previous.x)/previous.scale*ground.scale;point.y=ground.y+(point.y-previous.y)/previous.scale*ground.scale;};
 for(const foot of state.feet)for(const key of ['point','anchor','start','landing'] as const){const point=foot[key];if(point)project(point);}
 if(state.stop){project(state.stop.from);project(state.stop.target);}
 state.previous={...ground};
}
