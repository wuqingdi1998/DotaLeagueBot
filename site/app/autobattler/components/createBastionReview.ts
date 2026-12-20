import {loadOrionArt} from './orionArt';
import {loadIskraArt} from './iskraArt';
import {loadBastionArt} from './bastionArt';
import {loadTurnHeads} from './turnHead';
import {rigAppearance} from './rigAppearance';
import {stageCamera} from '../model/stageCamera';
import {visibleBattleEffects} from '@/lib/autobattler/battleEffects';
import type PhaserType from 'phaser';
import {simulate,type Unit} from '@/lib/autobattler/simulation';
import {starter} from '@/lib/autobattler/catalog';
import {combatAtlases} from '../model/combatAtlases';
import {bastionIdle,bastionGesturePeak} from '../model/bastionMotion';
import {bastionReviewDuration,bastionReviewEvents,type BastionReviewControl} from '../model/bastionReview';
import {createCombatActor,drawCombatActor,resolveCombatContacts,type CombatActor} from './combatActors';
import {createCombatEffects} from './combatEffects';
import type {CombatAudio} from '../services/combatAudio';

export function createBastionReview(Phaser:typeof PhaserType,control:{current:BastionReviewControl},audio:CombatAudio,onTime:(time:number)=>void){
 const initial=simulate(starter,starter,42).frames[0].units;
 const bases=[initial.find(unit=>unit.side===0&&unit.hero==='bastion')!,initial.find(unit=>unit.side===1&&unit.hero==='iskra')!,initial.find(unit=>unit.side===0&&unit.hero==='orion')!];
 return class BastionReviewScene extends Phaser.Scene{
  actors:CombatActor[]=[];reviewTurnStarted=false;inspectionKey='';elapsed=0;revision=-1;lastReport=0;lastLanding=0;floor!:PhaserType.GameObjects.Graphics;hud!:PhaserType.GameObjects.Graphics;effects!:ReturnType<typeof createCombatEffects>;eventsForMode:ReturnType<typeof bastionReviewEvents>=[];
  preload(){loadBastionArt(this);loadIskraArt(this);loadOrionArt(this);loadTurnHeads(this);for(const id of ['bastion','iskra','orion'] as const)this.load.atlas(`${id}-cutout`,`/autobattler/${id}-cutout.webp`,combatAtlases[id]);}
  create(){this.floor=this.add.graphics();this.hud=this.add.graphics().setDepth(2000);this.reset();this.scale.on(Phaser.Scale.Events.RESIZE,this.resizeReview,this);this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>this.scale.off(Phaser.Scale.Events.RESIZE,this.resizeReview,this));}
  resizeReview(){if(!this.actors.length)return;const end=this.elapsed;this.reset();for(let time=0;time<end;time+=20)this.drawAt(time);this.elapsed=end;this.drawAt(end);}
  reset(){
   this.actors.forEach(actor=>{actor.shadow.destroy();actor.root.destroy();actor.label.destroy();actor.icons.forEach(icon=>icon.destroy());});
   const figureSize=control.current.figureScale==='battle'?stageCamera(this.scale.width,this.scale.height,1,15).figureSize:2300/1366*143;
   this.effects?.dispose();this.actors=bases.map(unit=>createCombatActor(Phaser,this,unit,this.scale.width,15,this.scale.height,figureSize));
   this.eventsForMode=bastionReviewEvents(control.current.mode,bases[0].id,bases[1].id,bases[2].id,control.current.deathFrom,control.current.turnStop);
   this.actors.forEach((actor,index)=>{actor.facing=index===1?-control.current.facing:control.current.facing;actor.actionFacing=actor.facing;actor.turnTarget=actor.facing;actor.displayScale=actor.facing;actor.turnFrom=actor.facing;});
   this.effects=createCombatEffects(this,this.scale.width,this.scale.height,audio,15);this.elapsed=0;this.reviewTurnStarted=false;this.lastLanding=0;
  }
  drawAt(time:number,canPlay=false){
   const c=control.current,width=this.scale.width,height=this.scale.height,mode=c.mode;
   let renderTime=time;
   if(mode==='Проверить меч'||mode==='Поправить щит'){
    const seed=[...bases[0].id].reduce((value,char)=>value*31+char.charCodeAt(0),17)>>>0,kind=mode==='Проверить меч'?0:1;
    for(let t=0;t<36000;t+=25)if(bastionIdle(t,seed).kind===kind&&bastionIdle(t,seed).weight>.995){renderTime=t+time%(kind===0?2400:2900)-(kind===0?1200:1450);break;}
   }
   if(mode.includes('→ атака'))renderTime=bastionGesturePeak(bases[0].id,mode.includes('щитом')?1:0)-300+time;
   const walking=mode==='Ходьба'||mode==='Смерть'&&c.deathFrom==='Ходьба'&&time<1200||mode==='Переходы'&&(time<1300||time>=2800&&time<3100||time>4900);
   const hasWalkPath=mode==='Ходьба'||mode==='Смерть'&&c.deathFrom==='Ходьба'||mode==='Переходы';
   const move=(mode==='Ходьба'?time:mode==='Переходы'?Math.min(time,1300)+Math.max(0,Math.min(800,time-4900))-Math.max(0,time-5700):mode==='Смерть'&&c.deathFrom==='Ходьба'?Math.min(time,1200):0)*.08*c.walkSpeed;
   const verticalTravel=(mode==='Ходьба'?6000:mode==='Переходы'?2100:1200)*.08*c.walkSpeed*c.diagonal*.12;
   const figure=this.actors[0].size,diagonalOffset=c.diagonal*figure*.22;
   const anchorX=c.facing>0?width*.35:width*.65,baseX=anchorX+(hasWalkPath?-(mode==='Переходы'?1300*.08*c.walkSpeed:150)*c.facing:0),baseY=hasWalkPath?height-20-Math.max(0,verticalTravel):c.diagonal?height-12-Math.max(0,diagonalOffset):height*.77;
   const distancePreset=c.distance===200?0:c.distance===320?2:1,isBash=mode==='Удар щитом'||mode==='Смерть'&&c.deathFrom==='Навык',distance=figure*(isBash?[.42,.50,.60]:[.60,.74,.88])[distancePreset],horizontal=Math.sqrt(distance*distance-diagonalOffset*diagonalOffset);
   const bashDistance=figure*[.42,.50,.60][distancePreset],bashHorizontal=Math.sqrt(bashDistance*bashDistance-diagonalOffset*diagonalOffset),bashApproach=mode==='Переходы'?Math.max(0,Math.min(1,(time-2800)/300))*(horizontal-bashHorizontal):0;
   const source={x:baseX+(move+bashApproach)*c.facing,y:baseY+move*c.diagonal*.12},target={x:anchorX+horizontal*c.facing,y:baseY+diagonalOffset};
   const locations=[source,target,{x:anchorX-c.facing*220,y:baseY+12}];
   const units=bases.map((base,index):Unit=>({...base,x:locations[index].x/width*1000,y:(locations[index].y/height-.27)/.63*500}));
   for(const unit of units){const damage=this.eventsForMode.filter(event=>event.target===unit.id&&event.kind==='damage'&&event.time>=0&&event.time<=renderTime).reduce((sum,event)=>sum+event.amount,0);unit.hp=Math.max(0,unit.hp-damage);}
   const attacker=units[0];if(mode==='Смерть'&&time>=1200)attacker.hp=0;
   if(mode==='Разворот'&&c.turnStop==='stun'&&time>=450&&time<1050)attacker.stunnedUntil=1050;
   if(mode==='Оглушение'&&time>=500&&time<1400)attacker.stunnedUntil=1400;
   if(mode==='Состояния'&&time>=500){attacker.poisonUntil=3200;attacker.hasteUntil=3000;attacker.weakUntil=2800;attacker.shieldUntil=2500;attacker.shield=time<2500?300:0;attacker.stunnedUntil=time>=1000&&time<1800?1800:0;attacker.effectDurations={poison:2700,haste:2500,weaken:2300,shield:2000,stun:800};}
   this.game.canvas.dataset.statuses=visibleBattleEffects(attacker,renderTime).map(effect=>effect.id).join(',');
   if(mode==='Блок щитом'){attacker.shield=time>=600?340:400;attacker.shieldUntil=5000;}
   if(mode==='Каменный обет'&&time>=800){attacker.shield=600;units[2].shield=600;attacker.shieldUntil=5800;units[2].shieldUntil=5800;}
   this.floor.clear();if(c.appearance==='silhouette')this.floor.fillStyle(0xd9dfe6).fillRect(0,0,width,height);this.floor.lineStyle(1,0x6d9baa,.18);for(let x=0;x<width;x+=40)this.floor.lineBetween(x,height*.55,x-120,height);
   this.floor.lineStyle(1,0xa3c5d4,.38);this.floor.lineBetween(0,baseY,width,baseY);
   this.hud.clear();
   units.forEach((unit,index)=>{
    const isVisible=index===0||index===1&&!['Ожидание','Проверить меч','Поправить щит','Ходьба','Разворот'].includes(mode)||index===2&&mode==='Каменный обет';
    this.actors[index].root.setVisible(isVisible);this.actors[index].label.setVisible(isVisible);
    if(!isVisible){this.actors[index].overlays.forEach(image=>image.setVisible(false));return;}
    if(mode==='Разворот'&&index===0&&time>=300&&!this.reviewTurnStarted){this.reviewTurnStarted=true;Object.assign(this.actors[index],{facing:-c.facing,turnTarget:-c.facing,turnFrom:c.facing,turnStarted:300});}
    const next={...unit,x:unit.x+(index===0&&walking? 1.5*c.facing*(mode==='Переходы'&&time>5700?-1:1):0)};
    drawCombatActor(this.actors[index],unit,next,this,this.hud,this.eventsForMode,renderTime,{width,height,isMarching:false,marchProgress:0,isBoss:false,entry:1,poseTime:renderTime,version:15,units,project:point=>({x:point.x/1000*width,y:(.27+point.y/500*.63)*height}),isReducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});
   });
   const contactResult=resolveCombatContacts(this.actors,units);
   if(c.showLabels===false)this.hud.clear();
   this.actors.forEach(actor=>{rigAppearance(actor.root,c.appearance??'color');if(c.showLabels===false)actor.label.setVisible(false);actor.shadow.setVisible(c.showEffects!==false);});
   const anchors=Object.fromEntries(units.map((unit,index)=>[unit.id,{size:this.actors[index].size,x:this.actors[index].root.x,y:this.actors[index].root.y,tip:this.actors[index].tip?.(),shield:this.actors[index].shieldTip?.(),blades:this.actors[index].bladeSources?.(),impact:this.actors[index].impactPoint,contact:this.actors[index].contactShape?.(),action:this.actors[index].lastPose?.authoredMotion}]));
   this.effects.setVisible(c.showEffects!==false);
   this.effects.draw(this.eventsForMode,units,renderTime,canPlay&&!c.isMuted,[],anchors);
   const diagnostic=this.actors[0].diagnostics!(),errors=diagnostic.feet.map((foot,index)=>Math.hypot(foot.x-diagnostic.anchors[index].x,foot.y-diagnostic.anchors[index].y));
   if(diagnostic.landings>this.lastLanding&&canPlay&&!c.isMuted)audio.play('armoredStep');this.lastLanding=diagnostic.landings;
   if(c.showFeet&&attacker.hp>0)diagnostic.feet.forEach((foot,index)=>{this.floor.fillStyle(diagnostic.planted[index]?0x7febbd:0xe7b96c,.8);this.floor.fillEllipse(foot.x,foot.y+1,12,4);});
   const tip=c.mode==='Удар щитом'?this.actors[0].shieldTip!():this.actors[0].swordTip!(),victim=this.actors[1],contactGap=Math.hypot(Math.max(0,Math.abs(tip.x-victim.root.x)-victim.size*.23),Math.max(0,victim.root.y-victim.size*.75-tip.y,tip.y-(victim.root.y-victim.size*.2)));
   this.game.canvas.dataset.bastion=JSON.stringify({...diagnostic,targetDistance:distance,pixelContactMiss:contactResult.pixelMiss,size:this.actors[0].size,root:{x:this.actors[0].root.x,y:this.actors[0].root.y},legacyBodyBoxGap:contactGap,contactGap:contactResult.pixelMiss,contactChecks:contactResult.checks,footError:Math.max(...errors),groundOverlap:Math.max(0,(attacker.hp<=0?(this.actors[0].fallSupport?.()??this.actors[0].body.getBounds().bottom):this.actors[0].body.getBounds().bottom)-(attacker.hp<=0?source.y:Math.max(...diagnostic.anchors.map(foot=>foot.y))))});
   this.inspectionKey=`${c.showEffects}:${c.showLabels}`;this.game.canvas.dataset.effectLayersVisible=String(this.effects.visible());
   this.game.canvas.dataset.reviewTime=String(Math.round(time));this.game.canvas.dataset.reviewMode=mode;
  }
  update(_now:number,delta:number){
   const c=control.current,duration=bastionReviewDuration(c.mode);
   if(c.revision!==this.revision){this.revision=c.revision;this.reset();const end=c.position;for(let time=0;time<end;time+=20)this.drawAt(time);this.elapsed=end;this.drawAt(end);}
   else if(c.isPlaying){this.elapsed+=Math.min(80,delta)*c.speed;if(this.elapsed>duration){this.reset();this.elapsed=0;}this.drawAt(this.elapsed,true);}
   else if(this.inspectionKey!==`${c.showEffects}:${c.showLabels}`)this.drawAt(this.elapsed);
   if(performance.now()-this.lastReport>100){this.lastReport=performance.now();onTime(this.elapsed);}
  }
 };
}
