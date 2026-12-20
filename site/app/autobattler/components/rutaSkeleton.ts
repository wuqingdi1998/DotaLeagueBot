import type Phaser from 'phaser';
import {rutaArtMarks as marks} from './rutaArt';
import {paintedArm,paintedLeg,placePaintedLeg,holdPaintedItem} from './paintedBodyParts';
import {sourcePoint} from './paintedLimb';
import {rigTextureAppearance} from './rigTextureAppearance';
import type {ContactPoint} from '../model/weaponContact';

export const rutaProportions={pelvisY:-65,leg:28,halfStance:12,upper:22,forearm:18};
export function rutaSkeleton(scene:Phaser.Scene,size:number,tone:number){
 const rig=scene.add.container(0,0).setScale(size/150),pelvis=scene.add.container(0,rutaProportions.pelvisY),chest=scene.add.container(0,-22),neck=scene.add.container(0,-34),images:Phaser.GameObjects.Image[]=[];
 function image(name:string){const sprite=scene.add.image(0,0,'ruta-anatomy',name).setTint(tone).setData('contactBody',!['hair','coat','robeNear','robeFar','mantle','satchel'].includes(name));images.push(sprite);return sprite;}
 function leg(near:boolean){const suffix=near?'Near':'Far';return paintedLeg(scene,{thigh:image(`thigh${suffix}`),calf:image(`calf${suffix}`),shoe:image(`boot${suffix}`)},{thigh:marks[`thigh${suffix}`],calf:marks[`calf${suffix}`],boot:marks[`boot${suffix}`]},{hipX:near?-9:9,length:28,soleOffset:near?12:10});}
 function arm(main:boolean){const suffix=main?'Far':'Near';return paintedArm(scene,{upper:image(`upper${suffix}`),fore:image(`fore${suffix}`),hand:image(main?'grip':'openHand')},{upper:marks[`upper${suffix}`],fore:marks[`fore${suffix}`],wrist:main?marks.mainWrist:marks.offWrist,palm:main?marks.mainGrip:marks.offPalm},{x:main?13:-14,y:-19,upper:22,fore:18,palmReach:main?5.4:3.8});}
 function atMark(sprite:Phaser.GameObjects.Image,point:ContactPoint,scale:number,x=0,y=0){const f=sprite.frame;return sprite.setOrigin((point.x-f.cutX)/f.width,(point.y-f.cutY)/f.height).setScale(scale).setPosition(x,y);}
 const rear=leg(false),front=leg(true),main=arm(true),off=arm(false),torso=image('torso').setDisplaySize(34,51).setOrigin(.5,.66),head=image('head').setDisplaySize(25,32).setOrigin(.52,.78);
 const hair=atMark(image('hair'),marks.hairRoot,.215,-7,-16).setRotation(-.3),mantle=atMark(image('mantle'),marks.mantleClasp,42/249,8,-28),coat=image('coat').setDisplaySize(52,53).setOrigin(.6,.03).setPosition(-8,-5);
 const robeNear=atMark(image('robeNear'),marks.robeNear,.19,2,-7),robeFar=atMark(image('robeFar'),marks.robeFar,.19,-2,-7),satchel=image('satchel').setDisplaySize(13,15).setOrigin(.45,.1).setPosition(13,-15);
 front.hip.add(robeNear);rear.hip.add(robeFar);neck.add([hair,head]);chest.add([main.shoulder,torso,mantle,neck,off.shoulder]);pelvis.add([coat,rear.hip,front.hip,chest,satchel]);rig.add(pelvis);
 const staff=holdPaintedItem(scene.add.image(0,0,'ruta-staff').setTint(tone).setData('contactBody',false),marks.staffGrip,main.grip,marks.staffScale);main.wrist.addAt(staff,0);images.push(staff);
 const artworkGrip=()=>{const hand=sourcePoint(main.hand,marks.mainGrip),handle=sourcePoint(staff,marks.staffGrip);return {hand,handle,error:Math.hypot(hand.x-handle.x,hand.y-handle.y)};};
 const artworkSoles=()=>[front,rear].map(limb=>({heel:sourcePoint(limb.shoe,limb.footMarks.heel),toe:sourcePoint(limb.shoe,limb.footMarks.toe)}));
 return {rig,pelvis,chest,neck,head,hair,mantle,coat,satchel,robeNear,robeFar,front,rear,main,off,staff,artworkGrip,artworkSoles,tip:()=>sourcePoint(staff,marks.staffEmission),staffButt:()=>sourcePoint(staff,marks.staffButt),placeLeg:(limb:ReturnType<typeof leg>,target:ContactPoint)=>placePaintedLeg(limb,pelvis,target),flash:(active:boolean)=>{for(const sprite of images)rigTextureAppearance(sprite,active?'flash':'color');}};
}
