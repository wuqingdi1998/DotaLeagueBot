import {clamp,smooth} from './combatPresentation';
import type {AuthoredMotion} from './authoredMotion';

export interface RutaKey{pelvisX:number;pelvisY:number;chest:number;head:number;staffShoulder:number;staffElbow:number;staffWrist:number;handShoulder:number;handElbow:number;handWrist:number}
const rest:RutaKey={pelvisX:0,pelvisY:0,chest:0,head:0,staffShoulder:-.05,staffElbow:-.25,staffWrist:.3,handShoulder:.08,handElbow:1.15,handWrist:.2};
const key=(patch:Partial<RutaKey>):RutaKey=>({...rest,...patch});
// Four spell preparations use different free-hand paths and whole-body balances.
// The left fist keeps one fixed shaft grip; none of these is a melee staff swing.
const pulses=[
 [rest,key({pelvisX:-.5,pelvisY:.6,chest:-.05,head:.03,staffShoulder:-.12,staffElbow:-.2,staffWrist:.34,handShoulder:-.9,handElbow:.3,handWrist:.15}),key({pelvisX:1.3,pelvisY:.3,chest:.06,head:-.03,staffShoulder:-.2,staffElbow:-.08,staffWrist:.42,handShoulder:-1.15,handElbow:.95,handWrist:.1}),key({pelvisX:.7,chest:.03,handShoulder:-.6,handElbow:.7,handWrist:.12}),rest],
 [rest,key({pelvisX:.6,pelvisY:1.3,chest:.04,head:.04,staffShoulder:.02,staffElbow:-.35,staffWrist:.33,handShoulder:-.45,handElbow:.95,handWrist:.05}),key({pelvisX:1.7,pelvisY:1,chest:-.04,head:-.02,staffShoulder:-.15,staffElbow:-.15,staffWrist:.45,handShoulder:-.75,handElbow:.8,handWrist:.05}),key({pelvisX:.9,pelvisY:.5,chest:-.02,handShoulder:-.4,handElbow:.9,handWrist:.1}),rest],
 [rest,key({pelvisX:-.8,pelvisY:.3,chest:-.07,head:.03,staffShoulder:-.08,staffElbow:-.3,staffWrist:.4,handShoulder:-.55,handElbow:-.2,handWrist:.1}),key({pelvisX:1,pelvisY:.2,chest:.1,head:-.04,staffShoulder:-.18,staffElbow:-.17,staffWrist:.47,handShoulder:-1.25,handElbow:1.15,handWrist:.15}),key({pelvisX:.5,chest:.04,handShoulder:-.85,handElbow:.65,handWrist:.12}),rest],
 [rest,key({pelvisX:-1,pelvisY:1.8,chest:.06,head:.02,staffShoulder:.02,staffElbow:-.4,staffWrist:.35,handShoulder:.15,handElbow:.7,handWrist:-.3}),key({pelvisX:2,pelvisY:.7,chest:-.1,head:-.03,staffShoulder:-.22,staffElbow:-.05,staffWrist:.5,handShoulder:-.9,handElbow:.65,handWrist:.1}),key({pelvisX:.8,pelvisY:.5,chest:-.04,handShoulder:-.45,handElbow:.8,handWrist:.05}),rest],
];
const shelter=[rest,key({pelvisX:-.5,pelvisY:1,chest:-.05,head:.05,staffShoulder:.04,staffElbow:-.35,staffWrist:.36,handShoulder:-.6,handElbow:.1,handWrist:.15}),key({pelvisX:1,pelvisY:.5,chest:.05,head:-.03,staffShoulder:-.2,staffElbow:-.1,staffWrist:.4,handShoulder:-.95,handElbow:.9,handWrist:.1}),key({pelvisX:.4,handShoulder:-.45,handElbow:.65,handWrist:.1}),rest];
const canopy=[rest,key({pelvisX:-1,pelvisY:2.5,chest:-.08,head:.06,staffShoulder:-.15,staffElbow:-.35,staffWrist:.48,handShoulder:-.55,handElbow:-.2,handWrist:.1}),key({pelvisX:1.5,pelvisY:1,chest:.07,head:-.05,staffShoulder:-.3,staffElbow:-.1,staffWrist:.55,handShoulder:-1.2,handElbow:.9,handWrist:.15}),key({pelvisX:.7,pelvisY:.5,chest:.03,staffShoulder:-.15,staffElbow:-.2,staffWrist:.4,handShoulder:-.75,handElbow:.8,handWrist:.1}),rest];
export function rutaIdle(time:number,seed:number){const local=(time+seed%4200)%17000;return local>7200&&local<9800?Math.sin((local-7200)/2600*Math.PI)**2:0;}
export const rutaGesturePeak=(seed:number)=>8500-seed%4200;
export function rutaClip(motion:AuthoredMotion,time:number,isWalking:boolean){
 const contact=motion.windup/(motion.windup+motion.recovery),phase=motion.age===undefined?undefined:clamp((motion.age+motion.windup)/(motion.windup+motion.recovery)),marks=[0,contact*.55,contact,contact+(1-contact)*.45,1],values=motion.kind==='basic'?shelter:motion.kind==='skill'?canopy:pulses[motion.variant%4];
 let result={...rest};
 if(phase!==undefined){let i=0;while(i<3&&phase>marks[i+1])i++;const t=smooth((phase-marks[i])/(marks[i+1]-marks[i]));result=Object.fromEntries(Object.keys(rest).map(name=>{const k=name as keyof RutaKey;return [k,values[i][k]+(values[i+1][k]-values[i][k])*t];})) as unknown as RutaKey;}
 if(motion.kind==='attack'&&motion.age!==undefined&&motion.age>50){
  // Let the projectile clear the staff before the wrist settles back.
  const recoil=smooth((motion.age-50)/52)*(1-smooth((motion.age-102)/95));
  result.chest-=.027*recoil;
  result.staffWrist-=.045*recoil;
  result.handElbow+=.1*recoil;
 }
 const idleWeight=phase===undefined&&!isWalking&&!motion.isStunned?rutaIdle(time,motion.seed):0;
 if(phase===undefined&&!isWalking&&!motion.isStunned){result.chest+=Math.sin(time/1350+motion.seed%7)*.01;result.pelvisX+=Math.sin(time/3100+motion.seed%5)*.4;result.handShoulder-=idleWeight*.23;result.handElbow-=idleWeight*.5;result.handWrist-=idleWeight*.4;result.head+=idleWeight*.09;}
 if(motion.isStunned){result.pelvisY+=3;result.chest-=.06;result.head+=.12;result.handShoulder+=.1;}
 return {...result,idleWeight};
}
