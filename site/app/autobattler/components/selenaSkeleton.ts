import type Phaser from 'phaser';
import {selenaArtMarks as marks} from './selenaArt';
import {paintedArm,paintedLeg,placePaintedLeg,holdPaintedItem} from './paintedBodyParts';
import {sourcePoint,sourceLocalPoint} from './paintedLimb';
import {rigTextureAppearance} from './rigTextureAppearance';
import {boundedArmContact} from '../model/boundedArmContact';
import {boundedThrustContact} from '../model/boundedThrustContact';
import type {ContactPoint} from '../model/weaponContact';

export const selenaProportions={pelvisY:-62,leg:27,halfStance:14,upper:22,forearm:18};
export function selenaSkeleton(scene:Phaser.Scene,size:number,tone:number){
 const rig=scene.add.container(0,0).setScale(size/150),pelvis=scene.add.container(0,-62),chest=scene.add.container(0,-22),neck=scene.add.container(0,-30),images:Phaser.GameObjects.Image[]=[];
 function image(name:string){const sprite=scene.add.image(0,0,'selena-anatomy',name).setTint(tone).setData('contactBody',!['coat','skirtNear','skirtFar','belt','collar'].includes(name));images.push(sprite);return sprite;}
 function leg(near:boolean){const suffix=near?'Near':'Far';return paintedLeg(scene,{thigh:image(`thigh${suffix}`),calf:image(`calf${suffix}`),shoe:image(`boot${suffix}`)},{thigh:marks[`thigh${suffix}`],calf:marks[`calf${suffix}`],boot:marks[`boot${suffix}`]},{hipX:near?-9:9,length:27,soleOffset:near?12:10});}
 function arm(main:boolean){const suffix=main?'Far':'Near';return paintedArm(scene,{upper:image(`upper${suffix}`),fore:image(`fore${suffix}`),hand:image(main?'grip':'openHand')},{upper:marks[`upper${suffix}`],fore:marks[`fore${suffix}`],wrist:main?marks.mainWrist:marks.offWrist,palm:main?marks.mainGrip:marks.offGrip},{x:main?11:-11,y:-19,upper:22,fore:18,palmReach:5});}
 function atMark(sprite:Phaser.GameObjects.Image,point:ContactPoint,scale:number,x=0,y=0){const f=sprite.frame;return sprite.setOrigin((point.x-f.cutX)/f.width,(point.y-f.cutY)/f.height).setScale(scale).setPosition(x,y);}
 const rear=leg(false),front=leg(true),main=arm(true),off=arm(false),torso=image('torso').setDisplaySize(34,52).setOrigin(.5,.66),head=atMark(image('head'),marks.headBase,.117);
 // The chosen face already includes the complete short bob. A second hair cap
 // would double its silhouette. Limit physical contacts to face/neck source areas.
 head.setData('contactSourceRects',[{x:140,y:113,width:105,height:141},{x:98,y:235,width:83,height:41}]);
 const scarf=atMark(image('coat'),marks.scarfRoot,.16,-7,-25),collar=atMark(image('collar'),marks.collarClasp,.15,2,-22),belt=atMark(image('belt'),marks.beltRoot,.10,-2,-2),skirtNear=atMark(image('skirtNear'),marks.skirtNear,.18,0,-5),skirtFar=atMark(image('skirtFar'),marks.skirtFar,.18,0,-5);
 front.hip.add(skirtNear);rear.hip.add(skirtFar);neck.add(head);chest.add([main.shoulder,torso,collar,neck,off.shoulder]);pelvis.add([scarf,rear.hip,front.hip,belt,chest]);rig.add(pelvis);
 function weapon(isMain:boolean){const arm=isMain?main:off,sprite=holdPaintedItem(scene.add.image(0,0,'selena-equipment',isMain?'main':'off').setTint(tone).setData('contactBody',false),isMain?marks.mainHandle:marks.offHandle,arm.grip,isMain?marks.mainScale:marks.offScale).setRotation(marks.weaponRotation);arm.wrist.addAt(sprite,0);images.push(sprite);return sprite;}
 const mainBlade=weapon(true),offBlade=weapon(false);let active:'main'|'off'='main',pointContact=false,correction=[0,0,0];
 const selected=()=>active==='main'?{arm:main,blade:mainBlade,edge:marks.mainEdge}:{arm:off,blade:offBlade,edge:marks.offEdge};
 function setAction(hand:'main'|'off',point:boolean){active=hand;pointContact=point;correction=[0,0,0];}
 function aim(target:ContactPoint,weight:number,pixel=false){
  if(weight<=0)return;const {arm,blade,edge}=selected(),points=edge.map(point=>sourceLocalPoint(blade,point)),x=target.x-pelvis.x-chest.x,y=target.y-pelvis.y-chest.y,c=Math.cos(-chest.rotation),s=Math.sin(-chest.rotation),point={x:x*c-y*s,y:x*s+y*c},angles=[arm.shoulder.rotation,arm.elbow.rotation,arm.wrist.rotation];
  if(pixel){
   correction=pointContact?boundedThrustContact({shoulder:arm.shoulder,upper:22,lower:18,angles,tip:points[0]},point,weight):boundedArmContact({shoulder:arm.shoulder,upper:22,lower:18,angles,edge:points,elbowRange:[-Math.PI/2+.05,Math.PI/2-.05]},point,weight);
   arm.shoulder.rotation+=correction[0];arm.elbow.rotation+=correction[1];arm.wrist.rotation+=correction[2];return;
  }
  const a=angles[0],b=a+angles[1],r=b+angles[2],tip=points[pointContact?0:Math.floor(points.length/2)],px=-Math.sin(a)*22+Math.cos(b)*18+Math.cos(r)*tip.x-Math.sin(r)*tip.y,py=Math.cos(a)*22+Math.sin(b)*18+Math.sin(r)*tip.x+Math.cos(r)*tip.y;
  const delta=Math.atan2(point.y-arm.shoulder.y,point.x-arm.shoulder.x)-Math.atan2(py,px);arm.shoulder.rotation+=Math.max(-.4,Math.min(.4,Math.atan2(Math.sin(delta),Math.cos(delta))))*weight;
 }
 const tip=()=>{const item=selected();return sourcePoint(item.blade,item.edge[0]);},contactShape=()=>{const item=selected(),points=item.edge.map(p=>sourcePoint(item.blade,p));return pointContact?{kind:'point' as const,from:points[0],to:points[0]}:{kind:'edge' as const,from:points[0],to:points.at(-1)!,path:points};};
 const artworkGrip=()=>{const one=(arm:typeof main,blade:Phaser.GameObjects.Image,palm:ContactPoint,grip:ContactPoint)=>{const hand=sourcePoint(arm.hand,palm),handle=sourcePoint(blade,grip);return {hand,handle,error:Math.hypot(hand.x-handle.x,hand.y-handle.y)};},a=one(main,mainBlade,marks.mainGrip,marks.mainHandle),b=one(off,offBlade,marks.offGrip,marks.offHandle);return {...(active==='main'?a:b),main:a,off:b};};
 const artworkSoles=()=>[front,rear].map(limb=>({heel:sourcePoint(limb.shoe,limb.footMarks.heel),toe:sourcePoint(limb.shoe,limb.footMarks.toe)}));
 const bladeSources=()=>[sourcePoint(mainBlade,marks.mainEdge[0]),sourcePoint(offBlade,marks.offEdge[0])];
 const calibrationError=()=>Math.max(...([true,false] as const).map(isMain=>{const arm=isMain?main:off,blade=isMain?mainBlade:offBlade,p=(isMain?marks.mainEdge:marks.offEdge)[0],local=sourceLocalPoint(blade,p),predicted=arm.wrist.getWorldTransformMatrix().transformPoint(local.x,local.y),actual=sourcePoint(blade,p);return Math.hypot(predicted.x-actual.x,predicted.y-actual.y);}));
 return {rig,pelvis,chest,neck,head,scarf,collar,belt,skirtNear,skirtFar,front,rear,main,off,mainBlade,offBlade,setAction,aim,tip,bladeSources,contactShape,artworkGrip,artworkSoles,calibrationError,correction:()=>correction,placeLeg:(limb:ReturnType<typeof leg>,target:ContactPoint)=>placePaintedLeg(limb,pelvis,target),flash:(active:boolean)=>{for(const sprite of images)rigTextureAppearance(sprite,active?'flash':'color');}};
}
