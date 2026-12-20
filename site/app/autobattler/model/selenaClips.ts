import {clamp,smooth} from './combatPresentation';
import type {AuthoredMotion} from './authoredMotion';

interface SelenaKey{pelvisX:number;pelvisY:number;chestX:number;chest:number;head:number;mainShoulder:number;mainElbow:number;mainWrist:number;offShoulder:number;offElbow:number;offWrist:number}
const rest:SelenaKey={pelvisX:0,pelvisY:0,chestX:0,chest:0,head:0,mainShoulder:0,mainElbow:1.05,mainWrist:-.8,offShoulder:-1,offElbow:.2,offWrist:1.05};
const key=(patch:Partial<SelenaKey>):SelenaKey=>({...rest,...patch});
const mainGuard={mainShoulder:1.3,mainElbow:.6,mainWrist:.6};
// Each odd action owns the left arm. Its right-hand partner gathers independently.
const cuts=[
 [rest,key({pelvisX:-2,pelvisY:1,chestX:-1,chest:-.18,head:.06,mainShoulder:-.9,mainElbow:.2,mainWrist:-.8}),key({pelvisX:4,pelvisY:2,chestX:2,chest:.14,head:-.05,mainShoulder:-1.25,mainElbow:1.1,mainWrist:.15}),key({pelvisX:2,pelvisY:3,chestX:1,chest:.20,mainShoulder:-.5,mainElbow:1.3,mainWrist:.55}),rest],
 [rest,key({...mainGuard,pelvisX:-2,pelvisY:3,chest:.16,head:-.05,offShoulder:.2,offElbow:.3,offWrist:.9}),key({...mainGuard,pelvisX:9,pelvisY:2,chestX:5,chest:-.12,head:.04,offShoulder:-1.5,offElbow:1.1,offWrist:-.1}),key({...mainGuard,pelvisX:5,pelvisY:1,chestX:2,chest:-.18,offShoulder:-1,offElbow:.5,offWrist:-.65}),rest],
 [rest,key({pelvisX:-2,pelvisY:5,chest:-.12,head:.06,mainShoulder:-1.3,mainElbow:.2,mainWrist:-.3}),key({pelvisX:4,pelvisY:1,chestX:2,chest:.18,head:-.06,mainShoulder:-1.3,mainElbow:1.1,mainWrist:-.25}),key({pelvisX:2,pelvisY:4,chestX:1,chest:.22,mainShoulder:-.1,mainElbow:1.1,mainWrist:.45}),rest],
 [rest,key({...mainGuard,pelvisX:-2,pelvisY:2,chest:-.15,head:.04,offShoulder:-1.2,offElbow:.2,offWrist:-.6}),key({...mainGuard,pelvisX:9,pelvisY:1,chestX:6,chest:.12,head:-.04,offShoulder:-1.5,offElbow:1.1,offWrist:-.6}),key({...mainGuard,pelvisX:5,pelvisY:3,chestX:2,chest:.22,offShoulder:-.4,offElbow:1.2,offWrist:.5}),rest],
];
const puncture=[rest,key({pelvisX:-2,pelvisY:2,chest:-.08,mainShoulder:.2,mainElbow:-.8,mainWrist:-.1}),key({pelvisX:5,pelvisY:1,chestX:3,chest:.12,head:-.03,mainShoulder:-1.1,mainElbow:1,mainWrist:.65}),key({pelvisX:3,chestX:1,chest:.06,mainShoulder:-.6,mainElbow:.8,mainWrist:.2}),rest];
const harvest=[rest,key({pelvisX:-2,pelvisY:3,chestX:-1,chest:-.12,mainShoulder:-.6,mainElbow:.4,mainWrist:-.1,offShoulder:.1,offElbow:-.6,offWrist:.1}),key({pelvisX:5,pelvisY:2,chestX:2,chest:.12,head:-.04,mainShoulder:-1.15,mainElbow:.85,mainWrist:.5,offShoulder:-1.2,offElbow:.9,offWrist:-.35}),key({pelvisX:2,chestX:1,chest:.06,mainShoulder:-.6,mainElbow:.8,mainWrist:-.2,offShoulder:-.5,offElbow:.1,offWrist:0}),rest];
export const selenaGesturePeak=(seed:number)=>9250-seed%3500;
export function selenaClip(motion:AuthoredMotion,time:number,isWalking:boolean){
 const contact=motion.windup/(motion.windup+motion.recovery),phase=motion.age===undefined?undefined:clamp((motion.age+motion.windup)/(motion.windup+motion.recovery)),marks=[0,contact*.55,contact,contact+(1-contact)*.45,1],values=motion.kind==='basic'?puncture:motion.kind==='skill'?harvest:cuts[motion.variant%4];
 let result={...rest};
 if(phase!==undefined){let i=0;while(i<3&&phase>marks[i+1])i++;const t=smooth((phase-marks[i])/(marks[i+1]-marks[i]));result=Object.fromEntries(Object.keys(rest).map(name=>{const k=name as keyof SelenaKey;return [k,values[i][k]+(values[i+1][k]-values[i][k])*t];})) as unknown as SelenaKey;}
 const local=(time+motion.seed%3500)%18000,idleWeight=phase===undefined&&!isWalking&&!motion.isStunned&&local>7900&&local<10600?Math.sin((local-7900)/2700*Math.PI)**2:0;
 if(phase===undefined&&!isWalking&&!motion.isStunned){result.chest+=Math.sin(time/1200+motion.seed%7)*.01;result.mainShoulder-=idleWeight*.15;result.mainElbow-=idleWeight*.12;result.mainWrist-=idleWeight*.25;result.head-=idleWeight*.08;}
 if(motion.isStunned){result.pelvisY+=3;result.chest-=.09;result.head+=.12;}
 return {...result,idleWeight,activeHand:motion.kind==='attack'&&motion.variant%2?'off' as const:'main' as const};
}
