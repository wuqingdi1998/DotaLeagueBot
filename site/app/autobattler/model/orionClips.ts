import {clamp,smooth} from './combatPresentation';
import type {AuthoredMotion} from './authoredMotion';

interface OrionKey{pelvisX:number;pelvisY:number;chest:number;head:number;shoulder:number;elbow:number;axis:number;guard:number;guardElbow:number;shieldAngle:number}
const rest:OrionKey={pelvisX:0,pelvisY:0,chest:0,head:0,shoulder:0,elbow:-.95,axis:-.10,guard:.03,guardElbow:.05,shieldAngle:-.05};
const key=(patch:Partial<OrionKey>):OrionKey=>({...rest,...patch});
// Each preparation withdraws the shaft; contact advances it along its axis.
const thrusts=[
 [rest,key({pelvisX:-2,chest:-.06,shoulder:.18,elbow:-1.2}),key({pelvisX:4,pelvisY:1,chest:.08,shoulder:-.65,elbow:.3,axis:0}),key({pelvisX:2,chest:.04,shoulder:-.35,elbow:-.3,axis:-.03}),rest],
 [rest,key({pelvisX:-1,pelvisY:1,chest:-.08,head:-.03,shoulder:.05,elbow:-1.3,axis:-.18,guard:-.08}),key({pelvisX:3,chest:.04,head:-.02,shoulder:-.9,elbow:.45,axis:-.18,guard:-.06}),key({pelvisX:1,chest:.02,shoulder:-.5,elbow:-.2,axis:-.14}),rest],
 [rest,key({pelvisX:-2,pelvisY:3,chest:-.03,shoulder:.3,elbow:-.9,axis:.10,guard:.08}),key({pelvisX:4,pelvisY:3,chest:.08,shoulder:-.2,elbow:.4,axis:.10,guard:.02}),key({pelvisX:2,pelvisY:2,chest:.05,shoulder:.08,elbow:-.2,axis:.06}),rest],
 [rest,key({pelvisX:-3,pelvisY:1,chest:-.12,head:.03,shoulder:.2,elbow:-1.2,axis:-.03,guard:-.1,guardElbow:.1}),key({pelvisX:5,pelvisY:1,chest:.085,head:-.03,shoulder:-.5,elbow:.25,axis:-.03,guard:-.08}),key({pelvisX:3,chest:.06,shoulder:-.2,elbow:-.35,axis:-.05}),rest],
];
const lunge=[rest,key({pelvisX:-3,pelvisY:3,chest:-.10,shoulder:.2,elbow:-1.3,guard:-.08}),key({pelvisX:5,pelvisY:2,chest:.095,shoulder:-.7,elbow:.4,axis:0,guard:-.1}),key({pelvisX:3,pelvisY:1,chest:.08,shoulder:-.4,elbow:-.2,axis:-.02}),rest];
const aegis=[rest,key({pelvisY:2,chest:-.04,head:-.03,guard:-.2,guardElbow:-.1,shieldAngle:-.15}),key({pelvisY:1,chest:.02,head:-.04,guard:-.5,guardElbow:-.05,shieldAngle:-.10}),key({pelvisY:1,guard:-.3,guardElbow:-.08,shieldAngle:-.12}),rest];
export const orionContactHeights=[.54,.68,.45,.56] as const;
export const orionGesturePeak=(seed:number)=>9000-seed%3500;
export function orionReachWeight(motion:AuthoredMotion){const age=motion.age;return age===undefined?0:age<0?smooth((age+motion.windup)/(motion.windup*.75)):age<=50?1:1-smooth((age-50)/Math.max(1,motion.recovery-50));}
export function orionClip(motion:AuthoredMotion,time:number,isWalking:boolean){
 const contact=motion.windup/(motion.windup+motion.recovery),phase=motion.age===undefined?undefined:clamp((motion.age+motion.windup)/(motion.windup+motion.recovery)),marks=[0,contact*.42,contact,contact+(1-contact)*.45,1],values=motion.kind==='basic'?lunge:motion.kind==='skill'?aegis:thrusts[motion.variant%4];
 let result={...rest};
 if(phase!==undefined){let i=0;while(i<3&&phase>marks[i+1])i++;const t=smooth((phase-marks[i])/(marks[i+1]-marks[i]));result=Object.fromEntries(Object.keys(rest).map(name=>{const k=name as keyof OrionKey;return [k,values[i][k]+(values[i+1][k]-values[i][k])*t];})) as unknown as OrionKey;}
 const local=(time+motion.seed%3500)%19000,idleWeight=phase===undefined&&!isWalking&&!motion.isStunned&&local>7700&&local<10300?Math.sin((local-7700)/2600*Math.PI)**2:0;
 if(phase===undefined&&!isWalking&&!motion.isStunned){result.chest+=Math.sin(time/1500+motion.seed%7)*.008;result.head-=idleWeight*.08;result.guard-=idleWeight*.12;result.guardElbow+=idleWeight*.16;result.axis-=idleWeight*.035;}
 if(motion.isStunned){result.pelvisY+=3;result.chest-=.06;result.head+=.10;}
 return {...result,wrist:result.axis-result.chest-result.shoulder-result.elbow,guardWrist:result.shieldAngle-result.chest-result.guard-result.guardElbow,idleWeight};
}
