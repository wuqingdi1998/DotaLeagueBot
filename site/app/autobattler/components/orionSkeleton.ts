import type Phaser from 'phaser';
import {orionArtMarks as marks} from './orionArt';
import {paintedArm,paintedLeg,placePaintedLeg,holdPaintedItem} from './paintedBodyParts';
import {sourcePoint,sourceLocalPoint} from './paintedLimb';
import {rigTextureAppearance} from './rigTextureAppearance';
import {boundedThrustContact} from '../model/boundedThrustContact';
import type {ContactPoint} from '../model/weaponContact';

export const orionProportions={pelvisY:-64,leg:27,halfStance:14,upper:22,forearm:18};
export function orionSkeleton(scene:Phaser.Scene,size:number,tone:number){
 const rig=scene.add.container(0,0).setScale(size/150),pelvis=scene.add.container(0,-64),chest=scene.add.container(0,-22),neck=scene.add.container(0,-34),images:Phaser.GameObjects.Image[]=[];
 function image(name:string){const sprite=scene.add.image(0,0,'orion-anatomy',name).setTint(tone).setData('contactBody',!['hair','coat','tabard','tassetNear','tassetFar','collar'].includes(name));images.push(sprite);return sprite;}
 function leg(near:boolean){const suffix=near?'Near':'Far';return paintedLeg(scene,{thigh:image(`thigh${suffix}`),calf:image(`calf${suffix}`),shoe:image(`boot${suffix}`)},{thigh:marks[`thigh${suffix}`],calf:marks[`calf${suffix}`],boot:marks[`boot${suffix}`]},{hipX:near?-10:10,length:27,soleOffset:near?12:10});}
 function arm(main:boolean){const suffix=main?'Far':'Near';return paintedArm(scene,{upper:image(`upper${suffix}`),fore:image(`fore${suffix}`),hand:image(main?'grip':'openHand')},{upper:marks[`upper${suffix}`],fore:marks[`fore${suffix}`],wrist:main?marks.mainWrist:marks.offWrist,palm:main?marks.mainGrip:marks.offPalm},{x:main?13:-24,y:-19,upper:22,fore:18,palmReach:5});}
 function atMark(sprite:Phaser.GameObjects.Image,point:ContactPoint,scale:number,x=0,y=0){const f=sprite.frame;return sprite.setOrigin((point.x-f.cutX)/f.width,(point.y-f.cutY)/f.height).setScale(scale).setPosition(x,y);}
 const rear=leg(false),front=leg(true),main=arm(true),off=arm(false),torso=image('torso').setDisplaySize(36,57).setOrigin(.5,.67),head=image('head').setDisplaySize(27,40).setOrigin(.52,.75);
 const hair=atMark(image('hair'),marks.plumeRoot,.15,-2,-20),coat=atMark(image('coat'),marks.capeClasp,.24,-5,-29),tabard=atMark(image('tabard'),marks.tabardRoot,.20,1,-4),collar=atMark(image('collar'),marks.collarClasp,.14,0,-24);
 const tassetNear=image('tassetNear').setDisplaySize(18,30).setOrigin(.5,.05),tassetFar=image('tassetFar').setDisplaySize(16,28).setOrigin(.5,.05);front.hip.add(tassetNear);rear.hip.add(tassetFar);
 neck.add([hair,head]);chest.add([main.shoulder,torso,collar,neck,off.shoulder]);pelvis.add([coat,rear.hip,tabard,front.hip,chest]);rig.add(pelvis);
 const spear=holdPaintedItem(scene.add.image(0,0,'orion-equipment','spear').setTint(tone).setData('contactBody',false),marks.spearGrip,main.grip,marks.spearScale),shield=holdPaintedItem(scene.add.image(0,0,'orion-equipment','shield').setTint(tone).setData('contactBody',false),marks.shieldGrip,off.grip,marks.shieldScale);
 main.wrist.addAt(spear,0);off.wrist.add(shield);images.push(spear,shield);
 let correction=[0,0,0];
 const localTip=()=>sourceLocalPoint(spear,marks.spearTip);
 function aim(target:ContactPoint,weight:number){
  correction=[0,0,0];if(weight<=0)return;
  const x=target.x-pelvis.x-chest.x,y=target.y-pelvis.y-chest.y,c=Math.cos(-chest.rotation),s=Math.sin(-chest.rotation);
  correction=boundedThrustContact({shoulder:main.shoulder,upper:22,lower:18,angles:[main.shoulder.rotation,main.elbow.rotation,main.wrist.rotation],tip:localTip()},{x:x*c-y*s,y:x*s+y*c},weight);
  main.shoulder.rotation+=correction[0];main.elbow.rotation+=correction[1];main.wrist.rotation+=correction[2];
 }
 const tip=()=>sourcePoint(spear,marks.spearTip),shieldTip=()=>sourcePoint(shield,{x:423,y:628}),artworkSoles=()=>[front,rear].map(limb=>({heel:sourcePoint(limb.shoe,limb.footMarks.heel),toe:sourcePoint(limb.shoe,limb.footMarks.toe)}));
 const artworkGrip=()=>{const hand=sourcePoint(main.hand,marks.mainGrip),handle=sourcePoint(spear,marks.spearGrip),offHand=sourcePoint(off.hand,marks.offPalm),shieldHandle=sourcePoint(shield,marks.shieldGrip);return {hand,handle,error:Math.hypot(hand.x-handle.x,hand.y-handle.y),shield:{hand:offHand,handle:shieldHandle,error:Math.hypot(offHand.x-shieldHandle.x,offHand.y-shieldHandle.y)}};};
 const tipCalibrationError=()=>{const p=localTip(),predicted=main.wrist.getWorldTransformMatrix().transformPoint(p.x,p.y),actual=tip();return Math.hypot(predicted.x-actual.x,predicted.y-actual.y);};
 return {rig,pelvis,chest,neck,head,hair,coat,tabard,collar,tassetNear,tassetFar,front,rear,main,off,spear,shield,tip,shieldTip,tipOffset:localTip,tipCalibrationError,butt:()=>sourcePoint(spear,marks.spearButt),artworkGrip,artworkSoles,aim,correction:()=>correction,contactShape:()=>({kind:'point' as const,from:tip(),to:tip()}),placeLeg:(limb:ReturnType<typeof leg>,target:ContactPoint)=>placePaintedLeg(limb,pelvis,target),flash:(active:boolean)=>{for(const sprite of images)rigTextureAppearance(sprite,active?'flash':'color');}};
}
