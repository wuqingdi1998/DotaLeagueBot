import {recoilAt} from '../model/combatImpact';
import {guardFacing,lungeWeight,limitStep} from '../model/bodyTravel';
import {recordedActionIndex} from '../model/recordedActionIndex';
import {bodyContactRegions,warmBodyContact} from './bodyContact';
import {visibleBodyContact} from '../model/pixelContact';
import {bastionContactHeights} from '../model/bastionClips';
import {recordedDeathTime} from '../model/recordedDeath';
import {heroAction} from '@/lib/autobattler/weaponProfiles';
import {stageCamera} from '../model/stageCamera';
import {createBastionRig} from './bastionRig';
import {createIskraRig} from './iskraRig';
import {createRutaRig} from './rutaRig';
import {createAuthoredOrionRig} from './authoredOrionRig';
import {createAuthoredSelenaRig} from './authoredSelenaRig';
import {orionContactHeights} from '../model/orionClips';
import {authoredMotion} from '../model/authoredMotion';
import {bastionActionWeight,bastionMotion,bastionContactWeight} from '../model/bastionMotion';
import {meleeContact,contactShapeGap} from '../model/weaponContact';
import {groundRig} from './groundRig';
import {combatFigureSize} from '../model/arenaSizing';
import {attackAim} from '../model/attackAim';
import {gameTypography} from '../model/typography';
import type Phaser from 'phaser';
import type {Unit} from '@/lib/autobattler/simulation';
import {heroById} from '@/lib/autobattler/catalog';
import {projectFormation} from '@/lib/autobattler/formationGeometry';
import {heroVisuals} from '../model/visuals';
import {actorAction,attackPose,smooth,type CombatEvent} from '../model/combatPresentation';
import {createHumanoidRig,type RigPose} from './humanoidRig';
import {createOrionRig} from './orionRig';
import {createCharacterRig,poseCharacter} from './characterRig';
import {deathMotion} from '../model/deathMotion';

export function screenPosition(unit:Pick<Unit,'x'|'y'>,width:number,height:number,version=6,chapter=1){if(version>=12)return stageCamera(width,height,chapter,version).worldPoint(unit);const point=projectFormation(unit,version);return {x:point.x/100*width,y:point.y/100*height};}

export function createCombatActor(Phaser:typeof import('phaser'),scene:Phaser.Scene,unit:Unit,width:number,version=6,height=700,figureSize?:number,chapter=1){
 const size=figureSize??(version>=7?combatFigureSize(width,height):(width<800?114:145)),root=scene.add.container(0,0);
 const tone=chapter===2?0xdce8e8:chapter===3?0xffead7:0xfff6e9;
 const mass=unit.hero==='bastion'?1.2:unit.hero==='orion'?1.05:unit.hero==='ruta'?.8:.9;
 const shadow=scene.add.ellipse(0,0,size*.47*mass,size*.075*mass,0x182022,.28);
 const bastion=unit.hero==='bastion'?createBastionRig(scene,size,tone):undefined;
 const iskra=unit.hero==='iskra'&&scene.textures.exists('iskra-anatomy')?createIskraRig(scene,size,tone):undefined;
 const ruta=unit.hero==='ruta'&&scene.textures.exists('ruta-anatomy')?createRutaRig(scene,size,tone):undefined;
 const authoredSelena=unit.hero==='selena'&&scene.textures.exists('selena-anatomy')?createAuthoredSelenaRig(scene,size,tone):undefined;
 const articulated=!iskra&&!ruta&&!authoredSelena&&(unit.hero==='iskra'||unit.hero==='selena'||unit.hero==='ruta')?createHumanoidRig(scene,unit.hero,size,tone):undefined;
 const authoredOrion=unit.hero==='orion'&&scene.textures.exists('orion-anatomy')?createAuthoredOrionRig(scene,size,tone):undefined;
 const orion=unit.hero==='orion'&&!authoredOrion?createOrionRig(scene,size,tone):undefined;
 const mesh=bastion||iskra||ruta||authoredOrion||authoredSelena||articulated||orion?undefined:createCharacterRig(Phaser,scene,unit.hero,size);
 const body=bastion?.rig??iskra?.rig??authoredSelena?.rig??authoredOrion?.rig??ruta?.rig??articulated?.rig??orion?.rig??mesh!;
 if('list' in body)warmBodyContact(body);
 const pose=(pose:RigPose)=>{
  if(bastion)bastion.pose(pose);
  else if(iskra)iskra.pose(pose);
  else if(ruta)ruta.pose(pose);
  else if(authoredOrion)authoredOrion.pose(pose);
  else if(authoredSelena)authoredSelena.pose(pose);
  else if(articulated)articulated.pose(pose);
  else if(orion)orion.pose(pose);
  else poseCharacter(mesh!,pose.stride,pose.isWalking,pose.attack||pose.cast);
 };
 root.add(body);
 const label=scene.add.text(0,0,heroById[unit.hero].name,{fontSize:width<800?'16px':'14px',fontFamily:gameTypography.interface,color:unit.side?'#ffd0c6':'#c3f9ed',stroke:'#071323',strokeThickness:3}).setOrigin(.5).setDepth(2100);
 label.setData('unitId',unit.id);
 const icons:Phaser.GameObjects.Text[]=[];
 return {overlays:[] as Phaser.GameObjects.Image[],side:unit.side,root,body,shadow,fallRotation:bastion?.fallRotation??authoredOrion?.fallRotation??authoredSelena?.fallRotation,fallSupport:bastion?.fallSupport??iskra?.fallSupport??authoredSelena?.fallSupport??authoredOrion?.fallSupport??ruta?.fallSupport,shadowDensity:.23+mass*.065,label,icons,pose,gripDiagnostics:iskra?.gripDiagnostics??authoredSelena?.gripDiagnostics??authoredOrion?.gripDiagnostics??ruta?.gripDiagnostics??articulated?.gripDiagnostics,contactShape:bastion?.contactShape??iskra?.contactShape??authoredSelena?.contactShape??authoredOrion?.contactShape??articulated?.contactShape,tip:bastion?.tip??iskra?.tip??authoredSelena?.tip??authoredOrion?.tip??ruta?.tip??articulated?.tip??orion?.tip,bladeSources:authoredSelena?.bladeSources,swordTip:bastion?.swordTip,shieldTip:bastion?.shieldTip??authoredOrion?.shieldTip,authoredDiagnostics:iskra?.diagnostics??authoredSelena?.diagnostics??authoredOrion?.diagnostics??ruta?.diagnostics,diagnostics:bastion?.diagnostics,saveRigState:bastion?.saveState??iskra?.saveState??authoredSelena?.saveState??authoredOrion?.saveState??ruta?.saveState??articulated?.saveState??orion?.saveState,restoreRigState:(state:unknown)=>{if(bastion)bastion.restoreState(state as ReturnType<typeof bastion.saveState>);else if(iskra)iskra.restoreState(state as ReturnType<typeof iskra.saveState>);else if(ruta)ruta.restoreState(state as ReturnType<typeof ruta.saveState>);else if(authoredSelena)authoredSelena.restoreState(state as ReturnType<typeof authoredSelena.saveState>);else if(authoredOrion)authoredOrion.restoreState(state as ReturnType<typeof authoredOrion.saveState>);else if(articulated)articulated.restoreState(state as ReturnType<typeof articulated.saveState>);else if(orion)orion.restoreState(state as ReturnType<typeof orion.saveState>);},walkDiagnostics:iskra?.walkDiagnostics??authoredSelena?.walkDiagnostics??authoredOrion?.walkDiagnostics??ruta?.walkDiagnostics??articulated?.walkDiagnostics??orion?.walkDiagnostics,lastPose:undefined as RigPose|undefined,targetId:undefined as string|undefined,shieldTargetId:undefined as string|undefined,lastBastionLanding:0,pixelContactMiss:0,impactPoint:undefined as {x:number;y:number}|undefined,actionFacingTarget:undefined as {time:number;source:{x:number;y:number};target?:{x:number;y:number}}|undefined,facingAction:'',actionFacing:unit.side?-1:1,turnTarget:unit.side?-1:1,turnFrom:unit.side?-1:1,turnStarted:-1000,displayScale:unit.side?-1:1,deathTime:-1,size,stridePhase:0,lastTravelTime:-1000,lastPoseTime:0,lastX:unit.x,lastY:unit.y,facing:unit.side?-1:1};
}
export type CombatActor=ReturnType<typeof createCombatActor>;

export function drawCombatActor(actor:CombatActor,unit:Unit,next:Unit,scene:Phaser.Scene,g:Phaser.GameObjects.Graphics,events:CombatEvent[],time:number,options:{width:number;height:number;isMarching:boolean;marchProgress:number;isBoss:boolean;entry:number;poseTime:number;version?:number;units?:Unit[];isReducedMotion?:boolean;positions?:Record<string,{x:number;y:number}>;facingPositions?:(id:string,target:string,time:number)=>{source:{x:number;y:number};target:{x:number;y:number}}|undefined;chapter?:number;project?:(point:{x:number;y:number})=>{x:number;y:number}}){
 const project=(point:{x:number;y:number})=>options.project?.(point)??screenPosition(point,options.width,options.height,options.version);
 const {width,isMarching,marchProgress,isBoss,entry}=options,position=options.positions?.[unit.id]??project(unit);
 const motion=actorAction(events,unit.id,time),bastion=unit.hero==='bastion'?bastionMotion(events,unit.id,time,unit.stunnedUntil>time,options.version??6):undefined;
 const authored=actor.authoredDiagnostics?authoredMotion(events,unit.hero,unit.id,time,unit.stunnedUntil>time,options.version??6):undefined;
 if(authored){const value=authored.age===undefined?0:attackPose(authored.age,0,authored.kind!=='attack',authored.windup);motion.actionKind=authored.kind;motion.targetId=authored.target;motion.variant=authored.variant;motion.attack=authored.kind==='attack'?value:0;motion.cast=authored.kind&&authored.kind!=='attack'?value:0;motion.isUltimate=authored.kind==='skill';}
 if(bastion?.attackTarget)motion.targetId=bastion.attackTarget;else if(bastion?.basicTarget)motion.targetId=bastion.basicTarget;
 const targetUnit=motion.targetId?options.units?.find(other=>other.id===motion.targetId):undefined;
 const targetPosition=targetUnit?(options.positions?.[targetUnit.id]??project(targetUnit)):undefined;
 if(unit.hp>0&&unit.stunnedUntil<=time){if(isMarching)actor.facing=1;else if(Math.abs(project(next).x-project(unit).x)>1&&Math.abs(motion.attack)<.05&&Math.abs(motion.cast)<.05)actor.facing=Math.sign(project(next).x-project(unit).x);else if(targetPosition&&Math.abs(targetPosition.x-position.x)>Math.max(8,actor.size*.12))actor.facing=Math.sign(targetPosition.x-position.x);else{const future=project(next),current=project(unit);if(Math.abs(future.x-current.x)>1)actor.facing=Math.sign(future.x-current.x);}}
 const actionAge=bastion?.attackAge??bastion?.basicAge;
 if(bastion?.actionKey&&actionAge!==undefined&&actionAge<=160){if(actor.facingAction===bastion.actionKey)actor.facing=actor.actionFacing;else{actor.facingAction=bastion.actionKey;const planned=motion.targetId?options.facingPositions?.(unit.id,motion.targetId,time-actionAge):undefined,source=planned?.source??position,target=planned?.target??targetPosition;actor.actionFacing=target&&Math.abs(target.x-source.x)>8?Math.sign(target.x-source.x):actor.facing;actor.facing=actor.actionFacing;}}else if(bastion){actor.facingAction=bastion.actionKey??'';actor.actionFacing=actor.facing;}
 if(!bastion&&motion.targetId&&unit.hp>0){const preparation=recordedActionIndex(events,unit.id)?.own.findLast(event=>event.kind==='prepare'&&event.time<=time);if(authored?.age!==undefined?authored.age<=160:preparation&&time<=preparation.time+(preparation.duration??400)+160){const key=authored?.key??`${preparation!.time}-${preparation!.action}`;if(actor.facingAction===key)actor.facing=actor.actionFacing;else{actor.facingAction=key;const planned=authored?.age!==undefined?options.facingPositions?.(unit.id,motion.targetId,time-authored.age):undefined,source=planned?.source??position,target=planned?.target??targetPosition;actor.actionFacingTarget={time,source:{...source},target:target?{...target}:undefined};actor.actionFacing=target&&Math.abs(target.x-source.x)>8?Math.sign(target.x-source.x):actor.facing;actor.facing=actor.actionFacing;}}}
 if(!isMarching&&entry>=1&&unit.hp>0&&actor.facing!==actor.turnTarget&&!authored?.kind&&!bastion?.actionKey&&options.facingPositions){
  const nextPrep=recordedActionIndex(events,unit.id)?.own.find(event=>event.kind==='prepare'&&event.time>time&&event.time<=time+550);
  if(nextPrep&&guardFacing(actor.turnTarget,options.facingPositions(unit.id,nextPrep.target,nextPrep.time+(nextPrep.duration??0))))actor.facing=actor.turnTarget;
 }
 if(unit.hp>0&&options.poseTime<actor.turnStarted+300)actor.facing=actor.turnTarget;
 const direction=actor.facing;
 const visual=heroVisuals[unit.hero];
 const previousPosition=project({x:actor.lastX,y:actor.lastY});
 const elapsed=Math.max(0,Math.min(100,options.poseTime-actor.lastPoseTime)),rawPosition=project(unit),distance=Math.hypot(rawPosition.x-previousPosition.x,rawPosition.y-previousPosition.y);
 const isMoving=isMarching||distance>.02*actor.size/150||entry<1;
 if(isMoving&&elapsed>0)actor.stridePhase+=(isMarching||entry<1?elapsed*.006:distance*.08)*visual.stride;
 actor.lastPoseTime=options.poseTime;actor.lastX=unit.x;actor.lastY=unit.y;
 const stride=options.isReducedMotion?0:Math.sin(actor.stridePhase+visual.phase),isDead=unit.hp<=0;
 actor.icons.forEach(icon=>icon.setVisible(false));
 if(isDead&&actor.deathTime<0)actor.deathTime=recordedDeathTime(events,unit.id,time);
 if(!isDead)actor.deathTime=-1;
 const dying=deathMotion(isDead?time-actor.deathTime:0,unit.hero),death=isDead?dying.collapse:0;
 const isActing=!isMarching&&entry>=1&&unit.stunnedUntil<=time&&!isDead;
 const attack=isActing?motion.attack:0,cast=isActing?motion.cast:0;
 // Recorded ground travel owns the legs even while the upper body prepares an action.
 // Pausing or redrawing the same frame must not start a stopping step.
 if(isMoving)actor.lastTravelTime=options.poseTime;
 const coasting=options.poseTime>=actor.lastTravelTime&&options.poseTime-actor.lastTravelTime<55&&!motion.targetId;
 const walk=(elapsed===0&&actor.lastPose?actor.lastPose.isWalking:isMoving||coasting)&&!isDead&&unit.stunnedUntil<=time;
 const profile=heroAction(unit.hero,motion.actionKind??'attack');
 const isMelee=profile?profile.delivery==='melee':heroById[unit.hero].range<100&&!motion.isUltimate;
 const bastionStep=bastion&&isActing?Math.max(bastionActionWeight(bastion,'attack'),bastionActionWeight(bastion,'basic')):0;
 const modern=(options.version??6)>=15;
 const stepWeight=bastion?bastionStep:modern&&authored?.age!==undefined&&isActing?
  lungeWeight(authored.age,authored.windup,authored.recovery):Math.max(attack,cast);
 let step=isMelee&&targetPosition?meleeContact(position,targetPosition,actor.size,stepWeight):position;
 if(bastion&&bastion.basicAge!==undefined&&isActing){
  const shieldUnit=options.units?.find(other=>other.id===bastion.basicTarget);
  if(shieldUnit){
   const shieldPoint=options.positions?.[shieldUnit.id]??project(shieldUnit),otherMotion=actorAction(events,shieldUnit.id,time),otherTarget=options.units?.find(other=>other.id===otherMotion.targetId);
   const predicted=otherTarget&&heroById[shieldUnit.hero].range<100&&!otherMotion.isUltimate?meleeContact(shieldPoint,options.positions?.[otherTarget.id]??project(otherTarget),actor.size,Math.max(otherMotion.attack,otherMotion.cast)):shieldPoint;
   const dx=predicted.x-position.x,dy=predicted.y-position.y,distance=Math.hypot(dx,dy),weight=bastionActionWeight(bastion,'basic');
   const travel=Math.max(0,Math.min(actor.size*1.65,distance-actor.size*.45))*weight,shieldStep={x:position.x+dx/Math.max(1,distance)*travel,y:position.y+dy/Math.max(1,distance)*travel};
   const regularDistance=Math.hypot(step.x-position.x,step.y-position.y),shieldDistance=Math.hypot(shieldStep.x-position.x,shieldStep.y-position.y),a=(regularDistance+1)**8,b=(shieldDistance+1)**8;
   step={x:(step.x*a+shieldStep.x*b)/(a+b),y:(step.y*a+shieldStep.y*b)/(a+b)};
  }
 }
 if((options.version??6)>=11){
  const shield=(options.version??6)>=12&&bastion?.basicAge!==undefined;
  const cap=actor.size*(shield ? .20 : .10);
  step=limitStep(position,step,modern?cap*Math.max(0,stepWeight):cap);
 }
 const lunge=isMelee?step.x-position.x:Math.max(0,attack)*3*direction;
 const entryDistance=modern?Math.min(width*.08,actor.size*.7):width*(unit.side===1 ? .2 : .08);
 const entryX=(unit.side===1?1:-1)*(1-entry)*entryDistance;
 const marchX=isMarching&&(options.version??6)<7?smooth(marchProgress)*width*(isDead?-.045:.07):0;
 const recoil=isDead||options.isReducedMotion?0:recoilAt(events,unit.id,time,unit.maxHp,id=>{
  const attacker=options.units?.find(other=>other.id===id);
  if(!attacker)return 1;
  const point=options.positions?.[id]??project(attacker);
  return (point.x-position.x)*direction<0?-1:1;
 });
 const hit=recoil*(motion.targetId ? .65 : 1);
 const displacement=bastion?0:hit*direction*actor.size*.029;
 const x=position.x+lunge+entryX+marchX-displacement;let y=position.y+(isMelee?step.y-position.y:0)+(isDead?dying.vertical:options.isReducedMotion||bastion||actor.walkDiagnostics?0:walk?Math.abs(stride)*2.2:Math.sin(time/650+visual.phase)*1.2);
 let isTurning=false;
 const turnStun=recordedActionIndex(events,unit.id)?.received.findLast(event=>event.kind==='stun'&&event.time<=time&&event.time+(event.duration??0)>time-elapsed);
 if(turnStun&&options.poseTime<actor.turnStarted+300)actor.turnStarted+=Math.max(0,Math.min(time,turnStun.time+(turnStun.duration??0))-Math.max(time-elapsed,turnStun.time));
 if(!isDead&&!options.isReducedMotion){if(actor.turnTarget!==direction){actor.turnFrom=Math.sign(actor.displayScale)||actor.facing;actor.turnTarget=direction;actor.turnStarted=options.poseTime;}const progress=Math.max(0,Math.min(1,(options.poseTime-actor.turnStarted)/300));isTurning=progress<1;actor.displayScale=progress<.5?actor.turnFrom:direction;}else if(!isDead)actor.displayScale=direction;
 actor.root.setPosition(x,y).setDepth(position.y).setScale(actor.displayScale*(isBoss?1.22:1),isBoss?1.22:1).setRotation((isDead?dying.fall:0)*direction*1.48).setAlpha(isDead?dying.alpha:1);
 actor.shadow.setPosition(x+actor.size*(options.chapter===3?-.05:.05),position.y+2).setDepth(position.y-.2).setScale(isBoss?1.22:1).setAlpha(isDead?dying.alpha*.22:actor.shadowDensity*(options.chapter===2?1.18:1)).setRotation(-.08);
 const contactHeight=bastion?.attackAge!==undefined?bastionContactHeights[bastion.variant%4]:unit.hero==='orion'&&authored?.kind==='attack'?orionContactHeights[authored.variant%4]:.5;
 const contact=isMelee&&targetPosition&&isActing?{x:((targetPosition.x)-x)*direction*150/actor.size,y:(targetPosition.y-actor.size*contactHeight-y)*150/actor.size}:undefined;
 const shieldTarget=bastion?.basicTarget?options.units?.find(other=>other.id===bastion.basicTarget):undefined,shieldPosition=shieldTarget?(options.positions?.[shieldTarget.id]??project(shieldTarget)):undefined;
 const shieldContact=shieldPosition&&isActing?{x:(shieldPosition.x-x)*direction*150/actor.size-18,y:(shieldPosition.y-actor.size*.60-y)*150/actor.size}:undefined;
 const bastionPose=bastion?{...bastion,attackAge:isActing?bastion.attackAge:undefined,basicAge:isActing?bastion.basicAge:undefined,ultimateAge:isActing?bastion.ultimateAge:undefined}:undefined;
 actor.lastPose={authoredMotion:authored,contactHeight,authoredContact:contact,authoredShieldContact:shieldContact,attackVariant:motion.variant,attackHand:profile?.hands==='alternating'&&motion.variant%2?'off':'main',actionId:profile?.id,isDead,isTurning,turnProgress:isTurning?Math.max(0,Math.min(1,(options.poseTime-actor.turnStarted)/300)):1,bastion:bastionPose,shieldContact,locomotionGround:(options.version??6)>=11?{x:position.x+entryX+marchX,y:position.y,scale:actor.size/150*(isBoss?1.22:1),facing:Math.sign(actor.root.scaleX),widthScale:Math.abs(actor.displayScale)}:undefined,ground:{x,y,scale:actor.size/150*(isBoss?1.22:1),facing:Math.sign(actor.root.scaleX),widthScale:Math.abs(actor.displayScale)},isReducedMotion:options.isReducedMotion,contact,stride,isWalking:walk,attack,cast,fallAngle:Math.abs(actor.root.rotation),aim:targetPosition&&isActing&&!motion.isUltimate?attackAim(position,targetPosition):0,hit,death,time:options.isReducedMotion?0:isDead?actor.deathTime+dying.poseAge:options.poseTime};
 actor.targetId=contact?targetUnit?.id:undefined;actor.shieldTargetId=shieldContact?shieldTarget?.id:undefined;actor.pose(actor.lastPose);
 if(isDead){groundRig(actor,position.x,position.y,direction,dying.fall);y=actor.root.y;}
 actor.body.setRotation(actor.fallRotation?.()??(isDead||contact||bastion||actor.walkDiagnostics?0:cast*.045+attack*.065-hit*.065));
 actor.label.setVisible(!isDead&&actor.root.getBounds().contains(scene.input.activePointer.worldX,scene.input.activePointer.worldY)).setPosition(x+(width<800?(unit.side?24:-24):0),y+12);
 if(isDead){if(dying.dust>0){g.fillStyle(0xcfb38e,dying.dust*.16);g.fillEllipse(position.x+direction*actor.size*.35,position.y,actor.size*(.5+dying.dust*.35),9);}return;}
 if(unit.side===1){
  const barWidth=actor.size*.48,barY=y-actor.size*.96-12;
  g.fillStyle(0x07101a,.86);g.fillRoundedRect(x-barWidth/2-2,barY-2,barWidth+4,14,3);
  g.fillStyle(0xe97979);g.fillRect(x-barWidth/2,barY,barWidth*Math.max(0,unit.hp/unit.maxHp),6);
  g.fillStyle(0xe7c775);g.fillRect(x-barWidth/2,barY+9,barWidth*unit.energy/100,3);
 }
 if(unit.side===1&&unit.shield>0){
  const w=actor.size*.48;
  g.fillStyle(0xa2ddff,.95);g.fillRect(x-w/2,y-actor.size*.96-8,w*Math.min(1,unit.shield/unit.maxHp),2);
 }
 if(isBoss){g.lineStyle(2,0xe2ad5c,.65);g.strokeEllipse(x,y,95,22);}
}

/** Resolve arms after both attackers have taken their visual steps. */
export function resolveCombatContacts(actors:CombatActor[],units:Unit[],diagnostics=true){
 for(const actor of actors)actor.impactPoint=undefined;
 let checks=0,miss=0,pixelMiss=0,hiddenContacts=0,pixelWorst='',worst='';const heroes=new Set<string>(),directions=new Set<string>(),facings=new Set<number>();
 actors.forEach(actor=>{
  if(!actor.targetId||!actor.lastPose||!actor.lastPose.contact)return;
  const index=units.findIndex(unit=>unit.id===actor.targetId),target=actors[index];
  if(!target)return;
  const point={x:target.root.x,y:target.root.y-target.size*(actor.lastPose.contactHeight??.5)};
  const shieldIndex=units.findIndex(unit=>unit.id===actor.shieldTargetId),shieldTarget=actors[shieldIndex];
  const shieldContact=shieldTarget?{x:(shieldTarget.root.x-actor.root.x)*actor.facing*150/actor.size-18,y:(shieldTarget.root.y-shieldTarget.size*.60-actor.root.y)*150/actor.size}:actor.lastPose.shieldContact;
  const contact={x:(point.x-actor.root.x)*actor.facing*150/actor.size,y:(point.y-actor.root.y)*150/actor.size};
  actor.lastPose={...actor.lastPose,shieldContact,contact,authoredContact:contact,authoredShieldContact:shieldContact,pixelContact:false};actor.pose(actor.lastPose);
  const b=actor.lastPose.bastion,a=actor.lastPose.authoredMotion,authoredAge=a?.kind==='attack'||a?.kind==='basic'?a.age:undefined,isAuthored=!!b||authoredAge!==undefined,isBastionContact=b?[b.attackAge,b.basicAge].some(age=>age!==undefined&&age>=0&&age<=50):authoredAge!==undefined&&authoredAge>=0&&authoredAge<=50;
  const isShield=!!b&&b.basicAge!==undefined,contactTarget=isShield&&shieldTarget?shieldTarget:target;
  actor.pixelContactMiss=0;
  if(isAuthored&&bastionContactWeight(b?.attackAge??b?.basicAge??authoredAge)>0){
   const regions=bodyContactRegions(contactTarget.root),shape=actor.contactShape?.();
   if(shape){
    let nearest=visibleBodyContact(regions,shape,actor.size*.2);
    for(let iteration=0;iteration<3&&nearest&&nearest.distance>0;iteration++){
     const local={x:(nearest.x-actor.root.x)*actor.facing*150/actor.size,y:(nearest.y-actor.root.y)*150/actor.size};
     actor.lastPose={...actor.lastPose,pixelContact:true,contactAlong:nearest.along,...(isShield?{shieldContact:local}:{contact:local})};actor.pose(actor.lastPose);nearest=visibleBodyContact(regions,actor.contactShape!()!,actor.size*.2);
    }
    const corrected=nearest;actor.pixelContactMiss=corrected?.distance??actor.size*.2+1;if(corrected?.distance===0)actor.impactPoint={x:corrected.x,y:corrected.y};
   }
  }
  if(!diagnostics)return;
  if(isAuthored?isBastionContact:Math.max(actor.lastPose.attack,actor.lastPose.cast)>.99){
   if(isAuthored&&(actor.diagnostics?.().turnFrame??actor.authoredDiagnostics?.().turnFrame??-1)>=0)hiddenContacts++;
   if(isAuthored&&actor.pixelContactMiss>pixelMiss){pixelMiss=actor.pixelContactMiss;pixelWorst=JSON.stringify({actor:units[actors.indexOf(actor)].id,target:units[actors.indexOf(contactTarget)].id,targetHero:units[actors.indexOf(contactTarget)].hero,targetMotion:contactTarget.lastPose?.authoredMotion,targetPose:contactTarget.authoredDiagnostics?.(),poseTime:actor.lastPose.time,facingAction:actor.facingAction,actionFacingTarget:actor.actionFacingTarget,authoredContact:actor.lastPose.authoredContact,facing:actor.facing,displayScale:actor.displayScale,actionFacing:actor.actionFacing,turnTarget:actor.turnTarget,turnStarted:actor.turnStarted,motion:a,variant:b?.variant??a?.variant,basic:b?.basicAge,attack:b?.attackAge??authoredAge,gap:actor.pixelContactMiss,size:actor.size,from:{x:actor.root.x,y:actor.root.y},to:{x:contactTarget.root.x,y:contactTarget.root.y},shape:actor.contactShape?.(),correction:actor.diagnostics?.().armCorrection??actor.authoredDiagnostics?.().armCorrection});}
   const tip=actor.tip?.();if(tip){checks++;heroes.add(units[actors.indexOf(actor)].hero);facings.add(actor.facing);const dy=target.root.y-actor.root.y;directions.add(dy< -actor.size*.15?'up':dy>actor.size*.15?'down':'level');const shape=actor.contactShape?.()??{kind:'point' as const,from:tip,to:tip};const gap=contactShapeGap(shape,{x:contactTarget.root.x-contactTarget.size*.23,y:contactTarget.root.y-contactTarget.size*.75,width:contactTarget.size*.46,height:contactTarget.size*.55})/contactTarget.size;if(!isAuthored&&gap>miss){miss=gap;worst=JSON.stringify({source:units[actors.indexOf(actor)].hero,target:units[index].hero,tip,point,sourceFoot:{x:actor.root.x,y:actor.root.y},size:actor.size,attack:actor.lastPose.attack,cast:actor.lastPose.cast,bastion:actor.lastPose.bastion,shieldContact,shieldPoint:shieldTarget?{x:shieldTarget.root.x,y:shieldTarget.root.y,size:shieldTarget.size}:undefined});}}
  }
 });
 return {checks,miss,pixelMiss,pixelWorst,worst,hiddenContacts,heroes,directions,facings};
}
