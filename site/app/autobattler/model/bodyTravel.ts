import {smooth} from './combatPresentation';
import type {ContactPoint} from './weaponContact';

/** Transfer weight before the weapon accelerates. Stay planted during the contact window. */
export function lungeWeight(age:number,windup:number,recovery:number){
 const lead=Math.max(1,Math.min(190,windup));
 const hold=Math.min(50,recovery*.4);
 return age<0?smooth(1+age/lead):1-smooth((age-hold)/Math.max(1,recovery-hold));
}

/** Clamp a stride to the travel available at this instant, preserving its direction. */
export function limitStep(source:ContactPoint,end:ContactPoint,limit:number){
 const dx=end.x-source.x,dy=end.y-source.y;
 const scale=Math.min(1,limit/Math.max(.001,Math.hypot(dx,dy)));
 return {x:source.x+dx*scale,y:source.y+dy*scale};
}

/** Keep the current guard for a short reposition followed by a strike on the same side. */
export function guardFacing(facing:number,planned:{source:ContactPoint;target:ContactPoint}|undefined){
 if(!planned)return false;
 return (planned.target.x-planned.source.x)*facing>8;
}
