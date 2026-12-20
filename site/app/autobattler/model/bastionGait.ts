import type {BastionGait,GaitGround} from './gaitTypes';
import {stepBastionStop} from './bastionStop';
export type {BastionGait,GaitGround} from './gaitTypes';
export const bastionStride=52;
export function createBastionGait():BastionGait{return {previous:undefined,travel:0,phaseOffset:0,feet:[],direction:{x:1,y:0},lastTime:0,wasWalking:false,settling:1,startedAt:0,stop:undefined};}
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const ease=(t:number)=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
/** Stance feet retain world anchors. Only the unweighted foot follows a lifted swing trajectory. */
export function updateBastionGait(state:BastionGait,ground:GaitGround,time:number,isWalking:boolean,style:{stride:number;lift:number;halfStance?:number;lockLanding?:boolean}={stride:bastionStride,lift:6}){
 const halfStance=style.halfStance??11;
 // A short double-support interval gives the free foot time to complete its arc.
 const stance=style.lockLanding ? .55 : .62,mid=stance/2;
 const dx=state.previous?ground.x-state.previous.x:0,dy=state.previous?ground.y-state.previous.y:0,distance=Math.hypot(dx,dy),dt=Math.max(0,Math.min(100,time-state.lastTime));
 const reset=!state.previous||time<state.lastTime||(state.previous.facing!==ground.facing&&distance>ground.scale*style.stride*.5)||distance>ground.scale*100;
 if(reset){
  // A seek or mirror replaces the coordinate frame. Never count that jump as a stride.
  state.wasWalking=false;state.stop=undefined;state.phaseOffset=0;state.startTravel=undefined;
  state.direction={x:ground.facing,y:0};
  state.feet=[-halfStance,halfStance].map(x=>{const point={x:ground.x+x*ground.scale*ground.facing,y:ground.y};return {point:{...point},anchor:{...point},start:{...point},isPlanted:true};});state.travel=0;state.settling=1;state.rise=undefined;
 }
 if(!reset&&distance>.001){state.direction={x:dx/distance,y:dy/distance};if(isWalking)state.travel+=distance/ground.scale;}
 if(isWalking&&!state.wasWalking){
  state.stop=undefined;
  state.startedAt=time;state.startTravel=state.travel;
  if(style.lockLanding){const lifted=state.feet.findIndex(foot=>!foot.isPlanted),index=lifted<0?1:lifted,foot=state.feet[index];state.phaseOffset=stance+1e-9-(state.travel/style.stride+mid+index*.5);foot.start={...foot.point};foot.landing=undefined;foot.isPlanted=true;}
 }
 const startBlend=ease((time-state.startedAt)/140),stride=style.stride*ground.scale;
 // From a stationary stance the loaded foot is under the hip, not ahead of it.
 // Shorten only the first half-cycle to avoid stretching it on diagonal starts.
 const firstHalf=.35,lead=.5-firstHalf;
 const firstProgress=style.lockLanding&&state.startTravel!==undefined?
  Math.min(1,Math.max(0,(state.travel-state.startTravel)/(style.stride*firstHalf))):0;
 const phaseLead=firstProgress*lead;
 state.feet.forEach((foot,index)=>{
  const phase=((state.travel/style.stride+(state.phaseOffset??0)+phaseLead+mid+index*.5)%1+1)%1,base=(index===0?-halfStance:halfStance)*ground.scale*ground.facing;
  if(isWalking){
   state.settling=0;
   const planted=phase<stance;
   if(planted){if(!foot.isPlanted){foot.anchor=style.lockLanding&&foot.landing?{...foot.landing}:{x:ground.x+base+state.direction.x*stride*(mid-phase),y:ground.y+state.direction.y*stride*(mid-phase)};foot.landing=undefined;}foot.point={...foot.anchor};}
   else{
    if(foot.isPlanted)foot.start={...foot.point};
    const t=(phase-stance)/(1-stance);
    const remaining=1-phase+mid-(style.lockLanding&&state.startTravel!==undefined?(lead-phaseLead):0);
    const predicted={x:ground.x+base+state.direction.x*stride*remaining,y:ground.y+state.direction.y*stride*remaining};
    if(style.lockLanding&&!foot.landing)foot.landing=predicted;
    const end=style.lockLanding?foot.landing!:predicted;
    // A locked swing starts at phase zero. Slowing it a second time can leave
    // the foot short of its landing when the route accelerates quickly.
    const progress=ease(t)*(style.lockLanding?1:startBlend);
    const lift=Math.sin(t*Math.PI)**2*style.lift*ground.scale;
    foot.point={x:lerp(foot.start.x,end.x,progress),y:lerp(foot.start.y,end.y,progress)-lift*startBlend};
   }
   foot.isPlanted=planted;
  }else if(state.settling<1||state.wasWalking){
   if(style.lockLanding)return;
   // A short closing step finishes the swing while the other foot carries the weight.
   const target={x:ground.x+base,y:ground.y},blend=state.settling+dt/180>=1?1:1-Math.exp(-dt/85);
   foot.point={x:lerp(foot.point.x,target.x,blend),y:lerp(foot.point.y,target.y,blend)};
   foot.anchor={...foot.point};foot.landing=undefined;foot.isPlanted=Math.hypot(foot.point.x-target.x,foot.point.y-target.y)<ground.scale*.2;
  }
 });
 if(!isWalking&&style.lockLanding)stepBastionStop(state,ground,time,halfStance,style.lift);
 else if(!isWalking)state.settling=Math.min(1,state.settling+dt/180);
 state.wasWalking=isWalking;state.previous={...ground};state.lastTime=time;
 return state.feet.map(foot=>({x:(foot.point.x-ground.x)*ground.facing/(ground.scale*(ground.widthScale??1)),y:(foot.point.y-ground.y)/ground.scale,isPlanted:foot.isPlanted,world:{...foot.point}}));
}
/** A supporting leg can force the hips down, but lifting the foot must not
 * instantly pull the whole upper body back up. Repeated poses share one clock. */
export function supportedPelvis(gait:BastionGait,time:number,y:number,moving:boolean){
 const previous=gait.rise;
 const elapsed=previous?time-previous.time:Infinity;
 const floor=previous&&elapsed>=0&&elapsed<100?previous.y-elapsed*.11:-Infinity;
 const supported=Math.max(y,floor);
 gait.rise=moving||floor>y?{time,y:supported}:undefined;
 return supported;
}

/** Two fixed-length leg segments. The foot orientation is compensated at the ankle. */
export function solveBastionLeg(x:number,y:number,length=22){
 const distance=Math.min(length*2-.001,Math.max(.001,Math.hypot(x,y))),direction=Math.atan2(y,x),bend=Math.acos(distance/(2*length)),upper=direction-bend;
 const knee={x:Math.cos(upper)*length,y:Math.sin(upper)*length},lower=Math.atan2(y-knee.y,x-knee.x);
 return {hip:upper-Math.PI/2,knee:lower-upper,ankle:-(lower-Math.PI/2),reachError:Math.max(0,Math.hypot(x,y)-length*2)};
}
