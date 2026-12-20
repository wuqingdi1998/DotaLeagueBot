import {turnHead} from './turnHead';
import type {RigPose} from './humanoidRig';
import {walkingLeg,plantedWalk} from './plantedWalk';
import {solveWeaponArm,weaponTips} from '../model/weaponContact';
import type PhaserType from 'phaser';

export function createOrionRig(scene:PhaserType.Scene,size:number,tone=0xffffff){
 const rig=scene.add.container(0,0).setScale(size/150);
 const part=(name:string,x:number,y:number,width:number,height:number,ox=.5,oy=.5)=>
  scene.add.image(x,y,'orion-cutout',name).setOrigin(ox,oy).setDisplaySize(width,height).setTint(tone).setData('contactBody',!['cape','spear','shield'].includes(name));
 const cape=part('cape',-10,-82,61,51,.21,.14);
 const rear=walkingLeg(scene,'orion-cutout',11,-41,24,20),front=walkingLeg(scene,'orion-cutout',-11,-41,24,20),walk=plantedWalk([front,rear],'orion');
 const upper=scene.add.container(16,-72),elbow=scene.add.container(7,19);
 const spear=part('spear',20,3,65,76,.36,.64);
 elbow.add([spear,part('forearm',0,0,26,17,.12,.5)]);
 upper.add([part('upperArm',0,0,25,31,.45,.18),elbow]);
 const guard=scene.add.container(-16,-69),guardElbow=scene.add.container(0,19);
 guard.add([part('upperArm',0,0,25,31,.45,.18),guardElbow]);
 guardElbow.add([part('forearm',0,0,26,17,.12,.5),part('shield',-11,1,49,54)]);
 const torso=part('torso',-3,-62,54,58),head=part('head',-7,-99,62,60,.55,.55);
 rig.add([cape,rear.hip,front.hip,upper,torso,head,guard]);
 const turning=turnHead(scene,'orion',rig,[head],-7,-99,62,71,.60);
 turning.image.setTint(tone);
 function pose(pose:RigPose){
  const {isWalking,attack,cast,death,hit,time,contact}=pose,fallAngle=pose.fallAngle??0,aim=pose.aim??0;
  const breath=death>0?0:Math.sin(time/720+3.4);
  torso.y=-62+breath*.8;head.y=-99+breath*.6;guard.y=-69+breath*.5;
  const step=isWalking?walk.step():0;
  torso.rotation=step*.015+attack*.1+cast*.04;torso.x=-3+step*.9;
  for(const [limb,direction] of [[front,1],[rear,-1]] as const){
   limb.hip.x=(direction===1?-12:9)+Math.max(0,attack)*(direction===1?9:-3)-death*(direction===1?3:-2);
   limb.hip.rotation=step*direction*.42+death*(direction===1?.7:-.3);
   limb.knee.rotation=Math.max(0,-step*direction)*.62+death*1.1;
  }
  upper.x=16+step*.9-death*26;
  upper.y=-72-Math.max(0,attack)*7+breath*.6;
  upper.rotation=-step*.2-attack*.18-cast*.55+death*.45+hit*.15;
  elbow.rotation=-.25+attack*.57+death;
  // Counter-rotate the wrist so the spear advances on its axis instead of swinging.
  spear.rotation=.82+aim*Math.max(0,attack)-upper.rotation-elbow.rotation-fallAngle*(1-death);
  if(death>0)spear.rotation=spear.rotation*(1-death)+(Math.PI/2-fallAngle-upper.rotation-elbow.rotation-.82)*death;
  guard.x=-16+step*.9+death*12;guard.rotation=step*.13+attack*.26-cast*.3+death*.3;
  guardElbow.rotation=-attack*.28+death*.8;
  head.rotation=-step*.045+attack*.06+death*.5+hit*.12;
  cape.rotation=step*.13+attack*.2+breath*.018;
  const crouch=walk.apply(pose);if(!pose.isDead&&death===0){torso.y+=crouch;head.y+=crouch;guard.y+=crouch;upper.y+=crouch;cape.y=-82+crouch;}
  const turn=pose.isTurning?Math.sin((pose.turnProgress??0)*Math.PI):0;
  torso.displayWidth=54;head.displayWidth=62;head.x=-7+turn*3;guard.rotation-=turn*.15;upper.x*=1-turn;guard.x*=1-turn;head.x*=1-turn;
  if(contact&&death===0){
   const tip=weaponTips.orion,origin={x:16,y:-72},dx=contact.x-origin.x,dy=contact.y-origin.y,distance=Math.hypot(dx,dy),axis=Math.atan2(dy,dx),weight=Math.max(0,attack,cast),reach=distance-Math.hypot(tip.x,tip.y)-(1-weight)*12;
   const hand={x:origin.x+Math.cos(axis)*reach,y:origin.y+Math.sin(axis)*reach},solution=solveWeaponArm(hand,{x:upper.x,y:upper.y},{x:7,y:19},{x:20,y:3});
   upper.rotation=solution.shoulder;elbow.rotation=solution.elbow;spear.rotation=axis-Math.atan2(tip.y,tip.x)-upper.rotation-elbow.rotation;
  }
  turning.apply(pose);
 }
 const tip=()=>spear.getWorldTransformMatrix().transformPoint(weaponTips.orion.x/spear.scaleX,weaponTips.orion.y/spear.scaleY);
 return {rig,pose,tip,saveState:walk.saveState,restoreState:walk.restoreState,walkDiagnostics:walk.diagnostics};
}
