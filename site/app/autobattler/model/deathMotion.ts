import {clamp,smooth,combatTiming} from './combatPresentation';
const profiles:Record<string,{duration:number;fall:number;sink:number;rest:number}>={
 bastion:{duration:1350,fall:.88,sink:5,rest:1350},
 iskra:{duration:1000,fall:1.1,sink:9,rest:1150},
 ruta:{duration:1250,fall:.78,sink:7,rest:1350},
 orion:{duration:1300,fall:.94,sink:6,rest:1150},
 selena:{duration:900,fall:1.15,sink:8,rest:1150},
};
/** Each silhouette settles once; all pose clocks stop at the landing. */
export function deathMotion(age:number,hero?:string){
 const profile=hero?profiles[hero]:undefined,duration=profile?.duration??combatTiming.death;
 const progress=clamp(age/duration),collapse=smooth((progress-.04)/.48),fall=smooth((progress-.2)/.65);
 const landing=clamp((progress-.8)/.2),rest=profile?.rest??1400;
 return {collapse,fall:fall*(profile?.fall??1),vertical:-fall*(profile?.sink??9)-Math.sin(landing*Math.PI)*3,
  alpha:1-smooth((age-rest)/800),dust:age>=duration*.78&&age<duration*1.2?Math.sin((age-duration*.78)/(duration*.42)*Math.PI):0,
  poseAge:Math.min(age,duration)};
}
