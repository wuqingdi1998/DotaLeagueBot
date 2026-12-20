import {smooth} from './combatPresentation';
import {bastionAttackPhase,bastionActionWeight,bastionIdle,bastionTiming,type BastionMotion} from './bastionMotion';
export interface BastionKey {pelvisX:number;pelvisY:number;chest:number;head:number;shoulder:number;shoulderX:number;elbow:number;blade:number;guard:number;guardElbow:number;guardWrist:number;}
const rest:BastionKey={pelvisX:0,pelvisY:0,chest:0,head:0,shoulder:0,shoulderX:18,elbow:.95,blade:.65,guard:.1,guardElbow:-.35,guardWrist:.25,};
const key=(patch:Partial<BastionKey>):BastionKey=>({...rest,...patch});
// Four cuts across the target, with the hilt staying in the fist and the shoulder on the torso.
const clips=[
 [rest,key({pelvisX:-4,pelvisY:2,chest:-.2,head:.05,shoulder:-1.04,elbow:.65,blade:.22,guard:-.19,guardElbow:-.18}),key({pelvisX:4,pelvisY:2,chest:.20,head:.03,shoulder:-.8,elbow:1.1,blade:1.9}),key({pelvisX:3,pelvisY:2,chest:.12,shoulder:.04,elbow:1.0,blade:2.58}),rest],
 [rest,key({pelvisX:-1,pelvisY:3,chest:.20,head:-.06,shoulder:.03,elbow:.85,blade:2.58,guard:.14,guardElbow:-.52}),key({pelvisX:4,pelvisY:2,chest:-.22,head:-.04,shoulder:-.9,elbow:1.1,blade:1.2}),key({pelvisX:1,pelvisY:1,chest:-.18,shoulder:-1.12,elbow:.68,blade:.48}),rest],
 [rest,key({pelvisX:-4,pelvisY:5,chest:-.12,head:.04,shoulder:-.44,elbow:1.48,blade:2.25,guard:-.16}),key({pelvisX:5,pelvisY:0,chest:.16,head:-.05,shoulder:-1.1,elbow:.8,blade:1.3}),key({pelvisX:3,pelvisY:0,chest:.08,shoulder:-1.55,elbow:.75,blade:.58}),rest],
 [rest,key({pelvisX:-5,pelvisY:2,chest:-.26,head:.08,shoulder:-.54,elbow:1.32,blade:1.04,guard:-.23,guardElbow:-.1}),key({pelvisX:5,pelvisY:3,chest:.23,head:.03,shoulder:-1.1,elbow:1.15,blade:1.7}),key({pelvisX:4,pelvisY:2,chest:.19,shoulder:-.7,elbow:1.10,blade:2.11,guard:.19}),rest],
];
// Time in ms relative to contact. The edge trails the hips during acceleration.
const marks=[-bastionTiming.windup,-160,0,145,bastionTiming.recovery];
const channels=Object.keys(rest) as (keyof BastionKey)[];
export function bastionStrikePose(variant:number){return clips[variant%4][2];}

/** Hermite interpolation carries velocity through contact, with stops at reversals. */
function sample(values:BastionKey[],age:number){
 const result={...rest};
 for(const k of channels){
  const lead=k==='pelvisX'||k==='chest'?35:k==='shoulder'?18:0;
  const start=marks[1]-lead,end=marks[3]-lead;
  const windup=values[1][k],strike=values[2][k],finish=values[3][k];
  if(age<start){result[k]+= (windup-rest[k])*smooth((age-marks[0])/(start-marks[0]));continue;}
  if(age>end){result[k]=finish+(rest[k]-finish)*smooth((age-end)/(marks[4]-end));continue;}
  const incoming=(strike-windup)/(-start),outgoing=(finish-strike)/end;
  const slope=incoming*outgoing>0?2*incoming*outgoing/(incoming+outgoing):0;
  if(age<0){
   const t=1-age/start;
   result[k]=windup+(strike-windup)*smooth(t)-start*slope*t*t*(t-1);
  }else{
   const t=age/end;
   result[k]=strike+(finish-strike)*smooth(t)+end*slope*t*(1-t)*(1-t);
  }
 }
 return result;
}
export function bastionClip(motion:BastionMotion,time:number,isWalking:boolean){
 const phase=bastionAttackPhase(motion),result=phase===undefined?{...rest}:sample(clips[motion.variant%4],phase*(bastionTiming.windup+bastionTiming.recovery)-bastionTiming.windup);
 const basic=bastionActionWeight(motion,'basic'),ultimate=bastionActionWeight(motion,'skill'),busy=phase!==undefined||motion.basicAge!==undefined||ultimate>0||isWalking||motion.isStunned;
 if(motion.basicAge!==undefined){
  // Brace behind the shield, drive from the legs, then absorb the rebound.
  const age=motion.basicAge,brace=motion.legacyTiming?0:smooth((age+800)/510)*(1-smooth((age+255)/235));
  const recoil=motion.legacyTiming?0:smooth((age-50)/100)*(1-smooth((age-150)/250));
  result.guard+=brace*.24-basic*.95+recoil*.10;
  result.guardElbow+=basic*.5-brace*.30;
  result.guardWrist+=brace*.15-recoil*.12;
  result.pelvisX+=basic*9-brace*4-recoil*3;
  result.pelvisY+=brace*3+recoil*2;
  result.chest+=brace*.12-basic*.07+recoil*.07;
  result.head-=brace*.07;
  result.shoulder-=brace*.27+basic*.46;
  result.blade-=brace*.30+basic*.45;
 }
 if(ultimate>0){result.pelvisY+=ultimate*6;result.guard-=ultimate*.65;result.guardElbow-=ultimate*.1;result.guardWrist-=ultimate*.2;result.head-=ultimate*.1;result.shoulder-=ultimate*.25;result.chest-=ultimate*.1;}
 const idle=bastionIdle(time,motion.seed);
 if(!busy){
  const breath=Math.sin(time/1150+motion.seed%7);result.chest+=breath*.012;result.pelvisX+=Math.sin(time/2700+motion.seed%5)*.8;result.head+=Math.sin(time/1700)*.015;
  if(idle.kind===0){result.shoulder-=idle.weight*.45;result.elbow+=idle.weight*.65;result.blade-=idle.weight*.6;result.head+=idle.weight*.16;}
  else{result.guard-=idle.weight*.38;result.guardElbow-=idle.weight*.5;result.head-=idle.weight*.13;result.chest-=idle.weight*.035;}
 }
 result.guard-=motion.block*.3;result.guardElbow+=motion.block*.25;
 if(motion.isStunned){result.chest-=.12;result.head+=.13;result.pelvisY+=3;}
 return {...result,basic,ultimate,idleKind:idle.kind,idleWeight:busy?0:idle.weight};
}
export const bastionBladeAngles=[.4,-.45,.7,0] as const;
export const bastionContactHeights=[.50,.70,.68,.56] as const;
