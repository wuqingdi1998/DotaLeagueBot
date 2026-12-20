import type Phaser from 'phaser';
import type {ContactPoint} from '../model/weaponContact';
import {solveBastionLeg} from '../model/bastionGait';
import {paintedLimb,sourceLocalPoint} from './paintedLimb';

type JointPair=readonly [ContactPoint,ContactPoint];
export interface PaintedBootMarks{ankle:ContactPoint;heel:ContactPoint;toe:ContactPoint}
interface LegParts{thigh:Phaser.GameObjects.Image;calf:Phaser.GameObjects.Image;shoe:Phaser.GameObjects.Image}

/** The painted sole, rather than its rectangular crop, defines the ankle support. */
export function paintedLeg(scene:Phaser.Scene,parts:LegParts,marks:{thigh:JointPair;calf:JointPair;boot:PaintedBootMarks},options:{hipX:number;length:number;soleOffset:number}){
 const {length,soleOffset}=options,hip=scene.add.container(options.hipX,0),knee=scene.add.container(0,length),ankle=scene.add.container(0,length);
 paintedLimb(parts.thigh,...marks.thigh,length,'down');paintedLimb(parts.calf,...marks.calf,length,'down');
 const {ankle:joint,heel,toe}=marks.boot,angle=Math.atan2(toe.y-heel.y,toe.x-heel.x),vertical=(heel.y-joint.y)*Math.cos(angle)-(heel.x-joint.x)*Math.sin(angle),frame=parts.shoe.frame;
 if(vertical<=0)throw new Error('Painted ankle must be above its heel/toe support');
 parts.shoe.setOrigin((joint.x-frame.cutX)/frame.width,(joint.y-frame.cutY)/frame.height).setScale(soleOffset/vertical).setRotation(-angle);
 ankle.add(parts.shoe);knee.add([parts.calf,ankle]);hip.add([parts.thigh,knee]);
 return {...parts,hip,knee,ankle,length,soleOffset,footMarks:marks.boot};
}

export function placePaintedLeg(limb:ReturnType<typeof paintedLeg>,pelvis:ContactPoint,target:ContactPoint){
 const solution=solveBastionLeg(target.x-pelvis.x-limb.hip.x,target.y-limb.soleOffset-pelvis.y,limb.length);
 limb.hip.rotation=solution.hip;limb.knee.rotation=solution.knee;limb.ankle.rotation=solution.ankle;return solution.reachError;
}

/** Wrist-to-palm calibration keeps the gripping fist aligned with its forearm. */
export function paintedArm(scene:Phaser.Scene,parts:{upper:Phaser.GameObjects.Image;fore:Phaser.GameObjects.Image;hand:Phaser.GameObjects.Image},marks:{upper:JointPair;fore:JointPair;wrist:ContactPoint;palm:ContactPoint},options:{x:number;y:number;upper:number;fore:number;palmReach:number}){
 const shoulder=scene.add.container(options.x,options.y),elbow=scene.add.container(0,options.upper),wrist=scene.add.container(options.fore,0);
 paintedLimb(parts.upper,...marks.upper,options.upper,'down');paintedLimb(parts.fore,...marks.fore,options.fore,'right');paintedLimb(parts.hand,marks.wrist,marks.palm,options.palmReach,'right');
 wrist.add(parts.hand);elbow.add([parts.fore,wrist]);shoulder.add([parts.upper,elbow]);
 return {...parts,shoulder,elbow,wrist,grip:sourceLocalPoint(parts.hand,marks.palm)};
}

export function holdPaintedItem(image:Phaser.GameObjects.Image,sourceGrip:ContactPoint,handGrip:ContactPoint,scale:number){
 const frame=image.frame,x=sourceGrip.x-frame.cutX,y=sourceGrip.y-frame.cutY;
 image.setOrigin((image.flipX?frame.width-x:x)/frame.width,(image.flipY?frame.height-y:y)/frame.height).setPosition(handGrip.x,handGrip.y).setScale(scale);
 return image;
}
