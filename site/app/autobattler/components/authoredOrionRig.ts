import {bastionActionSupport,createBastionActionSupport} from '../model/bastionActionSupport';
import type Phaser from 'phaser';
import type {RigPose} from './humanoidRig';
import type {AuthoredMotion} from '../model/authoredMotion';
import {orionSkeleton,orionProportions as proportions} from './orionSkeleton';
import {orionClip,orionReachWeight} from '../model/orionClips';
import {heroWeapon} from '@/lib/autobattler/weaponProfiles';
import {supportedPelvis,createBastionGait} from '../model/bastionGait';
import {bastionSupport} from '../model/bastionSupport';
import {bastionContactWeight} from '../model/bastionMotion';
import {remapGait} from '../model/remapGait';
import {finishBastionTurn} from '../model/bastionTurnSupport';
import {paintedRigBottom,warmPaintedBounds} from './bodyContact';
import {paintedBodyTurn} from './paintedBodyTurn';
import {orionTurnFrames} from './orionArt';
import {smooth} from '../model/combatPresentation';
import {orionBackDeathArt} from './orionBackDeathArt';

/** A one-handed axial spear action; the shield follows its own arm. */
export function createAuthoredOrionRig(scene:Phaser.Scene,size:number,tone=0xffffff){
 const support=createBastionActionSupport();
 const body=orionSkeleton(scene,size,tone),gait=createBastionGait(),style={...heroWeapon('orion')!,halfStance:14,lockLanding:true};warmPaintedBounds(body.rig);
 const turning=paintedBodyTurn(scene,body.rig,body.pelvis,tone,'orion-turn',orionTurnFrames,150,false,orionBackDeathArt);let hasTurnExitSupport=false;
 const upper=[body.chest,body.neck,body.hair,body.coat,body.tabard,body.main.shoulder,body.main.elbow,body.main.wrist,body.off.shoulder,body.off.elbow,body.off.wrist];
 const nodes=[body.pelvis,...upper,body.front.hip,body.front.knee,body.front.ankle,body.rear.hip,body.rear.knee,body.rear.ankle,body.tassetNear,body.tassetFar],capture=()=>nodes.map(node=>({x:node.x,y:node.y,rotation:node.rotation}));
 const axisIndices=[body.chest,body.main.shoulder,body.main.elbow,body.main.wrist].map(node=>nodes.indexOf(node));
 let alive:ReturnType<typeof capture>|undefined,blendFrom:ReturnType<typeof capture>|undefined,deathFrom:ReturnType<typeof capture>|undefined,key='',blendStarted=0,blendDuration=100,wasDead=false,wasTurning=false,needsRemap=false,feet:ReturnType<typeof bastionSupport>|undefined;
 let anchors:{x:number;y:number}[]=[],planted:boolean[]=[],footError=0,reachError=0,idleWeight=0,lastPose:RigPose|undefined,action='idle';
 const fallback:AuthoredMotion={windup:400,recovery:380,variant:0,key:'',seed:17,isStunned:false};
 function pose(pose:RigPose){
  lastPose=pose;const dead=!!pose.isDead||pose.death>0,recorded=pose.authoredMotion??fallback,motion=pose.isReducedMotion?{...recorded,age:recorded.age!==undefined&&recorded.age>=0&&recorded.age<=150?0:undefined}:recorded,ground=pose.ground??{x:0,y:0,facing:1,scale:size/150},route=pose.locomotionGround??ground;
  if(wasDead&&!dead){Object.assign(gait,createBastionGait());Object.assign(support,createBastionActionSupport(),{recovery:undefined});alive=undefined;blendFrom=undefined;deathFrom=undefined;feet=undefined;key='';}
  if(needsRemap&&gait.previous){remapGait(gait,route);needsRemap=false;}
  const nativeTurnEnd=pose.isTurning&&(pose.turnProgress??0)>=1-.5/(orionTurnFrames.length-1);
  if(pose.isTurning&&!nativeTurnEnd)hasTurnExitSupport=false;
  if(!dead&&!hasTurnExitSupport&&(nativeTurnEnd||wasTurning&&!pose.isTurning)){finishBastionTurn(gait,route,style.halfStance);feet=undefined;hasTurnExitSupport=true;}
  if(!pose.isTurning)hasTurnExitSupport=false;
  const moving=pose.isWalking&&!dead&&!motion.isStunned&&!pose.isReducedMotion,same=pose.time===gait.lastTime&&gait.previous&&route.x===gait.previous.x&&route.y===gait.previous.y;
  const baseFeet=same&&feet?feet:bastionSupport(gait,ground,route,pose.time,moving,style);feet=baseFeet;
  const thrust=!dead&&!pose.isTurning&&!pose.isReducedMotion&&motion.kind!=='skill'?motion.age:undefined;
  const stepMotion={variant:motion.variant,attackAge:thrust,actionKey:motion.key,block:0,isStunned:motion.isStunned,seed:motion.seed};
  const profile=thrust===undefined?undefined:{age:thrust,prepareStart:-motion.windup*.78,plant:-motion.windup*.12,release:motion.recovery*.25,end:motion.recovery,distance:motion.kind==='basic'?12:[9,7,8,11][motion.variant%4],foot:1};
  const targets=bastionActionSupport(support,baseFeet,ground,stepMotion,pose.time,moving,profile);
  anchors=targets.map(f=>({...f.world}));planted=targets.map(f=>f.isPlanted);
  const clip=orionClip(motion,pose.time,moving),step=moving?Math.sin(gait.travel/style.stride*Math.PI*2):0;idleWeight=clip.idleWeight;
  const contact=pose.authoredContact??pose.contact,reachWeight=orionReachWeight(motion);
  body.pelvis.setPosition(clip.pelvisX,proportions.pelvisY+clip.pelvisY);body.chest.rotation=clip.chest+step*.008-pose.hit*.035;body.neck.rotation=clip.head+pose.hit*.04;
  // A close opponent needs a collected elbow at contact, while a distant one
  // needs extension. Both are authored arm poses on the same rigid shaft axis.
  const retraction=contact&&motion.kind!=='skill'?Math.max(0,Math.min(1,(130-Math.abs(contact.x))/40))*reachWeight:0;
  body.main.shoulder.x=13-13*retraction;
  const collected=motion.variant%4===1?[1.25,-.2]:motion.variant%4===2?[1.05,0]:[1.15,-.2];
  body.main.shoulder.rotation=clip.shoulder+(collected[0]-clip.shoulder)*retraction+step*.02;body.main.elbow.rotation=clip.elbow+(collected[1]-clip.elbow)*retraction;
  const aim=(pose.aim??0)*(motion.age===undefined?0:Math.max(0,Math.min(1,(motion.age+motion.windup)/motion.windup)));
  body.main.wrist.rotation=clip.axis+aim-body.chest.rotation-body.main.shoulder.rotation-body.main.elbow.rotation;
  body.off.shoulder.rotation=clip.guard-step*.02;body.off.elbow.rotation=clip.guardElbow;body.off.wrist.rotation=clip.shieldAngle-body.chest.rotation-body.off.shoulder.rotation-body.off.elbow.rotation;
  body.hair.rotation=Math.sin(pose.time/2200)*.01+step*.035-clip.chest*.15;body.coat.rotation=Math.sin(pose.time/2600)*.005+step*.03;body.tabard.rotation=step*.018-clip.chest*.15;
  const nextKey=motion.isStunned?'stun':motion.key||(moving?'walk':'idle');
  if(!dead&&nextKey!==key){blendFrom=alive;blendStarted=pose.time;blendDuration=nextKey==='stun'?70:key==='walk'?150:100;key=nextKey;}
  const blend=smooth((pose.time-blendStarted)/blendDuration);
  if(!dead&&blendFrom&&!pose.isReducedMotion&&blend<1)upper.forEach((node,i)=>{const from=blendFrom![i+1];node.x=from.x+(node.x-from.x)*blend;node.y=from.y+(node.y-from.y)*blend;node.rotation=from.rotation+Math.atan2(Math.sin(node.rotation-from.rotation),Math.cos(node.rotation-from.rotation))*blend;});
  let crouch=0;targets.forEach((foot,i)=>{const limb=i===0?body.front:body.rear,x=foot.x-body.pelvis.x-limb.hip.x,maxY=Math.sqrt(Math.max(1,(54-.4)**2-x*x));crouch=Math.max(crouch,foot.y-limb.soleOffset-body.pelvis.y-maxY);});body.pelvis.y=supportedPelvis(gait,pose.time,body.pelvis.y+Math.max(0,crouch),moving&&!pose.isTurning);
  reachError=0;targets.forEach((foot,i)=>{reachError=Math.max(reachError,body.placeLeg(i===0?body.front:body.rear,foot));});
  body.tassetNear.rotation=-body.front.hip.rotation*.6;body.tassetFar.rotation=-body.rear.hip.rotation*.6;
  if(!dead&&contact&&motion.kind!=='skill'){
   const a=body.main.shoulder.rotation,b=a+body.main.elbow.rotation,ch=body.chest.rotation,wx=body.main.shoulder.x-Math.sin(a)*22+Math.cos(b)*18,wy=body.main.shoulder.y+Math.cos(a)*22+Math.sin(b)*18;
   const wrist={x:body.pelvis.x+body.chest.x+wx*Math.cos(ch)-wy*Math.sin(ch),y:body.pelvis.y+body.chest.y+wx*Math.sin(ch)+wy*Math.cos(ch)},tip=body.tipOffset(),base=clip.axis+aim;
   const targetAxis=Math.atan2(contact.y-wrist.y,contact.x-wrist.x)-Math.atan2(tip.y,tip.x),delta=Math.atan2(Math.sin(targetAxis-base),Math.cos(targetAxis-base)),weight=motion.age===undefined?0:Math.max(0,Math.min(1,(motion.age+motion.windup)/motion.windup));
   // Aim the shaft at the recorded body-height target, rather than the feet.
   const desiredAxis=base+Math.max(-.35,Math.min(.35,delta))*weight,previousAxis=blendFrom?axisIndices.reduce((sum,i)=>sum+blendFrom![i].rotation,0):desiredAxis;
   const axis=blend<1?previousAxis+Math.atan2(Math.sin(desiredAxis-previousAxis),Math.cos(desiredAxis-previousAxis))*blend:desiredAxis;
   body.main.wrist.rotation=axis-ch-a-body.main.elbow.rotation;
  }
  body.aim({x:0,y:0},0);if(!dead&&pose.pixelContact&&pose.contact&&motion.kind!=='skill')body.aim(pose.contact,bastionContactWeight(motion.age));
  if(dead){
   if(!wasDead)deathFrom=alive??capture();const d=pose.death;
   body.pelvis.setPosition(0,-26);body.chest.rotation=.2;body.neck.rotation=.12;body.hair.rotation=.15;body.coat.rotation=.12;body.tabard.rotation=.1;
   body.main.shoulder.rotation=.5;body.main.elbow.rotation=-.3;body.main.wrist.rotation=-(pose.fallAngle??0)-body.chest.rotation-body.main.shoulder.rotation-body.main.elbow.rotation;
   body.off.shoulder.rotation=.5;body.off.elbow.rotation=-.4;body.off.wrist.rotation=.2;
   body.front.hip.rotation=-.2;body.front.knee.rotation=.9;body.front.ankle.rotation=-.7;body.rear.hip.rotation=-.3;body.rear.knee.rotation=.8;body.rear.ankle.rotation=-.5;
   if(deathFrom)nodes.forEach((node,i)=>{const from=deathFrom![i];node.x=from.x+(node.x-from.x)*d;node.y=from.y+(node.y-from.y)*d;node.rotation=from.rotation+Math.atan2(Math.sin(node.rotation-from.rotation),Math.cos(node.rotation-from.rotation))*d;});planted=[false,false];
  }else alive=capture();
  const soles=body.artworkSoles();footError=Math.max(...soles.map((sole,i)=>Math.max(Math.abs(sole.heel.y-anchors[i].y),Math.abs(sole.toe.y-anchors[i].y))));
  body.chest.bringToTop(body.main.shoulder);body.chest.bringToTop(body.off.shoulder);body.chest.bringToTop(body.neck);turning.apply(pose);wasDead=dead;wasTurning=!!pose.isTurning;action=dead?'death':motion.isStunned?'stun':motion.kind==='attack'?`attack-${motion.variant+1}`:motion.kind??(moving?'walk':'idle');
 }
 function saveState(){return structuredClone({support,gait,alive,blendFrom,deathFrom,key,blendStarted,blendDuration,wasDead,wasTurning,hasTurnExitSupport,turn:turning.saveState()});}
 function restoreState(saved:ReturnType<typeof saveState>|undefined){if(!saved)return;const state=structuredClone(saved);Object.assign(gait,state.gait);Object.assign(support,{recovery:undefined},state.support);({alive,blendFrom,deathFrom,key,blendStarted,blendDuration,wasDead,wasTurning,hasTurnExitSupport}=state);turning.restoreState(state.turn);needsRemap=true;feet=undefined;}
 const walkDiagnostics=()=>({feet:body.artworkSoles().map(sole=>({x:(sole.heel.x+sole.toe.x)/2,y:sole.heel.y})),artworkSoles:body.artworkSoles(),planted:planted.map(loaded=>loaded&&body.pelvis.alpha>0),anchors,footError,reachError});
 return {rig:body.rig,fallRotation:turning.fallRotation,fallSupport:()=>turning.supportBottom()??paintedRigBottom(body.rig),pose,saveState,restoreState,flash:body.flash,tip:body.tip,shieldTip:body.shieldTip,contactShape:body.contactShape,walkDiagnostics,gripDiagnostics:()=>({...body.artworkGrip(),hand:'main',variant:lastPose?.authoredMotion?.variant??0}),diagnostics:()=>({...walkDiagnostics(),turnFrame:turning.frame(),backDeathFrame:turning.deathFrame(),backDeathBounds:turning.deathBounds(),turnBottom:turning.supportBottom(),action,variant:lastPose?.authoredMotion?.variant??0,idleWeight,armCorrection:body.correction(),artworkGrip:body.artworkGrip(),tip:body.tip(),shaftButt:body.butt(),tipCalibrationError:body.tipCalibrationError(),shieldInFront:body.chest.getIndex(body.off.shoulder)>body.chest.getIndex(body.main.shoulder),shieldSource:body.shieldTip(),shaftAngle:body.chest.rotation+body.main.shoulder.rotation+body.main.elbow.rotation+body.main.wrist.rotation,mainAngles:{shoulder:body.main.shoulder.rotation,elbow:body.main.elbow.rotation,wrist:body.main.wrist.rotation},guardAngles:{shoulder:body.off.shoulder.rotation,elbow:body.off.elbow.rotation,wrist:body.off.wrist.rotation}})};
}
