import type Phaser from 'phaser';
import {iskraArtMarks as marks} from './iskraArt';
import {paintedLimb,sourcePoint} from './paintedLimb';
import {rigTextureAppearance} from './rigTextureAppearance';
import {solveBastionLeg} from '../model/bastionGait';
import {boundedArmContact} from '../model/boundedArmContact';
import type {ContactPoint} from '../model/weaponContact';

export const iskraProportions={pelvisY:-64,leg:26,halfStance:13,upper:22,forearm:18};
export function iskraSkeleton(scene:Phaser.Scene,size:number,tone:number){
 const rig=scene.add.container(0,0).setScale(size/150),pelvis=scene.add.container(0,iskraProportions.pelvisY),chest=scene.add.container(0,-22),neck=scene.add.container(0,-34),images:Phaser.GameObjects.Image[]=[];
 function image(name:string,width?:number,height?:number,ox=.5,oy=.5){const sprite=scene.add.image(0,0,'iskra-anatomy',name).setTint(tone).setOrigin(ox,oy).setData('contactBody',name!=='coat'&&name!=='hair');if(width&&height)sprite.setDisplaySize(width,height);images.push(sprite);return sprite;}
 function leg(near:boolean){
  const suffix=near?'Near':'Far',hip=scene.add.container(near?-9:9,0),knee=scene.add.container(0,26),ankle=scene.add.container(0,26),footMarks=near?marks.bootNear:marks.bootFar;
  const thigh=paintedLimb(image(`thigh${suffix}`),marks[`thigh${suffix}`][0],marks[`thigh${suffix}`][1],26,'down'),calf=paintedLimb(image(`calf${suffix}`),marks[`calf${suffix}`][0],marks[`calf${suffix}`][1],26,'down'),shoe=image(`boot${suffix}`),frame=shoe.frame;
  const scale=(near?12:10)/(footMarks.heel.y-footMarks.ankle.y);shoe.setOrigin((footMarks.ankle.x-frame.cutX)/frame.width,(footMarks.ankle.y-frame.cutY)/frame.height).setScale(scale);
  ankle.add(shoe);knee.add([calf,ankle]);hip.add([thigh,knee]);return {hip,knee,ankle,shoe,footMarks,soleOffset:near?12:10};
 }
 function arm(main:boolean){
  const suffix=main?'Near':'Far',shoulder=scene.add.container(main?-14:13,-19),elbow=scene.add.container(0,22),wrist=scene.add.container(18,0);
  const upper=paintedLimb(image(`upper${suffix}`),marks[`upper${suffix}`][0],marks[`upper${suffix}`][1],22,'down'),fore=paintedLimb(image(`fore${suffix}`),marks[`fore${suffix}`][0],marks[`fore${suffix}`][1],18,'right'),hand=image(main?'grip':'openHand');
  const origin=main?marks.handWrist:{x:1009,y:482},frame=hand.frame;hand.setScale(main?.052:.048).setOrigin((origin.x-frame.cutX)/frame.width,(origin.y-frame.cutY)/frame.height);
  wrist.add(hand);elbow.add([fore,wrist]);shoulder.add([upper,elbow]);return {shoulder,elbow,wrist,hand};
 }
 const rear=leg(false),front=leg(true),main=arm(true),off=arm(false),coat=image('coat',48,53,.5,.03),torso=image('torso',34,51,.5,.66),hair=image('hair',32,42,.90,.09),head=image('head',25,32,.52,.78);
 hair.setPosition(-4,-18);neck.add([hair,head]);chest.add([off.shoulder,torso,neck,main.shoulder]);coat.setPosition(-2,-2);pelvis.add([coat,rear.hip,front.hip,chest]);rig.add(pelvis);
 const grip={x:(marks.handGrip.x-marks.handWrist.x)*main.hand.scaleX,y:(marks.handGrip.y-marks.handWrist.y)*main.hand.scaleY};
 const sword=scene.add.image(grip.x,grip.y,'iskra-sword').setFlipX(true).setOrigin(1-marks.swordGrip.x/1024,marks.swordGrip.y/1536).setScale(84/1395).setTint(tone).setData('contactBody',false);images.push(sword);main.wrist.addAt(sword,0);
 const edge=marks.bladeEdge.map(point=>({x:grip.x+(marks.swordGrip.x-point.x)*sword.scaleX,y:grip.y+(point.y-marks.swordGrip.y)*sword.scaleY}));
 const chain=()=>({shoulder:{x:main.shoulder.x,y:main.shoulder.y},upper:22,lower:18,angles:[main.shoulder.rotation,main.elbow.rotation,main.wrist.rotation],edge});
 const chestPoint=(point:ContactPoint)=>{const x=point.x-pelvis.x-chest.x,y=point.y-pelvis.y-chest.y,c=Math.cos(-chest.rotation),s=Math.sin(-chest.rotation);return {x:x*c-y*s,y:x*s+y*c};};
 let correction=[0,0,0];
 function aim(target:ContactPoint,weight:number,isPixel=false){
  const point=chestPoint(target),arm=chain();
  if(isPixel){correction=boundedArmContact(arm,point,weight);main.shoulder.rotation+=correction[0];main.elbow.rotation+=correction[1];main.wrist.rotation+=correction[2];return;}
  const a=arm.angles[0],b=a+arm.angles[1],c=b+arm.angles[2],middle=edge[Math.floor(edge.length/2)],x=-Math.sin(a)*22+Math.cos(b)*18+Math.cos(c)*middle.x-Math.sin(c)*middle.y,y=Math.cos(a)*22+Math.sin(b)*18+Math.sin(c)*middle.x+Math.cos(c)*middle.y,delta=Math.atan2(point.y-arm.shoulder.y,point.x-arm.shoulder.x)-Math.atan2(y,x);
  main.shoulder.rotation+=Math.max(-.5,Math.min(.5,Math.atan2(Math.sin(delta),Math.cos(delta))))*weight;
 }
 function placeLeg(limb:ReturnType<typeof leg>,target:ContactPoint){const solution=solveBastionLeg(target.x-pelvis.x-limb.hip.x,target.y-limb.soleOffset-pelvis.y,26);limb.hip.rotation=solution.hip;limb.knee.rotation=solution.knee;limb.ankle.rotation=solution.ankle;return solution.reachError;}
 const contactShape=()=>{const matrix=main.wrist.getWorldTransformMatrix(),path=edge.map(point=>matrix.transformPoint(point.x,point.y));return {kind:'edge' as const,from:path[0],to:path.at(-1)!,path};};
 const artworkGrip=()=>{const hand=sourcePoint(main.hand,marks.handGrip),handle=sourcePoint(sword,marks.swordGrip);return {hand,handle,error:Math.hypot(hand.x-handle.x,hand.y-handle.y)};};
 const artworkSoles=()=>[front,rear].map(limb=>({heel:sourcePoint(limb.shoe,limb.footMarks.heel),toe:sourcePoint(limb.shoe,limb.footMarks.toe)}));
 return {rig,pelvis,chest,neck,head,hair,coat,front,rear,main,off,sword,aim,placeLeg,contactShape,artworkGrip,artworkSoles,correction:()=>correction,tip:()=>sourcePoint(sword,marks.bladeEdge.at(-1)!),flash:(active:boolean)=>{for(const sprite of images)rigTextureAppearance(sprite,active?'flash':'color');}};
}
