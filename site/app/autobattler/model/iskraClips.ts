import {clamp,smooth} from './combatPresentation';
import type {AuthoredMotion} from './authoredMotion';

export interface IskraKey{pelvisX:number;pelvisY:number;chest:number;head:number;shoulder:number;elbow:number;wrist:number;freeShoulder:number;freeElbow:number;freeWrist:number}
const rest:IskraKey={pelvisX:0,pelvisY:0,chest:0,head:0,shoulder:.15,elbow:.25,wrist:.45,freeShoulder:-.3,freeElbow:.4,freeWrist:0};
const key=(patch:Partial<IskraKey>):IskraKey=>({...rest,...patch});
// Different weight transfers and complete arm/body preparations, not four tip offsets.
const attacks=[
 [rest,key({pelvisX:-3,pelvisY:1,chest:-.23,head:.08,shoulder:-1.2,elbow:.35,wrist:1.25,freeShoulder:.25,freeElbow:-.9}),key({pelvisX:8,pelvisY:2,chest:.26,head:-.07,shoulder:-.7,elbow:1.05,wrist:1.2,freeShoulder:.55,freeElbow:-1.1}),key({pelvisX:2,chest:.15,shoulder:.05,elbow:.7,wrist:1.05}),rest],
 [rest,key({pelvisX:2,pelvisY:2,chest:.28,head:-.1,shoulder:.15,elbow:.85,wrist:.8,freeShoulder:-.6,freeElbow:-1.1}),key({pelvisX:8,chest:-.26,head:.06,shoulder:-1,elbow:1.2,wrist:1.2,freeShoulder:.45,freeElbow:-.4}),key({pelvisX:1,chest:-.13,shoulder:-1.3,elbow:1.2,wrist:1.05}),rest],
 [rest,key({pelvisX:-3,pelvisY:5,chest:-.17,head:.09,shoulder:-.2,elbow:.95,wrist:1.2,freeShoulder:-.9,freeElbow:-.25}),key({pelvisX:7,pelvisY:-1,chest:.2,head:-.06,shoulder:-1.1,elbow:1.25,wrist:1.25,freeShoulder:.4,freeElbow:-.8}),key({pelvisX:2,pelvisY:0,chest:.1,shoulder:-1.45,elbow:1.1,wrist:1.15}),rest],
 [rest,key({pelvisX:-2,pelvisY:3,chest:-.28,head:.1,shoulder:-.65,elbow:.1,wrist:1.25,freeShoulder:.1,freeElbow:-1.3}),key({pelvisX:6,pelvisY:2,chest:.3,head:-.08,shoulder:-.75,elbow:1.1,wrist:1.1,freeShoulder:.7,freeElbow:-.9}),key({pelvisX:3,pelvisY:1,chest:.17,shoulder:.15,elbow:.7,wrist:1.1}),rest],
];
const basic=[rest,key({pelvisX:-2,pelvisY:2,chest:-.3,shoulder:-1.1,elbow:.65,wrist:1.25,freeShoulder:-.7}),key({pelvisX:6,pelvisY:3,chest:.32,shoulder:-.7,elbow:1.05,wrist:1.2,freeShoulder:.6,freeElbow:-1.2}),key({pelvisX:3,pelvisY:2,chest:.18,shoulder:.1,elbow:.75,wrist:1.05}),rest];
const ultimate=[rest,key({pelvisX:-3,pelvisY:4,chest:-.3,head:.08,shoulder:-1.5,elbow:.7,wrist:1.25,freeShoulder:-.9,freeElbow:.25}),key({pelvisX:5,pelvisY:2,chest:.32,shoulder:-.95,elbow:1.2,wrist:1.2,freeShoulder:.9,freeElbow:-.9}),key({pelvisX:2,pelvisY:1,chest:.18,shoulder:.15,elbow:.8,wrist:1.1}),rest];
export function iskraIdle(time:number,seed:number){const local=(time+seed%3700)%15400;return local>6200&&local<8700?Math.sin((local-6200)/2500*Math.PI)**2:0;}
export const iskraGesturePeak=(seed:number)=>7450-seed%3700;
export function iskraClip(motion:AuthoredMotion,time:number,isWalking:boolean){
 const age=motion.age!==undefined&&motion.age>=0&&motion.kind!=='skill'?Math.max(0,motion.age-50)*motion.recovery/(motion.recovery-50):motion.age;
 const contact=motion.windup/(motion.windup+motion.recovery),phase=age===undefined?undefined:clamp((age+motion.windup)/(motion.windup+motion.recovery)),marks=[0,.26,contact,.78,1],values=motion.kind==='basic'?basic:motion.kind==='skill'?ultimate:attacks[motion.variant%4];
 let result={...rest};
 if(phase!==undefined){let i=0;while(i<3&&phase>marks[i+1])i++;const t=smooth((phase-marks[i])/(marks[i+1]-marks[i]));result=Object.fromEntries(Object.keys(rest).map(name=>{const k=name as keyof IskraKey;return [k,values[i][k]+(values[i+1][k]-values[i][k])*t];})) as unknown as IskraKey;}
 const idleWeight=phase===undefined&&!isWalking&&!motion.isStunned?iskraIdle(time,motion.seed):0;
 if(phase===undefined&&!isWalking&&!motion.isStunned){const breath=Math.sin(time/1030+motion.seed%7);result.chest+=breath*.014;result.pelvisX+=Math.sin(time/2300+motion.seed%5)*.7;result.head+=Math.sin(time/1600)*.012;result.freeShoulder-=idleWeight*.38;result.freeElbow-=idleWeight*.4;result.freeWrist+=idleWeight*.3;result.head-=idleWeight*.12;}
 if(motion.isStunned){result.pelvisY+=4;result.chest-=.12;result.head+=.16;result.freeShoulder+=.2;}
 // The fist is authored relative to the forearm. A world blade angle used to
 // silently turn it through 140–180 degrees while the forearm stayed in place.
 return {...result,blade:result.chest+result.shoulder+result.elbow+result.wrist,idleWeight};
}
