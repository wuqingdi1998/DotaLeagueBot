import {heroWeapon} from '@/lib/autobattler/weaponProfiles';
import {rigTextureAppearance} from './rigTextureAppearance';
import {turnHead} from './turnHead';
import {walkingLeg,plantedWalk} from './plantedWalk';
import type {BastionMotion} from '../model/bastionMotion';
import type {AuthoredMotion} from '../model/authoredMotion';
import type {GaitGround} from '../model/bastionGait';
import {blendAngle,solveWeaponChain,solveWeaponCut,weaponTips,type ContactPoint} from '../model/weaponContact';
import {deathJoints} from '../model/deathJoints';
import type Phaser from 'phaser';
export interface RigPose {stride:number;isWalking:boolean;attack:number;cast:number;hit:number;death:number;time:number;aim?:number;fallAngle?:number;contact?:ContactPoint;authoredContact?:ContactPoint;authoredShieldContact?:ContactPoint;pixelContact?:boolean;contactAlong?:number;contactHeight?:number;shieldContact?:ContactPoint;bastion?:BastionMotion;authoredMotion?:AuthoredMotion;ground?:GaitGround;locomotionGround?:GaitGround;isReducedMotion?:boolean;isDead?:boolean;isTurning?:boolean;turnProgress?:number;attackHand?:'main'|'off';actionId?:string;attackVariant?:number}

/** Shoulder/elbow and hip/knee chains use overlapping artwork around each pivot. */
export function createHumanoidRig(scene:Phaser.Scene,hero:'bastion'|'iskra'|'selena'|'ruta',size:number,tone=0xffffff){
 const rig=scene.add.container(0,0).setScale(size/150),texture=`${hero}-cutout`,isTank=hero==='bastion',isDual=hero==='selena',isCaster=hero==='ruta',isSword=hero==='iskra';
 const images:Phaser.GameObjects.Image[]=[];
 function part(name:string,x:number,y:number,width:number,height:number,ox=.5,oy=.5){
  const image=scene.add.image(x,y,texture,name).setOrigin(ox,oy).setDisplaySize(width,height);image.setTint(tone).setData('contactBody',!['cape','weapon','accessory'].includes(name));images.push(image);return image;
 }
 const cape=part('cape',-11,-86,isTank?65:48,isTank?70:55,.12,.08);
 const rear=walkingLeg(scene,texture,11,-43),front=walkingLeg(scene,texture,-11,-43);
 const weaponArm=scene.add.container(isTank?-18:16,-83),weaponElbow=scene.add.container(0,20);
 const wrist=isSword?scene.add.container(18.4,0):undefined;
 if(isSword){const atlas=scene.textures.get(texture);if(!atlas.has('forearmBody')){atlas.add('forearmBody',0,471,551,205,143);atlas.add('grippingHand',0,650,551,120,143);}}
 const weapon=part('weapon',wrist?0:22,0,isCaster?29:isTank?28:42,isCaster?112:isTank?67:78,isSword?.328:.5,isCaster?.52:isSword?.886:.87);
 if(wrist){wrist.add([weapon,part('grippingHand',0,0,27*120/299,16,.5,.49)]);weaponElbow.add([part('forearmBody',0,0,27*205/299,16,.12*299/205,.5),wrist]);}
 else weaponElbow.add([weapon,part('forearm',0,0,27,16,.12,.5)]);
 weaponArm.add([part('upperArm',0,0,isTank?29:23,33,.5,.15),weaponElbow]);
 let guardItem:Phaser.GameObjects.Image|undefined;
 const guard=scene.add.container(isTank?19:-16,-83),guardElbow=scene.add.container(0,20);
 guard.add([part('upperArm',0,0,isTank?29:23,33,.5,.15),guardElbow]);
 guardElbow.add(part('forearm',0,0,25,16,.12,.5));
 if(isDual){guardItem=part('accessory',20,0,34,62,.5,.87);guardElbow.add(guardItem);}
 if(isTank)guardElbow.add(part('accessory',13,-3,49,65,.48,.45));
 const torso=part('torso',0,-68,isTank?58:47,65),neck=scene.add.container(-1,-107);
 const hair=isTank||isDual?undefined:part('accessory',-16,-5,65,77,.88,.12);
 if(hair)neck.add(hair);
 const head=part('head',0,0,isTank?59:50,isTank?61:53,.5,.57);neck.add(head);
 const turning=turnHead(scene,hero,neck,[head,...(hair?[hair]:[])],0,0,isTank?59:50,isTank?61:53);turning.image.setTint(tone);images.push(turning.image);
 rig.add([cape,rear.hip,weaponArm,front.hip,torso,neck,guard]);
 const walk=plantedWalk([front,rear],hero);let activeHand:'main'|'off'='main',lastAction='';
 if(!isTank){rig.bringToTop(weaponArm);rig.bringToTop(neck);}
 function pose(pose:RigPose){
  activeHand=pose.attackHand??'main';lastAction=pose.actionId??'';
  const style=heroWeapon(hero)!;
  const {attack,cast,hit,death,time}=pose,aim=(pose.aim??0)*Math.max(0,attack,cast),step=pose.isWalking?walk.step():0;
  const fallen=deathJoints(hero,death);
  for(const [limb,sign] of [[front,1],[rear,-1]] as const){
   limb.hip.x=(sign===1?-12:10)+Math.max(0,attack)*(sign===1?(isTank?4:8):-2);
   limb.hip.rotation=step*sign*.48+(sign===1?fallen.frontHip:fallen.rearHip)+Math.max(0,attack)*sign*.12;
   limb.knee.rotation=Math.max(0,-step*sign)*.85+(sign===1?fallen.frontKnee:fallen.rearKnee);
  }
  const phase=isTank?0:isDual?2.3:isCaster?4.1:1.2;
  const breath=death>0?0:Math.sin(time/620+phase)*.018;
  torso.y=-68+(death>0?0:Math.sin(time/620+phase)*.8);
  torso.rotation=step*style.bodySway+attack*.16+cast*.07-hit*.08+fallen.torso;
  torso.x=step*1.5;
  const primary=activeHand==='main'?attack:0,secondary=isDual&&activeHand==='off'?attack:0;
  weaponArm.x=(isCaster?22:16)+step*1.5;
  weaponArm.rotation=isCaster?-.08-primary*.35-cast*.45:-step*style.armSwing-primary*1.05-cast*.55+hit*.15+fallen.shoulder+aim;
  weaponElbow.rotation=-.22+primary*.55-cast*.35+fallen.elbow;
  const wristAngle=isCaster?.05-primary*.12-cast*.15:.1+primary*1.65+cast*.4;
  if(wrist){wrist.rotation=wristAngle;weapon.rotation=0;}else weapon.rotation=wristAngle;
  guard.rotation=step*style.armSwing*.7+(isDual?-secondary*.9+cast*.4:primary*.25)+fallen.guard;
  guardElbow.rotation=-.2+(isDual?secondary*.65-cast*.3:primary*.35)+fallen.guardElbow;
  if(guardItem)guardItem.rotation=.15+secondary*1.5;
  neck.rotation=-step*.035+attack*.04+hit*.13+fallen.neck;
  cape.rotation=breath+step*.12-attack*.15+death*.2;
  if(hair)hair.rotation=breath*2-step*.15-attack*.25+hit*.15-death*.65;
  guard.x=(isTank?19:-16)*(1-death*.8)+step*1.5;cape.x=-11+step*1.5;
  if(death>0){const angle=Math.PI/2-(pose.fallAngle??0);if(wrist)wrist.rotation=wrist.rotation*(1-death)+(angle-weaponArm.rotation-weaponElbow.rotation)*death;else weapon.rotation=weapon.rotation*(1-death)+(angle-weaponArm.rotation-weaponElbow.rotation)*death;if(guardItem)guardItem.rotation=(angle-guard.rotation-guardElbow.rotation)*death;}
  const crouch=walk.apply(pose);if(!pose.isDead&&death===0){torso.y+=crouch;neck.y=-107+crouch;cape.y=-86+crouch;weaponArm.y=-83+crouch;guard.y=-83+crouch;}
  const turn=pose.isTurning?Math.sin((pose.turnProgress??0)*Math.PI):0;
  torso.displayWidth=(isTank?58:47);neck.scaleX=1;neck.x=-1+step*.7+turn*3;torso.rotation+=turn*.06;guard.rotation-=turn*.15;weaponArm.rotation+=turn*.12;weaponArm.x*=1-turn;guard.x*=1-turn;neck.x*=1-turn;
  if(pose.contact&&!isCaster&&death===0&&activeHand==='main'){
   const fullTip=weaponTips[hero],tip=isSword?{x:fullTip.x*.78,y:fullTip.y*.78}:fullTip,preferred=[-.42,.35,-.18,.55][(pose.attackVariant??0)%4],solver=pose.actionId==='selena-sickle'?solveWeaponChain:(target:ContactPoint,shoulder:ContactPoint,elbow:ContactPoint,grip:ContactPoint,tip:ContactPoint)=>solveWeaponCut(target,shoulder,elbow,grip,tip,preferred),solution=solver(pose.contact,{x:weaponArm.x,y:weaponArm.y},{x:0,y:20},{x:wrist?18.4:22,y:0},tip);
   const contact=Math.max(0,attack,cast);
   weaponArm.rotation=blendAngle(weaponArm.rotation,solution.shoulder,contact);
   weaponElbow.rotation=blendAngle(weaponElbow.rotation,solution.elbow,contact);
   if(wrist)wrist.rotation=blendAngle(wrist.rotation,solution.wrist,contact);else weapon.rotation=blendAngle(weapon.rotation,solution.wrist,contact);
  }
  if(pose.contact&&isDual&&activeHand==='off'&&guardItem&&death===0){
   const solution=solveWeaponChain(pose.contact,{x:guard.x,y:guard.y},{x:0,y:20},{x:20,y:0},{x:(.65-.5)*34,y:(.01-.87)*62}),weight=Math.max(0,attack);
   guard.rotation=blendAngle(guard.rotation,solution.shoulder,weight);guardElbow.rotation=blendAngle(guardElbow.rotation,solution.elbow,weight);guardItem.rotation=blendAngle(guardItem.rotation,solution.wrist,weight);rig.bringToTop(guard);
  }else if(isDual)rig.bringToTop(weaponArm);
  turning.apply(pose);
  if(isTank){rig.bringToTop(Math.abs(attack)>.02||(pose.contact&&cast>.02)?weaponArm:guard);rig.bringToTop(neck);}
 }
 function flash(isFlashing:boolean){for(const image of images)if(image.visible)rigTextureAppearance(image,isFlashing?'flash':'color');}
 const tip=()=>{if(activeHand==='off'&&guardItem)return guardItem.getWorldTransformMatrix().transformPoint((.65-.5)*34/guardItem.scaleX,(.01-.87)*62/guardItem.scaleY);const point=hero==='ruta'?{x:0,y:-.52*112}:weaponTips[hero];return point?weapon.getWorldTransformMatrix().transformPoint(point.x/weapon.scaleX,point.y/weapon.scaleY):undefined;};
 const contactShape=()=>{if(activeHand==='main'&&lastAction==='selena-sickle'){const end=tip();return end?{kind:'point' as const,from:end,to:end}:undefined;}const item=activeHand==='off'&&guardItem?guardItem:weapon,end=tip(),matrix=item.getWorldTransformMatrix();return end?{kind:'edge' as const,from:matrix.transformPoint(0,-(activeHand==='off'?62:78)*.20/item.scaleY),to:end}:undefined;};
 const gripDiagnostics=()=>wrist?{hand:wrist.getWorldTransformMatrix().transformPoint(0,0),handle:weapon.getWorldTransformMatrix().transformPoint(0,0),wrist:wrist.rotation}:undefined;
 return {rig,pose,flash,tip,contactShape,gripDiagnostics,saveState:walk.saveState,restoreState:walk.restoreState,walkDiagnostics:walk.diagnostics};
}
