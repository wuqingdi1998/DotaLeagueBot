import {smooth} from './combatPresentation';
const poses={
 bastion:{frontHip:.45,rearHip:-.15,frontKnee:1.25,rearKnee:1.35,torso:.25,neck:.15,shoulder:.25,elbow:.9,guard:-.9,guardElbow:.9},
 iskra:{frontHip:-.35,rearHip:.25,frontKnee:1.1,rearKnee:.65,torso:-.1,neck:.5,shoulder:.55,elbow:.35,guard:.25,guardElbow:.7},
 ruta:{frontHip:.15,rearHip:.35,frontKnee:1.4,rearKnee:1.5,torso:.5,neck:.25,shoulder:-.2,elbow:1,guard:.5,guardElbow:1.1},
 selena:{frontHip:-.8,rearHip:.55,frontKnee:1.45,rearKnee:.95,torso:-.18,neck:.4,shoulder:.9,elbow:1.1,guard:-.6,guardElbow:1.2},
};
export function deathJoints(hero:keyof typeof poses,progress:number){
 const pose=poses[hero],knees=smooth(progress/.6),settle=smooth((progress-.15)/.85);
 return {...pose,frontHip:pose.frontHip*knees,rearHip:pose.rearHip*knees,frontKnee:pose.frontKnee*knees,rearKnee:pose.rearKnee*knees,torso:pose.torso*settle,neck:pose.neck*settle,shoulder:pose.shoulder*settle,elbow:pose.elbow*settle,guard:pose.guard*settle,guardElbow:pose.guardElbow*settle};
}
