import type PhaserType from 'phaser';
import {simulate,type Unit} from '@/lib/autobattler/simulation';
import {starter} from '@/lib/autobattler/catalog';
import {combatAtlases} from '../model/combatAtlases';
import {authoredReviewEvents,authoredReviewDuration,authoredReviewTime,type AuthoredReviewControl} from '../model/authoredReview';
import {createCombatActor,drawCombatActor,resolveCombatContacts,type CombatActor} from './combatActors';
import {loadBastionArt} from './bastionArt';
import {loadIskraArt} from './iskraArt';
import {loadRutaArt} from './rutaArt';
import {loadOrionArt} from './orionArt';
import {loadSelenaArt} from './selenaArt';
import {loadTurnHeads} from './turnHead';
import {rigAppearance} from './rigAppearance';
import {createCombatEffects} from './combatEffects';
import type {CombatAudio} from '../services/combatAudio';
import {stageCamera} from '../model/stageCamera';

export function createAuthoredReview(Phaser:typeof PhaserType,control:{current:AuthoredReviewControl},audio:CombatAudio,onTime:(time:number)=>void){
 const originals=simulate(starter,starter,42).frames[0].units;
 return class AuthoredReview extends Phaser.Scene{
  actors:CombatActor[]=[];bases:Unit[]=[];eventsForMode:ReturnType<typeof authoredReviewEvents>=[];effects!:ReturnType<typeof createCombatEffects>;floor!:PhaserType.GameObjects.Graphics;hud!:PhaserType.GameObjects.Graphics;elapsed=0;revision=-1;lastReport=0;turnStarted=false;
  preload(){loadBastionArt(this);loadIskraArt(this);loadRutaArt(this);loadOrionArt(this);loadSelenaArt(this);loadTurnHeads(this);for(const [id,atlas] of Object.entries(combatAtlases))this.load.atlas(`${id}-cutout`,`/autobattler/${id}-cutout.webp`,atlas);}
  create(){this.floor=this.add.graphics();this.hud=this.add.graphics().setDepth(2000);this.reset();this.scale.on(Phaser.Scale.Events.RESIZE,this.resizeReview,this);this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>this.scale.off(Phaser.Scale.Events.RESIZE,this.resizeReview,this));}
  resizeReview(){const time=this.elapsed;this.reset();for(let t=0;t<time;t+=20)this.drawAt(t);this.elapsed=time;this.drawAt(time);}
  reset(){
   this.actors.forEach(actor=>{actor.root.destroy();actor.shadow.destroy();actor.label.destroy();actor.icons.forEach(icon=>icon.destroy());});this.effects?.dispose();
   const c=control.current,size=c.native?stageCamera(this.scale.width,this.scale.height,1,16).figureSize:225;
   this.bases=[originals.find(unit=>unit.side===0&&unit.hero===c.hero)!,originals.find(unit=>unit.side===1&&unit.hero==='bastion')!].map(unit=>({...unit,hp:10000,maxHp:10000}));
   this.actors=this.bases.map(unit=>createCombatActor(Phaser,this,unit,this.scale.width,16,this.scale.height,size));
   this.actors.forEach((actor,index)=>{const facing=index===0?c.facing:-c.facing;Object.assign(actor,{facing,actionFacing:facing,displayScale:facing,turnTarget:facing,turnFrom:facing});});
   this.eventsForMode=authoredReviewEvents(c.hero,c.mode,this.bases[0].id,this.bases[1].id,c.deathFrom,c.turnStop);this.effects=createCombatEffects(this,this.scale.width,this.scale.height,audio,16);this.turnStarted=false;this.elapsed=0;
  }
  drawAt(time:number,canPlay=false){
   const c=control.current,w=this.scale.width,h=this.scale.height,size=this.actors[0].size,floor=h*.83,deathWalk=c.mode==='Смерть'&&c.deathFrom==='Ходьба',walking=c.mode==='Ходьба'||deathWalk&&time<1200||c.mode==='Переходы'&&(time<1100||time>4700),travel=(c.mode==='Ходьба'?time:deathWalk?Math.min(time,1200):c.mode==='Переходы'?Math.min(1100,time)+Math.max(0,time-4700):0)*.055;
   const renderTime=authoredReviewTime(c.hero,c.mode,this.bases[0].id,time),baseX=c.facing>0?w*.32:w*.68,x=baseX+(travel-((c.mode==='Ходьба'||c.mode==='Переходы'||deathWalk)?80:0))*c.facing,y=floor-Math.max(0,c.diagonal)*size*.2,locations=[{x,y},{x:baseX+c.distance*size*c.facing,y:y+c.diagonal*size*.2}],units=this.bases.map((base,index):Unit=>({...base,x:locations[index].x,y:locations[index].y}));
   for(const unit of units){const damage=this.eventsForMode.filter(event=>event.target===unit.id&&event.kind==='damage'&&event.time>=0&&event.time<=renderTime).reduce((sum,event)=>sum+event.amount,0);unit.hp=Math.max(0,unit.hp-damage);}
   if(c.mode==='Оглушение'&&time>=500&&time<1400)units[0].stunnedUntil=1400;
   if(c.mode==='Разворот'&&c.turnStop==='stun'&&time>=450&&time<1050)units[0].stunnedUntil=1050;
   this.floor.clear();if(c.appearance==='silhouette')this.floor.fillStyle(0xd9dfe6).fillRect(0,0,w,h);this.floor.lineStyle(1,0x86acbd,.4);this.floor.lineBetween(0,y,w,y);this.hud.clear();
   for(const [index,unit] of units.entries()){
    const actor=this.actors[index],visible=index===0||!['Ожидание','Жест','Ходьба','Разворот','Смерть'].includes(c.mode);actor.root.setVisible(visible);actor.label.setVisible(visible);if(!visible)continue;
    if(index===0&&c.mode==='Разворот'&&time>=300&&!this.turnStarted){this.turnStarted=true;Object.assign(actor,{facing:-c.facing,turnTarget:-c.facing,turnFrom:c.facing,turnStarted:300});}
    drawCombatActor(actor,unit,{...unit,x:unit.x+(index===0&&walking?c.facing:0)},this,this.hud,this.eventsForMode,renderTime,{width:w,height:h,isMarching:false,marchProgress:0,isBoss:false,entry:1,poseTime:renderTime,version:16,units,project:point=>point,isReducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});
   }
   const contacts=resolveCombatContacts(this.actors,units);this.actors.forEach((actor,index)=>{rigAppearance(actor.root,c.appearance);actor.label.setVisible(c.showLabels&&actor.root.visible&&units[index].hp>0);actor.shadow.setVisible(c.showEffects&&actor.root.visible);});if(!c.showLabels)this.hud.clear();
   this.effects.setVisible(c.showEffects);const anchors=Object.fromEntries(units.map((unit,index)=>[unit.id,{size:this.actors[index].size,x:this.actors[index].root.x,y:this.actors[index].root.y,tip:this.actors[index].tip?.(),shield:this.actors[index].shieldTip?.(),blades:this.actors[index].bladeSources?.(),impact:this.actors[index].impactPoint,contact:this.actors[index].contactShape?.(),action:this.actors[index].lastPose?.authoredMotion}]));this.effects.draw(this.eventsForMode,units,renderTime,canPlay&&!c.isMuted,[],anchors);
   const actor=this.actors[0];this.game.canvas.dataset.authored=JSON.stringify({hero:c.hero,time,size,floor:y,root:{x:actor.root.x,y:actor.root.y},motion:actor.lastPose?.authoredMotion,sources:this.effects.sources(),contactShape:actor.contactShape?.(),...actor.authoredDiagnostics?.(),contactChecks:contacts.checks,pixelMiss:contacts.pixelMiss,groundOverlap:Math.max(0,(actor.fallSupport?.()??actor.body.getBounds().bottom)-y)});this.game.canvas.dataset.reviewTime=String(Math.round(time));this.game.canvas.dataset.reviewMode=c.mode;
  }
  update(_time:number,delta:number){
   const c=control.current;if(c.revision!==this.revision){this.revision=c.revision;this.reset();for(let t=0;t<c.position;t+=20)this.drawAt(t);this.elapsed=c.position;this.drawAt(this.elapsed);}
   else if(c.isPlaying){this.elapsed+=Math.min(80,delta)*c.speed;if(this.elapsed>authoredReviewDuration(c.mode))this.reset();this.drawAt(this.elapsed,true);}
   if(performance.now()-this.lastReport>100){this.lastReport=performance.now();onTime(this.elapsed);}
  }
 };
}
