import {recordedActionFacing} from '../model/recordedActionFacing';
import {loadIskraArt} from './iskraArt';
import {loadRutaArt} from './rutaArt';
import {loadOrionArt} from './orionArt';
import {loadSelenaArt} from './selenaArt';
import {loadBastionArt} from './bastionArt';
import {loadTurnHeads} from './turnHead';
import {rigAppearance} from './rigAppearance';
import {cacheArenaBackdrop,quietArena} from './quietArena';
import {stageCamera} from '../model/stageCamera';
import {combatLayout} from '../model/combatLayout';
import {combatFigureSize} from '../model/arenaSizing';
import {layoutCombatLabels} from './combatLabels';
import {projectBoardCell} from '@/lib/autobattler/formationGeometry';
import {gameTypography} from '../model/typography';
import {combatAtlases} from '../model/combatAtlases';
import type PhaserType from 'phaser';
import type {Battle,Unit} from '@/lib/autobattler/simulation';
import {heroById,stages} from '@/lib/autobattler/catalog';
import {heroVisuals} from '../model/visuals';
import {battleFrame,clamp,combatTiming,marchingFormation,smooth,spreadPortraitFormation,wavePresentation} from '../model/combatPresentation';
import type {CombatAudio} from '../services/combatAudio';
import {createCombatActor,drawCombatActor,resolveCombatContacts,type CombatActor} from './combatActors';
import {createCombatEffects} from './combatEffects';

export interface CombatControl {isPaused:boolean;speed:number;isMuted:boolean;focusedUnit?:string;showEffects?:boolean;showLabels?:boolean;appearance?:'color'|'gray'|'silhouette'}
export interface BattleProgress {wave:number;count:number;phase:'entry'|'fight'|'march'|'boss'}
export function createArena(Phaser:typeof PhaserType,battle:Battle,control:{current:CombatControl},onFinish:()=>void,audio:CombatAudio,onProgress:(progress:BattleProgress)=>void,onSnapshot?:(units:Unit[],time:number,focused?:string)=>void){
 const chapter=battle.chapter??stages.find(stage=>stage.team.join(',')===battle.units.filter(unit=>unit.side===1).map(unit=>unit.hero).join(','))?.chapter??1;
 const diagnostics=document.documentElement.hasAttribute('data-combat-diagnostics');
 const isReducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 return class Arena extends Phaser.Scene{
  lastFocus:string|undefined;lastSnapshot=-1000;elapsed=0;presentationElapsed=0;outro=0;entryElapsed=0;entryWave=-1;lastCue='';lastTime=-1;lastStep=0;isPreviouslyPaused=false;isFinished=false;
  bastionActions=new Set<string>();contactHeroes=new Set<string>();contactDirections=new Set<string>();contactFacings=new Set<number>();
  camera=stageCamera(1,1,chapter,battle.version);
  actors:CombatActor[]=[];width=1000;height=700;
  backgroundKey='arena';
  cachedBackdrop=false;
  environment!:PhaserType.GameObjects.Image;hud!:PhaserType.GameObjects.Graphics;actorHud!:PhaserType.GameObjects.Graphics;floor!:PhaserType.GameObjects.Graphics;contacts!:PhaserType.GameObjects.Graphics;
  shade!:PhaserType.GameObjects.Rectangle;
  clock!:PhaserType.GameObjects.Text;caption!:PhaserType.GameObjects.Text;bossTitle!:PhaserType.GameObjects.Text;
  effects!:ReturnType<typeof createCombatEffects>;
  preload(){loadBastionArt(this);loadIskraArt(this);loadRutaArt(this);loadOrionArt(this);loadSelenaArt(this);loadTurnHeads(this);
   for(const [id,atlas] of Object.entries(combatAtlases))if(battle.units.some(unit=>unit.hero===id))this.load.atlas(`${id}-cutout`,`/autobattler/${id}-cutout.webp`,atlas);
   this.load.image('arena',`/autobattler/chapter-${chapter}.webp`);
   for(const id of new Set(battle.units.map(unit=>unit.hero)))this.load.image(id,heroVisuals[id].texture);
  }
  create(){
   this.width=this.scale.width;this.height=this.scale.height;this.camera=stageCamera(this.width,this.height,chapter,battle.version);
   this.game.canvas.dataset.renderer=this.game.renderer.type===Phaser.CANVAS?'Canvas2D':'WebGL';
   this.backgroundKey=quietArena(this,chapter);
   this.environment=this.add.image(this.camera.image.x,this.camera.image.y,this.backgroundKey);
   this.layoutBackground();
   this.shade=this.add.rectangle(this.width/2,this.height/2,this.width,this.height,0x05121f,1);
   this.floor=this.add.graphics().setDepth(1);this.contacts=this.add.graphics().setDepth(2);
   this.actors=battle.units.map(unit=>createCombatActor(Phaser,this,unit,this.width,battle.version,this.height,battle.version>=12?this.camera.figureSize:undefined,chapter));
   this.actorHud=this.add.graphics().setDepth(2000);
   this.hud=this.add.graphics().setDepth(4000);
   this.effects=createCombatEffects(this,this.width,this.height,audio,battle.version,undefined,chapter);
   this.clock=this.add.text(this.width/2,24,'',{fontFamily:gameTypography.interface,fontSize:'20px',color:'#f2dfb4',stroke:'#091626',strokeThickness:4}).setOrigin(.5).setDepth(4500);
   this.bossTitle=this.add.text(this.width/2,49,'',{fontFamily:gameTypography.interface,fontSize:'15px',color:'#ffdba4',stroke:'#081323',strokeThickness:4}).setOrigin(.5).setDepth(4500);
   this.caption=this.add.text(this.width/2,this.height*.29,'',{fontFamily:gameTypography.heading,fontSize:this.width<800?'29px':'38px',color:'#fff1cf',stroke:'#091626',strokeThickness:5,align:'center'}).setOrigin(.5).setDepth(5000);
   void audio.resume();
   this.input.on('pointerdown',()=>void audio.resume());
   this.scale.on(Phaser.Scale.Events.RESIZE,this.resizeArena,this);
   this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>this.scale.off(Phaser.Scale.Events.RESIZE,this.resizeArena,this));
  }
  layoutBackground(){
   const image=this.environment;
   this.cachedBackdrop=battle.version>=12&&this.game.renderer.type===Phaser.CANVAS&&cacheArenaBackdrop(this,image,this.camera,this.backgroundKey);
   // An opaque viewport replaces every pixel, including the previous frame.
   if(this.game.renderer.type===Phaser.CANVAS)Object.assign(this.game.renderer.config,{clearBeforeRender:!this.cachedBackdrop});
   if(this.cachedBackdrop)return;
   image.setTexture(this.backgroundKey).setPosition(this.camera.image.x,this.camera.image.y);
   image.setScale(battle.version>=12?this.camera.scale:Math.max(this.width/image.width,this.height/image.height)*1.25).setTint(0xc4cbd0);
  }
  resizeArena(){
   if(!this.environment)return;
   const sources=this.effects.saveSources(),previousCamera=this.camera,previousWidth=this.width,previousHeight=this.height;
   this.width=this.scale.width;this.height=this.scale.height;this.camera=stageCamera(this.width,this.height,chapter,battle.version);
   this.layoutBackground();
   this.shade.setPosition(this.width/2,this.height/2).setDisplaySize(this.width,this.height);
   this.actors=this.actors.map((previous,index)=>{
    const actor=createCombatActor(Phaser,this,battle.units[index],this.width,battle.version,this.height,battle.version>=12?this.camera.figureSize:undefined,chapter);
    for(const key of ['deathTime','stridePhase','lastPoseTime','lastTravelTime','lastX','lastY','facing','lastBastionLanding','actionFacing','turnTarget','turnFrom','turnStarted','displayScale'] as const)actor[key]=previous[key];
    actor.facingAction=previous.facingAction;
    actor.restoreRigState?.(previous.saveRigState?.());
    previous.shadow.destroy();previous.root.destroy();previous.label.destroy();previous.icons.forEach(icon=>icon.destroy());return actor;
   });
   this.effects.dispose();this.effects=createCombatEffects(this,this.width,this.height,audio,battle.version,this.elapsed+this.outro,chapter);
   this.effects.restoreSources(sources,point=>battle.version>=12?{x:this.camera.x+(point.x-previousCamera.x)/previousCamera.scale*this.camera.scale,y:this.camera.y+(point.y-previousCamera.y)/previousCamera.scale*this.camera.scale}:{x:point.x/previousWidth*this.width,y:point.y/previousHeight*this.height});
   this.clock.setPosition(this.width/2,24);this.bossTitle.setPosition(this.width/2,49);
   this.caption.setPosition(this.width/2,this.height*.29).setFontSize(this.width<800?29:38);
   this.update(0,0);
  }
  update(_time:number,delta:number){
   const settings=control.current,step=Math.min(delta,80)*settings.speed;
   audio.setEnabled(!settings.isMuted&&!settings.isPaused);
   if(settings.isPaused&&!this.isPreviouslyPaused)audio.stop();
   this.isPreviouslyPaused=settings.isPaused;
   let phase=wavePresentation(battle,this.elapsed);
   if(this.entryWave!==phase.index){
    this.entryWave=phase.index;this.entryElapsed=0;
    if(phase.isBoss&&!settings.isMuted)audio.play('boss');
   }
   const opening=phase.isBoss?combatTiming.bossOpening:combatTiming.opening;
   if(!settings.isPaused){
    this.presentationElapsed+=step;
    if(this.entryElapsed<opening)this.entryElapsed+=step;
    else this.elapsed=Math.min(battle.duration,this.elapsed+step);
    if(this.elapsed>=battle.duration)this.outro+=step;
   }
   phase=wavePresentation(battle,this.elapsed);
   if(this.entryWave!==phase.index){this.entryWave=phase.index;this.entryElapsed=0;if(phase.isBoss&&!settings.isMuted)audio.play('boss');}
   const entry=clamp(this.entryElapsed/(phase.isBoss?combatTiming.bossOpening:combatTiming.opening));
   const progress:BattleProgress={wave:phase.index+1,count:phase.count,phase:phase.isMarching?'march':entry<1?(phase.isBoss?'boss':'entry'):'fight'};
   const cue=`${progress.wave}-${progress.phase}`;
   if(this.lastCue!==cue){this.lastCue=cue;onProgress(progress);}
   this.clock.setVisible(false);this.clock.setText(`${battle.waves?`Волна ${phase.index+1}/${phase.count} · `:''}${Math.floor(this.elapsed/60000)}:${String(Math.floor(this.elapsed/1000)%60).padStart(2,'0')}`);
   const frame=battleFrame(battle,phase.isMarching?battle.waves![phase.index].end:this.elapsed);
   const raw=phase.isMarching?marchingFormation(frame.units,phase.progress,battle.version):frame.units;
   const next=battle.version>=7?frame.next.units:spreadPortraitFormation(frame.next.units,this.width,this.height),units=battle.version>=7?raw:spreadPortraitFormation(raw,this.width,this.height),time=this.elapsed+this.outro;
   if(!this.cachedBackdrop)this.environment.x=this.camera.image.x-(battle.version>=12||isReducedMotion?0:phase.environmentOffset*this.width);
   this.floor.clear();
   if(battle.version>=8&&!phase.isMarching&&(entry<1||battle.version>=14)){
    for(let row=0;row<7;row++)for(let column=0;column<3;column++){
     const points=[[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]].map(([dr,dc])=>{
      const point=battle.version>=12?this.camera.worldPoint({x:440+(column+dc)*60,y:70+(row+dr)*60}):projectBoardCell(row+dr,column+dc);return new Phaser.Math.Vector2(battle.version>=12?point.x:point.x/100*this.width,battle.version>=12?point.y:point.y/100*this.height);
     });
     this.floor.lineStyle(1,row===3?0xb99968:0x8f967a,(entry<1?.21:.075)*(1-row*.035));
     this.floor.strokePoints(points,true);
    }
   }
   if(phase.isMarching){
    for(let i=0;i<16;i++){
     const x=((i*137-phase.progress*this.width*.4)%this.width+this.width)%this.width,y=this.height*(.64+(i%4)*.075);
     this.floor.fillStyle(0xdabf92,.12*(1-phase.progress));this.floor.fillEllipse(x,y,14,3);
    }
    if(!settings.isPaused&&!settings.isMuted&&this.elapsed-this.lastStep>340){audio.play('step');this.lastStep=this.elapsed;}
   }
   this.game.canvas.dataset.replayTime=String(this.elapsed);
   if(diagnostics){
    this.game.canvas.dataset.sceneObjects=String(this.children.list.length);
    this.game.canvas.dataset.effectsEnabled=String(settings.showEffects!==false);this.game.canvas.dataset.appearance=settings.appearance??'color';
    this.game.canvas.dataset.duration=String(battle.duration);this.game.canvas.dataset.stageProjection=JSON.stringify({x:this.camera.x,y:this.camera.y,scale:this.camera.scale});
    this.game.canvas.dataset.presentationTime=String(this.presentationElapsed);this.game.canvas.dataset.entryTime=String(this.entryElapsed);this.game.canvas.dataset.outroTime=String(this.outro);this.game.canvas.dataset.paused=String(settings.isPaused);this.game.canvas.dataset.speed=String(settings.speed);
    this.game.canvas.dataset.livingCounts=JSON.stringify([0,1].map(side=>units.filter(unit=>unit.side===side&&unit.hp>0).length));
    this.game.canvas.dataset.shieldCount=String(units.filter(unit=>unit.hp>0&&unit.shield>0).length);
    this.game.canvas.dataset.deadUnits=units.filter(unit=>unit.hp<=0).map(unit=>unit.id).join(',');
    this.game.canvas.dataset.poisonCount=String(units.filter(unit=>unit.hp>0&&unit.poisonUntil>time).length);
   }
   this.actorHud.clear();
   const positions=combatLayout(units,this.width,this.height,combatFigureSize(this.width,this.height),battle.version,chapter);
   if(diagnostics)this.game.canvas.dataset.stageCamera=JSON.stringify({chapter,scale:this.camera.scale,ground:this.camera.ground,version:battle.version});
   const focusedUnit=settings.focusedUnit??this.actors.filter((actor,index)=>units[index].hp>0&&actor.root.getBounds().contains(this.input.activePointer.worldX,this.input.activePointer.worldY)).sort((a,b)=>b.root.depth-a.root.depth)[0]?.label.getData('unitId');
   if(this.presentationElapsed-this.lastSnapshot>=100||settings.isPaused&&this.lastSnapshot!==this.presentationElapsed||this.lastFocus!==focusedUnit){onSnapshot?.(units,time,focusedUnit);this.lastFocus=focusedUnit;if(diagnostics)this.game.canvas.dataset.allyState=JSON.stringify(units.filter(unit=>unit.side===0).map(unit=>({id:unit.id,hp:String(Math.round(unit.hp)),energy:String(Math.round(unit.energy))})));this.lastSnapshot=this.presentationElapsed;}
   const recentUltimate=battle.events.findLast(event=>event.kind==='skill'&&event.time<=time&&event.time>time-650);
   const highlight=recentUltimate&&!isReducedMotion&&settings.showEffects!==false;
   // The cached image already contains the normal 10% shade.
   this.shade.setAlpha(this.cachedBackdrop?(highlight ? .17/.90 : 0):(highlight ? .27 : .10));
   units.forEach((unit,index)=>drawCombatActor(this.actors[index],unit,next[index],this,this.actorHud,battle.events,time,{width:this.width,height:this.height,isMarching:phase.isMarching,marchProgress:phase.progress,isBoss:unit.id===phase.bossId,entry:smooth(entry),poseTime:this.presentationElapsed,version:battle.version,units,isReducedMotion,positions,chapter,facingPositions:(id,target,impact)=>{if(battle.version<16)return undefined;const points=recordedActionFacing(battle,id,target,impact);return points?{source:this.camera.worldPoint(points.source),target:this.camera.worldPoint(points.target)}:undefined;},project:battle.version>=12?this.camera.worldPoint:undefined}));
   const contact=resolveCombatContacts(this.actors,units,diagnostics);
   if(recentUltimate&&!isReducedMotion&&!phase.isMarching&&settings.showEffects!==false){
    const focused=new Set([recentUltimate.actor,...battle.events.filter(event=>event.actor===recentUltimate.actor&&event.time===recentUltimate.time).map(event=>event.target)]),accent=1-(time-recentUltimate.time)/650;
    this.actors.forEach((actor,index)=>{if(units[index].hp>0&&!focused.has(units[index].id))actor.root.setAlpha(1-accent*.22);});
    const performer=this.actors[units.findIndex(unit=>unit.id===recentUltimate.actor)];if(performer){this.actorHud.lineStyle(2,0xf2d193,accent*.7);this.actorHud.strokeEllipse(performer.root.x,performer.root.y,performer.size*.9,performer.size*.24);}
   }
   const bastionDiagnostics=this.actors.map((actor,index)=>{const diagnostic=actor.diagnostics?.();if(diagnostic){if(diagnostic.landings>actor.lastBastionLanding&&!settings.isPaused&&!settings.isMuted)audio.play('armoredStep');actor.lastBastionLanding=diagnostic.landings;return {id:units[index].id,...diagnostic};}return undefined;}).filter(Boolean);
   if(diagnostics){
    this.game.canvas.dataset.bastion=JSON.stringify(bastionDiagnostics);for(const actor of bastionDiagnostics)if(actor)this.bastionActions.add(actor.action);this.game.canvas.dataset.bastionActions=[...this.bastionActions].sort().join(',');
    this.game.canvas.dataset.walkers=JSON.stringify(this.actors.map((actor,index)=>({hero:units[index].hero,id:units[index].id,isDead:units[index].hp<=0,facing:actor.facing,root:{x:actor.root.x,y:actor.root.y},...actor.walkDiagnostics?.()})));

    for(const hero of contact.heroes)this.contactHeroes.add(hero);for(const direction of contact.directions)this.contactDirections.add(direction);for(const facing of contact.facings)this.contactFacings.add(facing);
    this.game.canvas.dataset.contactHeroes=[...this.contactHeroes].sort().join(',');this.game.canvas.dataset.contactDirections=[...this.contactDirections].sort().join(',');this.game.canvas.dataset.contactFacings=[...this.contactFacings].sort().join(',');
    if(contact.pixelMiss>Number(this.game.canvas.dataset.contactPixelMiss??0))this.game.canvas.dataset.contactPixelWorst=contact.pixelWorst;
    this.game.canvas.dataset.contactPixelMiss=String(Math.max(Number(this.game.canvas.dataset.contactPixelMiss??0),contact.pixelMiss));
    this.game.canvas.dataset.contactHidden=String(Number(this.game.canvas.dataset.contactHidden??0)+contact.hiddenContacts);this.game.canvas.dataset.contactChecks=String(Number(this.game.canvas.dataset.contactChecks??0)+contact.checks);
    if(contact.miss>Number(this.game.canvas.dataset.contactMiss??0))this.game.canvas.dataset.contactWorst=contact.worst;
    this.game.canvas.dataset.contactMiss=String(Math.max(Number(this.game.canvas.dataset.contactMiss??0),contact.miss));
   }
   this.contacts.clear();
   this.actors.forEach((actor,index)=>{if(units[index].hp<=0)return;const feet=actor.walkDiagnostics?.()??actor.diagnostics?.();if(!feet)return;feet.feet.forEach((foot,i)=>{const planted=feet.planted[i];this.contacts.fillStyle(0x101a1b,planted?.35:.07);this.contacts.fillEllipse(foot.x+1,foot.y+1,actor.size*.10,actor.size*.025);});});
   const focused=this.actors.find((actor,index)=>units[index].id===focusedUnit&&units[index].hp>0);
   if(focused){const x=focused.root.x,y=focused.root.y,w=focused.size*.28;this.actorHud.lineStyle(2,focused.side?0xf0ad98:0xc7e7d5,.85);for(const sign of [-1,1]){this.actorHud.lineBetween(x+sign*w,y-7,x+sign*w,y+4);this.actorHud.lineBetween(x+sign*w,y+4,x+sign*(w-8),y+4);}focused.label.setVisible(true);}
   const occupied=settings.showLabels===false?[]:layoutCombatLabels(this.actors,this.actorHud,this.width,this.height);
   if(settings.showLabels===false){this.actorHud.clear();this.actors.forEach(actor=>actor.label.setVisible(false));}
   this.actors.forEach(actor=>{rigAppearance(actor.root,settings.appearance??'color');});
   if(diagnostics)this.game.canvas.dataset.casterPoses=JSON.stringify(this.actors.flatMap((actor,index)=>units[index].hero==='ruta'&&units[index].hp>0?[{id:units[index].id,size:actor.size,facing:actor.facing,pose:actor.authoredDiagnostics?.(),motion:actor.lastPose?.authoredMotion}]:[]));
   const anchors=Object.fromEntries(units.map((unit,index)=>[unit.id,{size:this.actors[index].size,x:this.actors[index].root.x,y:this.actors[index].root.y,tip:this.actors[index].tip?.(),shield:this.actors[index].shieldTip?.(),blades:this.actors[index].bladeSources?.(),contact:this.actors[index].contactShape?.(),action:this.actors[index].lastPose?.authoredMotion,impact:this.actors[index].impactPoint}]));
   this.effects.setVisible(settings.showEffects!==false);if(diagnostics)this.game.canvas.dataset.effectLayersVisible=String(this.effects.visible());
   this.effects.draw(battle.events,units,time,!settings.isMuted&&!settings.isPaused,occupied,anchors);if(diagnostics)this.game.canvas.dataset.actionSources=JSON.stringify(this.effects.sources());
   this.lastTime=this.elapsed;
   this.hud.clear();
   const boss=phase.bossId?units.find(unit=>unit.id===phase.bossId):undefined;
   this.bossTitle.setVisible(!!boss&&boss.hp>0);
   this.hud.fillStyle(0x081321,(phase.isMarching?phase.curtain:1-smooth(entry/.7))*.85);this.hud.fillRect(0,0,this.width,this.height);
   const isIntro=entry<1;
   this.caption.setVisible(isIntro||phase.isMarching);
   this.caption.setText(phase.isMarching?`ВОЛНА ${phase.index+1} ПРОЙДЕНА\nОтряд движется дальше`:phase.isBoss?(battle.version>=9?'ФИНАЛЬНАЯ ВОЛНА\nПоследнее столкновение':`ТРЕТЬЯ ВОЛНА\n${boss?heroById[boss.hero].name:'Босс'}`):`ВОЛНА ${phase.index+1}`);
   this.caption.setAlpha(phase.isMarching?Math.sin(phase.progress*Math.PI)*.9:Math.sin(entry*Math.PI));
   if(phase.isBoss&&isIntro){
    const actor=this.actors[units.findIndex(unit=>unit.id===phase.bossId)];
    if(actor){this.hud.lineStyle(2,0xf0be6f,(1-entry)*.5);this.hud.strokeEllipse(actor.root.x,actor.root.y,80+entry*170,20+entry*40);}
   }
   if(!this.isFinished&&this.elapsed>=battle.duration&&this.outro>=combatTiming.outro){this.isFinished=true;this.scene.pause();audio.stop();onFinish();}
  }
 };
}
