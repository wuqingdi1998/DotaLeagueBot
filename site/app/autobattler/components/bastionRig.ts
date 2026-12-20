import {smooth} from '../model/combatPresentation';
import {remapGait} from '../model/remapGait';
import {bastionProportions as proportions} from '../model/bastionProportions';
import {heroWeapon} from '@/lib/autobattler/weaponProfiles';
import type Phaser from 'phaser';
import type {BastionGait} from '../model/bastionGait';
import type {RigPose} from './humanoidRig';
import {bastionSkeleton} from './bastionSkeleton';
import {supportedPelvis,createBastionGait,updateBastionGait} from '../model/bastionGait';
import {bastionStrikePose,bastionClip,bastionBladeAngles} from '../model/bastionClips';
import {bastionActionWeight,bastionContactWeight,type BastionMotion} from '../model/bastionMotion';
import {bastionSupport} from '../model/bastionSupport';
import {bastionTransitionDuration} from '../model/bastionTransitions';
import {bastionTurn} from './bastionTurn';
import {bastionActionSupport,createBastionActionSupport} from '../model/bastionActionSupport';
import {finishBastionTurn} from '../model/bastionTurnSupport';
import {paintedRigBottom,warmPaintedBounds} from './bodyContact';

export function createBastionRig(scene:Phaser.Scene,size:number,tone=0xffffff){
 const style={...heroWeapon('bastion')!,halfStance:proportions.halfStance,lockLanding:true,lift:2.6};
 const body=bastionSkeleton(scene,size,tone),gait=createBastionGait();let lastPose:RigPose|undefined,planted=[false,false],reachError=0,idleGesture=-1,action='idle';
 const turning=bastionTurn(scene,body.rig,body.pelvis,tone);
 warmPaintedBounds(body.rig);
 const actionSupport=createBastionActionSupport();let footTargets:{x:number;y:number}[]=[];
 const nodes=[body.pelvis,body.chest,body.neck,body.cape,body.sword.shoulder,body.sword.elbow,body.sword.wrist,body.guard.shoulder,body.guard.elbow,body.guard.wrist,body.front.hip,body.front.knee,body.front.ankle,body.rear.hip,body.rear.knee,body.rear.ankle,body.plume];
 const capture=()=>nodes.map(node=>({x:node.x,y:node.y,rotation:node.rotation}));
 let aliveBones:ReturnType<typeof capture>|undefined,deathBones:ReturnType<typeof capture>|undefined,blendBones:ReturnType<typeof capture>|undefined,blendKey='',blendStarted=0,blendDuration=110,wasDead=false,needsRemap=false;
 let landings=0,wasTurning=false;
 let cachedFeet:ReturnType<typeof updateBastionGait>|undefined,lastIsMoving=false;
 const fallback:BastionMotion={variant:0,actionKey:'',block:0,isStunned:false,seed:17};
 function pose(pose:RigPose){
  lastPose=pose;
  const death=pose.death,isDead=pose.isDead||death>0;let motion=pose.bastion??fallback;
  if(pose.isReducedMotion)motion={...motion,attackAge:motion.attackAge!==undefined&&motion.attackAge>=0&&motion.attackAge<150?0:undefined,basicAge:motion.basicAge!==undefined&&motion.basicAge>=0&&motion.basicAge<200?0:undefined,ultimateAge:motion.ultimateAge!==undefined&&motion.ultimateAge>=0&&motion.ultimateAge<300?0:undefined};
  if(wasDead&&!isDead){Object.assign(gait,createBastionGait());Object.assign(actionSupport,createBastionActionSupport());aliveBones=undefined;deathBones=undefined;blendBones=undefined;cachedFeet=undefined;blendKey='';}
  const clip=bastionClip(motion,pose.time,pose.isWalking),attack=bastionActionWeight(motion,'attack'),basic=clip.basic,ultimate=clip.ultimate;
  const ground=pose.ground??{x:0,y:0,scale:size/150,facing:1},travel=gait.previous?Math.hypot(ground.x-gait.previous.x,ground.y-gait.previous.y):0;
  const route=pose.locomotionGround??ground;
  if(needsRemap&&gait.previous){remapGait(gait,route);needsRemap=false;}
  if(wasTurning&&!pose.isTurning&&!isDead){finishBastionTurn(gait,route,style.halfStance);cachedFeet=undefined;}
  const previousBones=aliveBones,sameFrame=pose.time===gait.lastTime&&!!gait.previous&&ground.x===gait.previous.x&&ground.y===gait.previous.y;
  const isMoving=sameFrame?lastIsMoving:!pose.isReducedMotion&&!isDead&&!motion.isStunned&&(pose.isWalking||(!pose.locomotionGround&&(attack>.05||basic>.05)&&travel>.02*ground.scale));
  const hadFeet=!!cachedFeet;
  const baseFeet=sameFrame&&cachedFeet?cachedFeet:bastionSupport(gait,ground,route,pose.time,isMoving,style);cachedFeet=baseFeet;lastIsMoving=isMoving;
  const feet=bastionActionSupport(actionSupport,baseFeet,ground,motion,pose.time,isMoving);footTargets=feet.map(foot=>({...foot.world}));
  // Transfer weight with the travelling hips before the leading knee rises.
  const loading=isMoving?Math.sin(Math.PI*Math.min(1,(gait.travel-(gait.startTravel??0))/(style.stride*.35))):0;
  body.pelvis.setPosition(clip.pelvisX+loading*1.8,proportions.pelvisY+clip.pelvisY+loading*.5);
  // Keep both fixed-length legs within their reach even on projected diagonal paths.
  let crouch=0;
  feet.forEach((foot,index)=>{const x=foot.x-body.pelvis.x-(index===0?-11:11),maxY=Math.sqrt(Math.max(1,(proportions.legLength*2-.4)**2-x*x));crouch=Math.max(crouch,foot.y-proportions.soleOffset-body.pelvis.y-maxY);});
  body.pelvis.y=supportedPelvis(gait,pose.time,body.pelvis.y+Math.max(0,crouch),isMoving&&!pose.isTurning);
  reachError=0;
  feet.forEach((foot,index)=>{const limb=index===0?body.front:body.rear;reachError=Math.max(reachError,body.placeLeg(limb,foot));});
  if(!sameFrame&&hadFeet)feet.forEach((foot,index)=>{if(foot.isPlanted&&!planted[index])landings++;});
  planted=feet.map(foot=>foot.isPlanted);
  body.chest.rotation=clip.chest-pose.hit*.055;body.neck.rotation=clip.head+pose.hit*.05;
  body.sword.shoulder.setPosition(clip.shoulderX,-18);body.sword.shoulder.rotation=clip.shoulder+pose.hit*.04;body.sword.elbow.rotation=clip.elbow;body.sword.wrist.rotation=clip.blade-body.chest.rotation-body.sword.shoulder.rotation-body.sword.elbow.rotation;
  body.guard.shoulder.setPosition(-25+basic*8,-18);body.guard.shoulder.rotation=clip.guard+attack*.10;body.guard.elbow.rotation=clip.guardElbow;body.guard.wrist.rotation=clip.guardWrist;
  if(isMoving&&attack<.05&&basic<.05&&ultimate<.05){const swing=Math.sin(gait.travel/style.stride*Math.PI*2);body.sword.shoulder.rotation+=swing*.1;body.guard.shoulder.rotation-=swing*.045;body.chest.rotation+=swing*.018;}
  body.plume.rotation=Math.sin(pose.time/1600)*.008+(isMoving?Math.sin(gait.travel/style.stride*Math.PI*2-.7)*.027:0)-clip.chest*.12+pose.hit*.035;
  body.cape.rotation=Math.sin(pose.time/1300)*.008+(isMoving?Math.sin(gait.travel/style.stride*Math.PI*2)*.05:0)-clip.chest*.35;
  const key=motion.isStunned?'stun':motion.actionKey||((motion.basicAge!==undefined)?`basic:${Math.round(pose.time-motion.basicAge)}`:motion.ultimateAge!==undefined?`ultimate:${Math.round(pose.time-motion.ultimateAge)}`:isMoving?'walk':'idle');
  if(!isDead&&key!==blendKey){blendDuration=bastionTransitionDuration(blendKey,key);blendKey=key;blendStarted=pose.time;blendBones=previousBones;}
  const blend=smooth((pose.time-blendStarted)/blendDuration);
  if(!isDead&&!pose.isReducedMotion&&blendBones&&blend<1)for(let i=1;i<10;i++){const from=blendBones[i],node=nodes[i];node.x=from.x+(node.x-from.x)*blend;node.y=from.y+(node.y-from.y)*blend;node.rotation=from.rotation+Math.atan2(Math.sin(node.rotation-from.rotation),Math.cos(node.rotation-from.rotation))*blend;}
  body.sword.correction={shoulder:0,elbow:0,wrist:0};body.guard.correction={shoulder:0,elbow:0,wrist:0};
  if(pose.contact&&attack>0&&!death&&!motion.isStunned){
   // Aim from the strike pose so the solver does not steer the wind-up into the target.
   const age=motion.attackAge??0;
   const aim=motion.legacyTiming?attack:smooth((age+175)/175)*(1-smooth((age-50)/155));
   body.aimAuthored(body.sword,pose.authoredContact??pose.contact,body.contactAimPoint(false),aim,motion.legacyTiming?undefined:bastionStrikePose(motion.variant));
   if(pose.pixelContact)body.aimArm(body.sword,pose.contact,body.contactLocalPoint(false,pose.contactAlong??.5),bastionBladeAngles[motion.variant%4],bastionContactWeight(motion.attackAge));
  }
  if(pose.shieldContact&&basic>0&&!death&&!motion.isStunned){body.aimAuthored(body.guard,pose.authoredShieldContact??pose.shieldContact,body.contactAimPoint(true),basic);if(pose.pixelContact)body.aimArm(body.guard,pose.shieldContact,body.contactLocalPoint(true,pose.contactAlong??.5),0,bastionContactWeight(motion.basicAge));}
  // Until matching body views exist, keep a coherent side drawing through the facing change.
  body.neck.scaleX=proportions.helmetScale;
  body.chest.bringToTop(body.guard.shoulder);body.chest.bringToTop(body.neck);body.chest.bringToTop(body.sword.shoulder);
  action=isDead?'death':motion.isStunned?'stun':ultimate>.05?'ultimate':basic>.05?'basic':motion.attackAge!==undefined?`attack-${motion.variant+1}`:motion.block>.05?'block':Math.abs(pose.hit)>.05?'hit':isMoving?'walk':'idle';idleGesture=clip.idleWeight>.01?clip.idleKind:-1;
  if(isDead){
   if(!wasDead)deathBones=previousBones??capture();
   body.pelvis.setPosition(0,proportions.pelvisY+death*(-25-proportions.pelvisY));body.chest.rotation=death*.3;body.neck.rotation=death*.2;body.cape.rotation=death*.18;body.plume.rotation=death*.12;
   body.front.hip.rotation=-death*.2;body.front.knee.rotation=death*.8;body.front.ankle.rotation=-death*.6;
   body.rear.hip.rotation=-death*.4;body.rear.knee.rotation=death*.85;body.rear.ankle.rotation=-death*.45;
   body.guard.shoulder.setPosition(-25,-18);body.guard.shoulder.rotation=-death*1.1;body.guard.elbow.rotation=-.3+death*.6;body.guard.wrist.rotation=(Math.PI/2-(pose.fallAngle??0)-body.chest.rotation-body.guard.shoulder.rotation-body.guard.elbow.rotation)*death;
   body.sword.shoulder.setPosition(18-death*10,-18);body.sword.shoulder.rotation=death*.3;body.sword.elbow.rotation=-.3+death*.9;
   body.sword.wrist.rotation=-1.27*(1-death)+(Math.PI/2-(pose.fallAngle??0)-body.chest.rotation-body.sword.shoulder.rotation-body.sword.elbow.rotation)*death;
   if(deathBones)nodes.forEach((node,index)=>{const from=deathBones![index];node.x=from.x+(node.x-from.x)*death;node.y=from.y+(node.y-from.y)*death;node.rotation=from.rotation+Math.atan2(Math.sin(node.rotation-from.rotation),Math.cos(node.rotation-from.rotation))*death;});
   planted=[false,false];idleGesture=-1;
  }else aliveBones=capture();
  turning.apply(pose);wasDead=!!isDead;wasTurning=!!pose.isTurning;
 }
 function saveState(){return structuredClone({gait,aliveBones,deathBones,blendBones,blendKey,blendStarted,blendDuration,wasDead,landings,wasTurning,actionSupport,turn:turning.saveState()});}
 function restoreState(state:ReturnType<typeof saveState>|undefined){if(!state)return;Object.assign(gait,structuredClone(state.gait) as BastionGait);aliveBones=state.aliveBones;deathBones=state.deathBones;blendBones=state.blendBones;blendKey=state.blendKey;blendStarted=state.blendStarted;blendDuration=state.blendDuration;wasDead=state.wasDead;landings=state.landings;wasTurning=state.wasTurning;Object.assign(actionSupport,structuredClone(state.actionSupport));turning.restoreState(state.turn);needsRemap=true;}
 return {rig:body.rig,fallRotation:turning.fallRotation,fallSupport:()=>turning.supportBottom()??paintedRigBottom(body.rig),pose,saveState,restoreState,flash:body.flash,tip:()=>lastPose?.bastion?.basicAge!==undefined&&bastionActionWeight(lastPose.bastion,'basic')>bastionActionWeight(lastPose.bastion,'attack')?body.shieldTip():body.swordTip(),contactShape:()=>body.contactShape(lastPose?.bastion?.basicAge!==undefined&&bastionActionWeight(lastPose.bastion,'basic')>bastionActionWeight(lastPose.bastion,'attack')),swordTip:body.swordTip,shieldTip:body.shieldTip,
  diagnostics:()=>({actionAge:lastPose?.bastion?.attackAge??lastPose?.bastion?.basicAge,pelvis:{x:body.pelvis.x,y:body.pelvis.y},chestAngle:body.chest.rotation,legAngles:[body.front,body.rear].map(leg=>({hip:leg.hip.rotation,knee:leg.knee.rotation,ankle:leg.ankle.rotation})),turnFrame:turning.frame(),backDeathFrame:turning.deathFrame(),backDeathBounds:turning.deathBounds(),turnBottom:turning.supportBottom(),armCorrection:{sword:{...body.sword.correction},shield:{...body.guard.correction}},artworkGrip:body.artworkGrip(),artworkSoles:body.artworkSoles(),action,landings,idleGesture,planted:[...planted],feet:body.soles(),anchors:footTargets.map(point=>({...point})),routeAnchors:gait.feet.map(foot=>({...foot.point})),reachError,variant:lastPose?.bastion?.variant??0,isTurning:lastPose?.isTurning??false,weaponTip:body.swordTip(),kneeAngles:[body.front.knee.rotation,body.rear.knee.rotation],shieldBounds:body.guard.item.getBounds(),weaponGrip:body.sword.item.getWorldTransformMatrix().transformPoint(0,0),shieldTip:body.shieldTip(),lowerBounds:[body.front.hip,body.front.knee,body.front.ankle,body.rear.hip,body.rear.knee,body.rear.ankle,body.cape,body.sword.item,body.guard.item].map(node=>node.getBounds().bottom)})};
}
