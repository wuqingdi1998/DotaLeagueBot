import type Phaser from 'phaser';
import type {RigPose} from './humanoidRig';
import type {AuthoredMotion} from '../model/authoredMotion';
import {selenaSkeleton,selenaProportions as proportions} from './selenaSkeleton';
import {selenaClip} from '../model/selenaClips';
import {heroWeapon} from '@/lib/autobattler/weaponProfiles';
import {supportedPelvis,createBastionGait} from '../model/bastionGait';
import {bastionSupport} from '../model/bastionSupport';
import {bastionContactWeight} from '../model/bastionMotion';
import {remapGait} from '../model/remapGait';
import {finishBastionTurn} from '../model/bastionTurnSupport';
import {paintedRigBottom,warmPaintedBounds} from './bodyContact';
import {smooth} from '../model/combatPresentation';
import {paintedBodyTurn} from './paintedBodyTurn';
import {selenaTurnFrames} from './selenaArt';
import {selenaBackDeathArt} from './selenaBackDeathArt';

/** Each recorded hit has one selected dagger; the other arm keeps its own guard. */
export function createAuthoredSelenaRig(scene:Phaser.Scene,size:number,tone=0xffffff){
 const body=selenaSkeleton(scene,size,tone),gait=createBastionGait(),style={...heroWeapon('selena')!,halfStance:14,lockLanding:true};warmPaintedBounds(body.rig);
 const turning=paintedBodyTurn(scene,body.rig,body.pelvis,tone,'selena-turn',selenaTurnFrames,140,true,selenaBackDeathArt);let hasTurnExitSupport=false;
 const upper=[body.chest,body.neck,body.scarf,body.collar,body.belt,body.main.shoulder,body.main.elbow,body.main.wrist,body.off.shoulder,body.off.elbow,body.off.wrist],blendNodes=[body.pelvis,...upper];
 const nodes=[...blendNodes,body.front.hip,body.front.knee,body.front.ankle,body.rear.hip,body.rear.knee,body.rear.ankle,body.skirtNear,body.skirtFar],capture=()=>nodes.map(node=>({x:node.x,y:node.y,rotation:node.rotation}));
 let alive:ReturnType<typeof capture>|undefined,blendFrom:ReturnType<typeof capture>|undefined,deathFrom:ReturnType<typeof capture>|undefined,key='',blendStarted=0,blendDuration=100,wasDead=false,wasTurning=false,needsRemap=false,feet:ReturnType<typeof bastionSupport>|undefined;
 let anchors:{x:number;y:number}[]=[],planted:boolean[]=[],footError=0,reachError=0,idleWeight=0,lastPose:RigPose|undefined,action='idle',activeHand:'main'|'off'='main';
 const fallback:AuthoredMotion={windup:400,recovery:380,variant:0,key:'',seed:17,isStunned:false};
 function pose(pose:RigPose){
  lastPose=pose;const dead=!!pose.isDead||pose.death>0,recorded=pose.authoredMotion??fallback,motion=pose.isReducedMotion?{...recorded,age:recorded.age!==undefined&&recorded.age>=0&&recorded.age<=150?0:undefined}:recorded,ground=pose.ground??{x:0,y:0,facing:1,scale:size/150},route=pose.locomotionGround??ground;
  if(wasDead&&!dead){Object.assign(gait,createBastionGait());alive=undefined;blendFrom=undefined;deathFrom=undefined;feet=undefined;key='';}
  if(needsRemap&&gait.previous){remapGait(gait,route);needsRemap=false;}
  const nativeTurnEnd=pose.isTurning&&(pose.turnProgress??0)>=1-.5/(selenaTurnFrames.length-1);
  if(pose.isTurning&&!nativeTurnEnd)hasTurnExitSupport=false;
  if(!dead&&!hasTurnExitSupport&&(nativeTurnEnd||wasTurning&&!pose.isTurning)){finishBastionTurn(gait,route,style.halfStance);feet=undefined;hasTurnExitSupport=true;}
  if(!pose.isTurning)hasTurnExitSupport=false;
  const moving=pose.isWalking&&!dead&&!motion.isStunned&&!pose.isReducedMotion,same=pose.time===gait.lastTime&&gait.previous&&route.x===gait.previous.x&&route.y===gait.previous.y;
  const targets=same&&feet?feet:bastionSupport(gait,ground,route,pose.time,moving,style);feet=targets;anchors=targets.map(f=>({...f.world}));planted=targets.map(f=>f.isPlanted);
  const clip=selenaClip(motion,pose.time,moving),step=moving?Math.sin(gait.travel/style.stride*Math.PI*2):0,contact=pose.authoredContact??pose.contact,reach=contact&&motion.kind!=='skill'?smooth((Math.abs(contact.x)-60)/40):1;idleWeight=clip.idleWeight;activeHand=clip.activeHand;body.setAction(activeHand,motion.kind==='basic');
  const weight=motion.age===undefined?0:motion.age<0?smooth((motion.age+motion.windup)/motion.windup):1-smooth(motion.age/motion.recovery),closeGuard=activeHand==='main'&&motion.kind!=='skill'?(1-.28*reach)*weight:0;
  const cross=activeHand==='off'?weight*reach:0;
  body.main.shoulder.x=11-5*cross;body.off.shoulder.x=-11+12*cross;
  body.pelvis.setPosition(clip.pelvisX*reach,proportions.pelvisY+clip.pelvisY);body.chest.setPosition(clip.chestX*reach,-22);body.chest.rotation=clip.chest+step*.012-pose.hit*.065;body.neck.rotation=clip.head-clip.chest*.2+pose.hit*.08;
  body.main.shoulder.rotation=clip.mainShoulder+step*.05;body.main.elbow.rotation=clip.mainElbow;body.main.wrist.rotation=clip.mainWrist-step*.05;
  body.off.shoulder.rotation=clip.offShoulder-step*.04;body.off.elbow.rotation=clip.offElbow;body.off.wrist.rotation=clip.offWrist+step*.04;
  body.off.shoulder.rotation+=(.86-clip.offShoulder)*closeGuard;body.off.elbow.rotation+=(-.5-clip.offElbow)*closeGuard;body.off.wrist.rotation+=(.55-clip.offWrist)*closeGuard;
  if(contact&&motion.kind!=='skill'){
   const collected=smooth((95-Math.abs(contact.x))/45)*weight,arm=activeHand==='main'?body.main:body.off,angles=activeHand==='main'?[1.1,-.3,-.8]:[.3,-.6,.5];
   const contactClip=motion.kind==='attack'?selenaClip({...motion,age:0},pose.time,moving):undefined,keys=activeHand==='main'?['mainShoulder','mainElbow','mainWrist'] as const:['offShoulder','offElbow','offWrist'] as const;
   [arm.shoulder,arm.elbow,arm.wrist].forEach((node,i)=>{const arc=contactClip?(clip[keys[i]]-contactClip[keys[i]])*.6:0;node.rotation+=(angles[i]+arc-node.rotation)*collected;});
  }
  body.scarf.rotation=Math.sin(pose.time/1900)*.012+step*.055-clip.chest*.3;body.belt.rotation=step*.015;
  const nextKey=motion.isStunned?'stun':motion.key||(moving?'walk':'idle');
  if(!dead&&nextKey!==key){blendFrom=alive;blendStarted=pose.time;blendDuration=nextKey==='stun'?70:key==='walk'?150:100;key=nextKey;}
  const blend=smooth((pose.time-blendStarted)/blendDuration);
  if(!dead&&blendFrom&&!pose.isReducedMotion&&blend<1)blendNodes.forEach((node,i)=>{const from=blendFrom![i];node.x=from.x+(node.x-from.x)*blend;node.y=from.y+(node.y-from.y)*blend;node.rotation=from.rotation+Math.atan2(Math.sin(node.rotation-from.rotation),Math.cos(node.rotation-from.rotation))*blend;});
  let crouch=0;targets.forEach((foot,i)=>{const limb=i===0?body.front:body.rear,x=foot.x-body.pelvis.x-limb.hip.x,maxY=Math.sqrt(Math.max(1,(54-.4)**2-x*x));crouch=Math.max(crouch,foot.y-limb.soleOffset-body.pelvis.y-maxY);});body.pelvis.y=supportedPelvis(gait,pose.time,body.pelvis.y+Math.max(0,crouch),moving&&!pose.isTurning);
  reachError=0;targets.forEach((foot,i)=>{reachError=Math.max(reachError,body.placeLeg(i===0?body.front:body.rear,foot));});
  body.skirtNear.rotation=-body.front.hip.rotation*.65+step*.01;body.skirtFar.rotation=-body.rear.hip.rotation*.65-step*.01;
  if(!dead&&!motion.isStunned&&contact&&motion.kind!=='skill'){body.aim(contact,weight);if(pose.pixelContact&&pose.contact)body.aim(pose.contact,bastionContactWeight(motion.age),true);}
  if(dead){
   if(!wasDead)deathFrom=alive??capture();const d=pose.death;
   body.pelvis.setPosition(0,-26);body.chest.setPosition(0,-22);body.chest.rotation=.18;body.neck.rotation=.12;body.scarf.rotation=.14;body.belt.rotation=.1;
   body.main.shoulder.rotation=-1.05;body.main.elbow.rotation=-.6;body.main.wrist.rotation=-1.2-(pose.fallAngle??0)-body.chest.rotation-body.main.shoulder.rotation-body.main.elbow.rotation;
   body.off.shoulder.rotation=-.8;body.off.elbow.rotation=-.8;body.off.wrist.rotation=-1.2-(pose.fallAngle??0)-body.chest.rotation-body.off.shoulder.rotation-body.off.elbow.rotation;
   body.front.hip.rotation=-.2;body.front.knee.rotation=.9;body.front.ankle.rotation=-.7;body.rear.hip.rotation=-.3;body.rear.knee.rotation=.8;body.rear.ankle.rotation=-.5;body.skirtNear.rotation=.15;body.skirtFar.rotation=-.1;
   if(deathFrom)nodes.forEach((node,i)=>{const from=deathFrom![i];node.x=from.x+(node.x-from.x)*d;node.y=from.y+(node.y-from.y)*d;node.rotation=from.rotation+Math.atan2(Math.sin(node.rotation-from.rotation),Math.cos(node.rotation-from.rotation))*d;});planted=[false,false];
  }else alive=capture();
  const soles=body.artworkSoles();footError=Math.max(...soles.map((sole,i)=>Math.max(Math.abs(sole.heel.y-anchors[i].y),Math.abs(sole.toe.y-anchors[i].y))));
  // The far arm must return behind the cuirass after a change of hand.
  body.chest.sendToBack(activeHand==='main'?body.off.shoulder:body.main.shoulder);
  body.chest.bringToTop(activeHand==='main'?body.main.shoulder:body.off.shoulder);body.chest.bringToTop(body.neck);turning.apply(pose);wasDead=dead;wasTurning=!!pose.isTurning;action=dead?'death':motion.isStunned?'stun':motion.kind==='attack'?`attack-${motion.variant+1}`:motion.kind??(moving?'walk':'idle');
 }
 function saveState(){return structuredClone({gait,alive,blendFrom,deathFrom,key,blendStarted,blendDuration,wasDead,wasTurning,hasTurnExitSupport,turn:turning.saveState()});}
 function restoreState(saved:ReturnType<typeof saveState>|undefined){if(!saved)return;const state=structuredClone(saved);Object.assign(gait,state.gait);({alive,blendFrom,deathFrom,key,blendStarted,blendDuration,wasDead,wasTurning,hasTurnExitSupport}=state);turning.restoreState(state.turn);needsRemap=true;feet=undefined;}
 const walkDiagnostics=()=>({feet:body.artworkSoles().map(sole=>({x:(sole.heel.x+sole.toe.x)/2,y:sole.heel.y})),artworkSoles:body.artworkSoles(),planted:planted.map(loaded=>loaded&&body.pelvis.alpha>0),anchors,footError,reachError});
 return {rig:body.rig,fallRotation:turning.fallRotation,fallSupport:()=>turning.supportBottom()??paintedRigBottom(body.rig),pose,saveState,restoreState,flash:body.flash,tip:body.tip,bladeSources:body.bladeSources,contactShape:body.contactShape,walkDiagnostics,gripDiagnostics:()=>({...body.artworkGrip(),hand:activeHand,variant:lastPose?.authoredMotion?.variant??0}),diagnostics:()=>({...walkDiagnostics(),turnFrame:turning.frame(),backDeathFrame:turning.deathFrame(),backDeathBounds:turning.deathBounds(),turnBottom:turning.supportBottom(),action,variant:lastPose?.authoredMotion?.variant??0,activeHand,idleWeight,armCorrection:body.correction(),artworkGrip:body.artworkGrip(),tip:body.tip(),bladeSources:body.bladeSources(),weaponCalibrationError:body.calibrationError(),blade:body.contactShape(),mainAngles:{shoulder:body.main.shoulder.rotation,elbow:body.main.elbow.rotation,wrist:body.main.wrist.rotation},offAngles:{shoulder:body.off.shoulder.rotation,elbow:body.off.elbow.rotation,wrist:body.off.wrist.rotation}})};
}
