import {smooth} from '../model/combatPresentation';
import type Phaser from 'phaser';
import type {RigPose} from './humanoidRig';
import type {AuthoredMotion} from '../model/authoredMotion';
import {rutaSkeleton,rutaProportions as proportions} from './rutaSkeleton';
import {rutaClip} from '../model/rutaClips';
import {heroWeapon} from '@/lib/autobattler/weaponProfiles';
import {supportedPelvis,createBastionGait} from '../model/bastionGait';
import {bastionSupport} from '../model/bastionSupport';
import {remapGait} from '../model/remapGait';
import {finishBastionTurn} from '../model/bastionTurnSupport';
import {paintedRigBottom,warmPaintedBounds} from './bodyContact';
import {paintedBodyTurn} from './paintedBodyTurn';
import {rutaTurnFrames} from './rutaArt';

/** A grounded caster: the free right hand gestures while the left fist owns a rigid staff. */
export function createRutaRig(scene:Phaser.Scene,size:number,tone=0xffffff){
 const body=rutaSkeleton(scene,size,tone),gait=createBastionGait(),style={...heroWeapon('ruta')!,halfStance:proportions.halfStance,lockLanding:true};
 const turning=paintedBodyTurn(scene,body.rig,body.pelvis,tone,'ruta-turn',rutaTurnFrames,146,true);let hasTurnExitSupport=false;
 warmPaintedBounds(body.rig);
 const upper=[body.chest,body.neck,body.hair,body.mantle,body.coat,body.satchel,body.main.shoulder,body.main.elbow,body.main.wrist,body.off.shoulder,body.off.elbow,body.off.wrist];
 const nodes=[body.pelvis,...upper,body.front.hip,body.front.knee,body.front.ankle,body.rear.hip,body.rear.knee,body.rear.ankle,body.robeNear,body.robeFar];
 const capture=()=>nodes.map(node=>({x:node.x,y:node.y,rotation:node.rotation}));
 let alive:ReturnType<typeof capture>|undefined,deathFrom:ReturnType<typeof capture>|undefined,blendFrom:ReturnType<typeof capture>|undefined,key='',blendStarted=0,blendDuration=110,wasDead=false,wasTurning=false,needsRemap=false,lastPose:RigPose|undefined,action='idle',footError=0,reachError=0,idleWeight=0;
 let feet:ReturnType<typeof bastionSupport>|undefined,anchors:{x:number;y:number}[]=[],planted:boolean[]=[],staffFloorCorrection=0;
 const fallback:AuthoredMotion={windup:200,recovery:380,variant:0,key:'',seed:17,isStunned:false};
 function pose(pose:RigPose){
  lastPose=pose;const dead=!!pose.isDead||pose.death>0,recorded=pose.authoredMotion??fallback,motion=pose.isReducedMotion?{...recorded,age:recorded.age!==undefined&&recorded.age>=0&&recorded.age<=150?0:undefined}:recorded,ground=pose.ground??{x:0,y:0,facing:1,scale:size/150},route=pose.locomotionGround??ground;
  if(wasDead&&!dead){Object.assign(gait,createBastionGait());alive=undefined;deathFrom=undefined;blendFrom=undefined;feet=undefined;key='';}
  if(needsRemap&&gait.previous){remapGait(gait,route);needsRemap=false;}
  const nativeTurnEnd=pose.isTurning&&(pose.turnProgress??0)>=1-.5/(rutaTurnFrames.length-1);
  if(pose.isTurning&&!nativeTurnEnd)hasTurnExitSupport=false;
  if(!dead&&!hasTurnExitSupport&&(nativeTurnEnd||wasTurning&&!pose.isTurning)){finishBastionTurn(gait,route,style.halfStance);feet=undefined;hasTurnExitSupport=true;}
  if(!pose.isTurning)hasTurnExitSupport=false;
  const moving=pose.isWalking&&!dead&&!motion.isStunned&&!pose.isReducedMotion,same=pose.time===gait.lastTime&&gait.previous&&route.x===gait.previous.x&&route.y===gait.previous.y;
  const targets=same&&feet?feet:bastionSupport(gait,ground,route,pose.time,moving,style);feet=targets;anchors=targets.map(foot=>({...foot.world}));planted=targets.map(foot=>foot.isPlanted);
  const clip=rutaClip(motion,pose.time,moving),step=moving?Math.sin(gait.travel/style.stride*Math.PI*2):0;idleWeight=clip.idleWeight;
  body.pelvis.setPosition(clip.pelvisX,proportions.pelvisY+clip.pelvisY);body.chest.rotation=clip.chest+step*.01-pose.hit*.04;body.neck.rotation=clip.head+pose.hit*.06;
  body.main.shoulder.rotation=clip.staffShoulder+step*.025;body.main.elbow.rotation=clip.staffElbow;body.main.wrist.rotation=clip.staffWrist-step*.025;
  if(moving&&motion.age===undefined){body.main.shoulder.rotation=-.12+step*.025;body.main.elbow.rotation=-.65;body.main.wrist.rotation=.95-step*.025;}
  body.off.shoulder.rotation=clip.handShoulder*.84-step*.08;body.off.elbow.rotation=clip.handElbow;body.off.wrist.rotation=clip.handWrist;
  body.hair.rotation=-.3+Math.sin(pose.time/1800+motion.seed%7)*.012+step*.045-clip.chest*.2+pose.hit*.03;
  body.coat.rotation=Math.sin(pose.time/2200)*.006+step*.025-clip.chest*.1;body.mantle.rotation=Math.sin(pose.time/2100)*.004+step*.008;body.satchel.rotation=step*.018;
  const nextKey=motion.isStunned?'stun':motion.key||(moving?'walk':'idle');
  if(!dead&&nextKey!==key){blendFrom=alive;blendStarted=pose.time;blendDuration=nextKey==='stun'?70:key==='walk'?150:110;key=nextKey;}
  const blend=smooth((pose.time-blendStarted)/blendDuration);
  if(!dead&&blendFrom&&!pose.isReducedMotion&&blend<1)upper.forEach((node,i)=>{const from=blendFrom![i+1];node.x=from.x+(node.x-from.x)*blend;node.y=from.y+(node.y-from.y)*blend;node.rotation=from.rotation+Math.atan2(Math.sin(node.rotation-from.rotation),Math.cos(node.rotation-from.rotation))*blend;});
  let crouch=0;targets.forEach((foot,index)=>{const limb=index===0?body.front:body.rear,x=foot.x-body.pelvis.x-limb.hip.x,maxY=Math.sqrt(Math.max(1,(56-.4)**2-x*x));crouch=Math.max(crouch,foot.y-limb.soleOffset-body.pelvis.y-maxY);});body.pelvis.y=supportedPelvis(gait,pose.time,body.pelvis.y+Math.max(0,crouch),moving&&!pose.isTurning);
  reachError=0;targets.forEach((foot,index)=>{reachError=Math.max(reachError,body.placeLeg(index===0?body.front:body.rear,foot));});
  body.robeNear.rotation=-body.front.hip.rotation*.72+step*.012;body.robeFar.rotation=-body.rear.hip.rotation*.72-step*.01;
  staffFloorCorrection=0;
  if(!dead){
   const lift=(body.staffButt().y-ground.y)/ground.scale+.5;
   if(lift>0){const fore=body.chest.rotation+body.main.shoulder.rotation+body.main.elbow.rotation,next=Math.asin(Math.max(-.999,Math.min(.999,Math.sin(fore)-lift/proportions.forearm)));staffFloorCorrection=Math.max(-.35,Math.min(0,next-fore));body.main.elbow.rotation+=staffFloorCorrection;body.main.wrist.rotation-=staffFloorCorrection;}
  }
  if(dead){
   if(!wasDead)deathFrom=alive??capture();const d=pose.death;
   body.pelvis.setPosition(0,proportions.pelvisY+(-26-proportions.pelvisY)*d);body.chest.rotation=d*.2;body.neck.rotation=d*.15;body.hair.rotation=-.3+d*.18;
   body.main.shoulder.rotation=d*.6;body.main.elbow.rotation=-.25+d*.35;body.main.wrist.rotation=.3*(1-d)+(Math.PI/2-(pose.fallAngle??0)-body.chest.rotation-body.main.shoulder.rotation-body.main.elbow.rotation)*d;
   body.off.shoulder.rotation=d*.8;body.off.elbow.rotation=1.15-d*.9;body.off.wrist.rotation=.2-d*.3;
   body.front.hip.rotation=-d*.2;body.front.knee.rotation=d*.8;body.front.ankle.rotation=-d*.6;body.rear.hip.rotation=-d*.35;body.rear.knee.rotation=d*.85;body.rear.ankle.rotation=-d*.5;
   body.robeNear.rotation=d*.16;body.robeFar.rotation=-d*.1;body.coat.rotation=d*.1;body.mantle.rotation=d*.05;body.satchel.rotation=d*.12;
   if(deathFrom)nodes.forEach((node,i)=>{const from=deathFrom![i];node.x=from.x+(node.x-from.x)*d;node.y=from.y+(node.y-from.y)*d;node.rotation=from.rotation+Math.atan2(Math.sin(node.rotation-from.rotation),Math.cos(node.rotation-from.rotation))*d;});planted=[false,false];
  }else alive=capture();
  const soles=body.artworkSoles();footError=Math.max(...soles.map((sole,i)=>Math.max(Math.abs(sole.heel.y-anchors[i].y),Math.abs(sole.toe.y-anchors[i].y))));
  turning.apply(pose);action=dead?'death':motion.isStunned?'stun':motion.kind==='attack'?`attack-${motion.variant+1}`:motion.kind??(moving?'walk':'idle');wasDead=dead;wasTurning=!!pose.isTurning;
 }
 function saveState(){return structuredClone({gait,alive,deathFrom,blendFrom,key,blendStarted,blendDuration,wasDead,wasTurning,hasTurnExitSupport,turn:turning.saveState()});}
 function restoreState(saved:ReturnType<typeof saveState>|undefined){if(!saved)return;const state=structuredClone(saved);Object.assign(gait,state.gait);({alive,deathFrom,blendFrom,key,blendStarted,blendDuration,wasDead,wasTurning,hasTurnExitSupport}=state);turning.restoreState(state.turn);needsRemap=true;feet=undefined;}
 const walkDiagnostics=()=>({feet:body.artworkSoles().map(sole=>({x:(sole.heel.x+sole.toe.x)/2,y:sole.heel.y})),artworkSoles:body.artworkSoles(),planted:planted.map(loaded=>loaded&&body.pelvis.alpha>0),anchors,footError,reachError});
 return {rig:body.rig,fallSupport:()=>turning.supportBottom()??paintedRigBottom(body.rig),pose,saveState,restoreState,flash:body.flash,tip:body.tip,gripDiagnostics:()=>({...body.artworkGrip(),hand:'main',variant:lastPose?.authoredMotion?.variant??0}),walkDiagnostics,diagnostics:()=>({...walkDiagnostics(),turnFrame:turning.frame(),turnBottom:turning.supportBottom(),armCorrection:[0,0,0],action,variant:lastPose?.authoredMotion?.variant??0,idleWeight,artworkGrip:body.artworkGrip(),tip:body.tip(),staffButt:body.staffButt(),staffFloorCorrection,staffAngle:body.chest.rotation+body.main.shoulder.rotation+body.main.elbow.rotation+body.main.wrist.rotation,mainAngles:{shoulder:body.main.shoulder.rotation,elbow:body.main.elbow.rotation,wrist:body.main.wrist.rotation},freeAngles:{shoulder:body.off.shoulder.rotation,elbow:body.off.elbow.rotation,wrist:body.off.wrist.rotation}})};
}
