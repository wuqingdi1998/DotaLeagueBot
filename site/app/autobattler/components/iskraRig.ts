import {smooth} from '../model/combatPresentation';
import type Phaser from 'phaser';
import type {RigPose} from './humanoidRig';
import type {AuthoredMotion} from '../model/authoredMotion';
import {iskraSkeleton,iskraProportions as proportions} from './iskraSkeleton';
import {iskraClip} from '../model/iskraClips';
import {heroWeapon} from '@/lib/autobattler/weaponProfiles';
import {supportedPelvis,createBastionGait} from '../model/bastionGait';
import {bastionSupport} from '../model/bastionSupport';
import {createBastionActionSupport,bastionActionSupport} from '../model/bastionActionSupport';
import {remapGait} from '../model/remapGait';
import {bastionContactWeight} from '../model/bastionMotion';
import {finishBastionTurn} from '../model/bastionTurnSupport';
import {paintedBodyTurn} from './paintedBodyTurn';
import {iskraTurnFrames} from './iskraArt';
import {paintedRigBottom,warmPaintedBounds} from './bodyContact';

export function createIskraRig(scene:Phaser.Scene,size:number,tone=0xffffff){
 const body=iskraSkeleton(scene,size,tone),gait=createBastionGait(),support=createBastionActionSupport(),style={...heroWeapon('iskra')!,halfStance:proportions.halfStance,lockLanding:true};
 const turning=paintedBodyTurn(scene,body.rig,body.pelvis,tone,'iskra-turn',iskraTurnFrames,145,true);
 warmPaintedBounds(body.rig);
 const nodes=[body.pelvis,body.chest,body.neck,body.hair,body.coat,body.main.shoulder,body.main.elbow,body.main.wrist,body.off.shoulder,body.off.elbow,body.off.wrist,body.front.hip,body.front.knee,body.front.ankle,body.rear.hip,body.rear.knee,body.rear.ankle];
 const capture=()=>nodes.map(node=>({x:node.x,y:node.y,rotation:node.rotation}));
 let alive:ReturnType<typeof capture>|undefined,deathFrom:ReturnType<typeof capture>|undefined,blendFrom:ReturnType<typeof capture>|undefined,key='',blendStarted=0,blendDuration=90,wasDead=false,wasTurning=false,hasTurnExitSupport=false,needsRemap=false,lastPose:RigPose|undefined,action='idle',footError=0,reachError=0,anchors:{x:number;y:number}[]=[],planted:boolean[]=[],idleWeight=0;
 let feet:ReturnType<typeof bastionSupport>|undefined;
 const fallback:AuthoredMotion={windup:400,recovery:380,variant:0,key:'',seed:17,isStunned:false};
 function pose(pose:RigPose){
  lastPose=pose;const dead=!!pose.isDead||pose.death>0,recorded=pose.authoredMotion??fallback,motion=pose.isReducedMotion?{...recorded,age:recorded.age!==undefined&&recorded.age>=0&&recorded.age<=150?0:undefined}:recorded,ground=pose.ground??{x:0,y:0,facing:1,scale:size/150},route=pose.locomotionGround??ground;
  if(wasDead&&!dead){Object.assign(gait,createBastionGait());Object.assign(support,createBastionActionSupport());alive=undefined;deathFrom=undefined;blendFrom=undefined;feet=undefined;key='';}
  if(needsRemap&&gait.previous){remapGait(gait,route);needsRemap=false;}
  const nativeTurnEnd=pose.isTurning&&(pose.turnProgress??0)>=1-.5/(iskraTurnFrames.length-1);
  if(pose.isTurning&&!nativeTurnEnd)hasTurnExitSupport=false;
  if(!dead&&!hasTurnExitSupport&&(nativeTurnEnd||wasTurning&&!pose.isTurning)){finishBastionTurn(gait,route,style.halfStance);feet=undefined;hasTurnExitSupport=true;}
  if(!pose.isTurning)hasTurnExitSupport=false;
  const moving=pose.isWalking&&!dead&&!motion.isStunned&&!pose.isReducedMotion,same=pose.time===gait.lastTime&&gait.previous&&ground.x===gait.previous.x&&ground.y===gait.previous.y;
  const base=same&&feet?feet:bastionSupport(gait,ground,route,pose.time,moving,style);feet=base;
  const supportMotion={variant:motion.variant,attackAge:motion.age,actionKey:motion.key,block:0,isStunned:motion.isStunned,seed:motion.seed};
  const supportProfile=motion.age===undefined?undefined:{age:motion.age,prepareStart:-motion.windup*.65,plant:-motion.windup*.15,release:110,end:motion.recovery,distance:motion.kind==='basic'?7:motion.kind==='skill'?4:[5,-4,0,3][motion.variant],foot:motion.variant===1?0:1};
  const targets=bastionActionSupport(support,base,ground,supportMotion,pose.time,moving,supportProfile),clip=iskraClip(motion,pose.time,moving);anchors=targets.map(foot=>({...foot.world}));planted=targets.map(foot=>foot.isPlanted);idleWeight=clip.idleWeight;
  body.pelvis.setPosition(clip.pelvisX,proportions.pelvisY+clip.pelvisY);body.chest.rotation=clip.chest*.78-pose.hit*.055;body.neck.rotation=clip.head+pose.hit*.05;
  body.main.shoulder.rotation=clip.shoulder;body.main.elbow.rotation=clip.elbow;body.main.wrist.rotation=clip.blade-body.chest.rotation-clip.shoulder-clip.elbow;
  // Gather the free arm before the sword crosses the torso.
  const brace=motion.age===undefined||motion.kind!=='attack'?0:Math.cos(Math.PI*.5*motion.age/Math.max(1,motion.age<0?motion.windup:motion.recovery))**2;
  body.off.shoulder.rotation=clip.freeShoulder+(.62-clip.freeShoulder)*brace;body.off.elbow.rotation=clip.freeElbow;body.off.wrist.rotation=clip.freeWrist;
  if(moving&&motion.age===undefined){const step=Math.sin(gait.travel/style.stride*Math.PI*2);body.chest.rotation+=step*.035;body.main.shoulder.rotation+=step*.16;body.off.shoulder.rotation-=step*.22;}
  body.hair.rotation=Math.sin(pose.time/1330+motion.seed%6)*.018+(moving?Math.sin(gait.travel/style.stride*Math.PI*2-.7)*.09:0)-clip.chest*.2+pose.hit*.05;
  body.coat.rotation=Math.sin(pose.time/1700)*.012+(moving?Math.sin(gait.travel/style.stride*Math.PI*2)*.055:0)-clip.chest*.13;
  const nextKey=motion.isStunned?'stun':motion.key||(moving?'walk':'idle');
  if(!dead&&nextKey!==key){blendFrom=alive;blendStarted=pose.time;blendDuration=nextKey==='stun'?60:key==='walk'?160:90;key=nextKey;}
  const blend=smooth((pose.time-blendStarted)/blendDuration);
  if(!dead&&blendFrom&&!pose.isReducedMotion&&blend<1)for(let i=1;i<11;i++){const from=blendFrom[i],node=nodes[i];node.x=from.x+(node.x-from.x)*blend;node.y=from.y+(node.y-from.y)*blend;node.rotation=from.rotation+Math.atan2(Math.sin(node.rotation-from.rotation),Math.cos(node.rotation-from.rotation))*blend;}
  let crouch=0;targets.forEach((foot,index)=>{const limb=index===0?body.front:body.rear,x=foot.x-body.pelvis.x-limb.hip.x,maxY=Math.sqrt(Math.max(1,(52-.3)**2-x*x));crouch=Math.max(crouch,foot.y-limb.soleOffset-body.pelvis.y-maxY);});body.pelvis.y=supportedPelvis(gait,pose.time,body.pelvis.y+Math.max(0,crouch),moving&&!pose.isTurning);
  reachError=0;targets.forEach((foot,index)=>{reachError=Math.max(reachError,body.placeLeg(index===0?body.front:body.rear,foot));});
  if(pose.contact&&motion.age!==undefined&&!dead&&!motion.isStunned){const weight=motion.age<0?Math.max(0,Math.min(1,(motion.age+motion.windup)/motion.windup)):1-Math.max(0,Math.min(1,motion.age/motion.recovery));body.aim(pose.authoredContact??pose.contact,weight);if(pose.pixelContact)body.aim(pose.contact,bastionContactWeight(motion.age),true);}
  if(dead){
   if(!wasDead)deathFrom=alive??capture();const d=pose.death;
   body.pelvis.setPosition(0,proportions.pelvisY+d*42);body.chest.rotation=d*.35;body.neck.rotation=d*.17;body.hair.rotation=d*.2;body.coat.rotation=d*.15;
   body.main.shoulder.rotation=d*.4;body.main.elbow.rotation=-.35+d*.3;body.main.wrist.rotation=(-Math.PI/2-(pose.fallAngle??0)-body.chest.rotation-body.main.shoulder.rotation-body.main.elbow.rotation)*d;
   body.off.shoulder.rotation=d*1.2;body.off.elbow.rotation=-.7+d*.9;body.off.wrist.rotation=-d*.6;
   for(const [limb,sign] of [[body.front,1],[body.rear,-1]] as const){limb.hip.rotation=-d*(sign===1?.3:.5);limb.knee.rotation=d*.9;limb.ankle.rotation=-limb.hip.rotation-limb.knee.rotation;}
   if(deathFrom)nodes.forEach((node,index)=>{const from=deathFrom![index];node.x=from.x+(node.x-from.x)*d;node.y=from.y+(node.y-from.y)*d;node.rotation=from.rotation+Math.atan2(Math.sin(node.rotation-from.rotation),Math.cos(node.rotation-from.rotation))*d;});
  }else alive=capture();
  turning.apply(pose);const soles=body.artworkSoles();footError=Math.max(...soles.map((sole,index)=>Math.hypot(sole.heel.y-anchors[index].y,sole.toe.y-anchors[index].y)));
  action=dead?'death':motion.isStunned?'stun':motion.kind==='attack'?`attack-${motion.variant+1}`:motion.kind??(moving?'walk':'idle');wasDead=dead;wasTurning=!!pose.isTurning;
 }
 function saveState(){return structuredClone({gait,support,alive,deathFrom,blendFrom,key,blendStarted,blendDuration,wasDead,wasTurning,hasTurnExitSupport,turn:turning.saveState()});}
 function restoreState(saved:ReturnType<typeof saveState>|undefined){if(!saved)return;const state=structuredClone(saved);Object.assign(gait,state.gait);Object.assign(support,state.support);({alive,deathFrom,blendFrom,key,blendStarted,blendDuration,wasDead,wasTurning,hasTurnExitSupport}=state);turning.restoreState(state.turn);needsRemap=true;feet=undefined;}
 return {rig:body.rig,fallSupport:()=>turning.supportBottom()??paintedRigBottom(body.rig),pose,saveState,restoreState,flash:body.flash,tip:body.tip,contactShape:body.contactShape,gripDiagnostics:()=>({...body.artworkGrip(),hand:'main',variant:lastPose?.authoredMotion?.variant??0}),walkDiagnostics:()=>({feet:body.artworkSoles().map(sole=>({x:(sole.heel.x+sole.toe.x)/2,y:sole.heel.y})),artworkSoles:body.artworkSoles(),planted:planted.map(loaded=>loaded&&body.pelvis.alpha>0),anchors,footError,reachError}),diagnostics:()=>({armAngles:{shoulder:body.main.shoulder.rotation,elbow:body.main.elbow.rotation,wrist:body.main.wrist.rotation},turnFrame:turning.frame(),turnBottom:turning.supportBottom(),action,variant:lastPose?.authoredMotion?.variant??0,idleWeight,artworkGrip:body.artworkGrip(),artworkSoles:body.artworkSoles(),anchors,planted,footError,reachError,armCorrection:body.correction(),blade:body.contactShape(),tip:body.tip()})};
}
