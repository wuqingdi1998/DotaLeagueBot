import type {BastionMotion} from './bastionMotion';
import type {GaitGround} from './bastionGait';
import type {bastionSupport} from './bastionSupport';

interface Offset{distance:number;lift:number;foot:number}
export interface BastionActionSupport{last:Offset;wasAction:boolean;key?:string;suppressStep:boolean;recovery?:{start:number;from:Offset}}
export const createBastionActionSupport=():BastionActionSupport=>({last:{distance:0,lift:0,foot:1},wasAction:false,suppressStep:false,key:undefined,recovery:undefined});
const ease=(t:number)=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
function step(age:number,prepareStart:number,plant:number,release:number,end:number,distance:number,foot:number):Offset{
 if(distance===0)return {distance:0,lift:0,foot};
 if(age<prepareStart||age>=end)return {distance:0,lift:0,foot};
 if(age<plant){const t=(age-prepareStart)/(plant-prepareStart);return {distance:distance*ease(t),lift:Math.sin(t*Math.PI)*3,foot};}
 if(age<=release)return {distance,lift:0,foot};
 const t=(age-release)/(end-release);return {distance:distance*(1-ease(t)),lift:Math.sin(t*Math.PI)*3,foot};
}

/** One authored step; the other leg remains the load-bearing support. No gait distance is added. */
export function bastionActionSupport(state:BastionActionSupport,feet:ReturnType<typeof bastionSupport>,ground:GaitGround,motion:BastionMotion,time:number,isMoving=false,authored?:{age:number;prepareStart:number;plant:number;release:number;end:number;distance:number;foot:number}){
 const active=!motion.isStunned&&(motion.attackAge!==undefined||motion.basicAge!==undefined);
 const isNew=active&&state.key!==motion.actionKey;
 if(state.wasAction&&(!active||isNew)&&(Math.abs(state.last.distance)>.001||state.last.lift>.001))state.recovery={start:time,from:{...state.last}};
 if(isNew)state.suppressStep=isMoving||feet.some(foot=>!foot.isPlanted)||!!state.recovery;
 if(active&&isMoving&&state.last.distance===0&&state.last.lift===0)state.suppressStep=true;
 let offset:Offset={distance:0,lift:0,foot:1};
 if(authored&&!motion.isStunned)offset=step(authored.age,authored.prepareStart,authored.plant,authored.release,authored.end,authored.distance,authored.foot);
 else if(motion.basicAge!==undefined&&!motion.isStunned)offset=step(motion.basicAge,-400,-180,180,550,8,1);
 else if(motion.attackAge!==undefined&&!motion.isStunned){const distances=[6,-5,0,3];offset=step(motion.attackAge,-220,-80,180,360,distances[motion.variant%4],motion.variant%4===1?0:1);}
 if(active&&state.suppressStep)offset={...offset,distance:0,lift:0};
 if(state.recovery){
  const age=time-state.recovery.start;
  if(age<180){const from=state.recovery.from,t=ease(age/180);offset={distance:from.distance*(1-t),lift:from.lift*(1-t)+Math.sin(Math.max(0,age)/180*Math.PI)*2,foot:from.foot};}
  else state.recovery=undefined;
 }
 if(Math.abs(offset.distance)<.001&&offset.lift<.001)offset={...offset,distance:0,lift:0};
 state.last={...offset};state.wasAction=active;state.key=active?motion.actionKey:undefined;
 return feet.map((foot,i)=>{
  const x=i===offset.foot?offset.distance:0,y=i===offset.foot?-offset.lift:0;
  return {...foot,x:foot.x+x,y:foot.y+y,isPlanted:foot.isPlanted&&Math.abs(y)<.001,world:{x:foot.world.x+x*ground.scale*ground.facing,y:foot.world.y+y*ground.scale}};
 });
}
