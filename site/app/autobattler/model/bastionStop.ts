import type {BastionGait,GaitGround} from './gaitTypes';
const ease=(t:number)=>t*t*(3-2*t);

/** Finish one unweighted step at a time; the loaded sole never follows the closing foot. */
export function stepBastionStop(state:BastionGait,ground:GaitGround,time:number,halfStance:number,lift:number){
 if(!state.stop){
  const targets=state.feet.map((_,i)=>({x:ground.x+(i===0?-halfStance:halfStance)*ground.scale*ground.facing,y:ground.y}));
  const free=state.feet.findIndex(foot=>!foot.isPlanted),errors=state.feet.map((foot,i)=>Math.hypot(foot.point.x-targets[i].x,foot.point.y-targets[i].y)),index=free>=0?free:errors[0]>errors[1]?0:1;
  if(free<0&&errors[index]<ground.scale*.6){state.settling=1;return;}
  const foot=state.feet[index];state.stop={foot:index,started:time,from:{...foot.point},target:targets[index]};
  foot.isPlanted=false;foot.landing=undefined;
 }
 const plan=state.stop,t=Math.max(0,Math.min(1,(time-plan.started)/180)),blend=ease(t),foot=state.feet[plan.foot];
 foot.point={x:plan.from.x+(plan.target.x-plan.from.x)*blend,y:plan.from.y+(plan.target.y-plan.from.y)*blend-Math.sin(t*Math.PI)**2*lift*.55*ground.scale};
 state.feet.forEach((other,index)=>{if(index!==plan.foot&&other.isPlanted)other.point={...other.anchor};});
 if(t===1){foot.point={...plan.target};foot.anchor={...plan.target};foot.start={...plan.target};foot.isPlanted=true;state.stop=undefined;}
 state.settling=state.stop?0:1;
}
