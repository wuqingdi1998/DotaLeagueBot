import {loadIskraArt} from './iskraArt';
import {loadRutaArt} from './rutaArt';
import {loadOrionArt} from './orionArt';
import {loadSelenaArt} from './selenaArt';
import {loadBastionArt} from './bastionArt';
import {loadTurnHeads} from './turnHead';
import {bastionMotion} from '../model/bastionMotion';
import type {AuthoredMotion} from '../model/authoredMotion';
import {groundRig} from './groundRig';
import type PhaserType from 'phaser';
import {starter} from '@/lib/autobattler/catalog';
import {simulate} from '@/lib/autobattler/simulation';
import {combatAtlases} from '../model/combatAtlases';
import {attackPose,clamp} from '../model/combatPresentation';
import {deathMotion} from '../model/deathMotion';
import {createCombatActor,type CombatActor} from './combatActors';
import {stageCamera} from '../model/stageCamera';
import {rigAppearance} from './rigAppearance';
export interface MotionReviewControl{phase:string;time:number;epoch:number;isPlaying:boolean;facing:number;appearance?:'color'|'gray'|'silhouette';showLabels?:boolean}
export function createMotionReview(Phaser:typeof PhaserType,control:{current:MotionReviewControl},setElapsed:(time:number)=>void){
 const units=simulate(starter,starter,42).frames[0].units.filter(unit=>unit.side===0);
 return class Review extends Phaser.Scene{
    actors:CombatActor[]=[];floor!:Phaser.GameObjects.Graphics;lastReport=0;previousWidth=0;previousHeight=0;
    preload(){loadBastionArt(this);loadIskraArt(this);loadRutaArt(this);loadOrionArt(this);loadSelenaArt(this);loadTurnHeads(this);for(const [id,atlas] of Object.entries(combatAtlases))this.load.atlas(`${id}-cutout`,`/autobattler/${id}-cutout.webp`,atlas);}
    create(){this.floor=this.add.graphics();this.actors=units.map(unit=>createCombatActor(Phaser,this,unit,this.scale.width,17,this.scale.height,stageCamera(this.scale.width,this.scale.height,1,17).figureSize));control.current.epoch=performance.now();}
    update(){
     const current=control.current,raw=current.time+(current.isPlaying?performance.now()-current.epoch:0),time=['Ожидание','Ходьба'].includes(current.phase)?raw%3000:Math.min(3000,raw);
     const width=this.scale.width,height=this.scale.height,ground=height*.78,nativeSize=stageCamera(width,height,1,17).figureSize;
     if(width!==this.previousWidth||height!==this.previousHeight){this.actors.forEach(actor=>actor.restoreRigState?.(actor.saveRigState?.()));this.previousWidth=width;this.previousHeight=height;}
     this.floor.clear();if(current.appearance==='silhouette')this.floor.fillStyle(0xd9dfe6).fillRect(0,0,width,height);this.floor.lineStyle(1,0x91c5df,.4);this.floor.lineBetween(0,ground,width,ground);
     let below=0;
     this.actors.forEach((actor,index)=>{
      const hero=units[index].hero,dying=deathMotion(current.phase==='Смерть'?time:0,hero),death=current.phase==='Смерть'?dying.collapse:0;
      const attack=current.phase==='Базовая атака'?attackPose(time,600):0,cast=current.phase==='Ультимейт'?attackPose(time,800,true):0;
      const turning=current.phase==='Разворот',turnProgress=clamp((time-300)/300),facing=turning&&turnProgress>=.5?-current.facing:current.facing;
      const hit=current.phase==='Попадание'?Math.sin(clamp((time-300)/220)*Math.PI):0,stride=Math.sin(time/130+index*1.7);
      const scale=nativeSize/actor.size;actor.root.setPosition(width*(index+.5)/5+(current.phase==='Ходьба'?(time/3000*100-50)*current.facing:0),ground+(death?dying.vertical:0)).setScale(facing*scale,scale).setRotation(death?dying.fall*1.48*current.facing:0).setAlpha(current.phase==='Смерть'?dying.alpha:1);
      const bastion=hero==='bastion'?{...bastionMotion([],units[index].id,time),attackAge:current.phase==='Базовая атака'?time-600:undefined,ultimateAge:current.phase==='Ультимейт'?time-800:undefined}:undefined;
      const authored:AuthoredMotion={kind:current.phase==='Базовая атака'?'attack':current.phase==='Ультимейт'?'skill':undefined,age:current.phase==='Базовая атака'?time-600:current.phase==='Ультимейт'?time-800:undefined,windup:400,recovery:current.phase==='Ультимейт'?650:380,variant:0,key:current.phase,seed:17+index*143,isStunned:false};if(authored.age!==undefined&&(authored.age< -400||authored.age>authored.recovery)){authored.age=undefined;authored.kind=undefined;}
      actor.body.setRotation(0);actor.pose({isDead:current.phase==='Смерть',isTurning:turning&&turnProgress<1,turnProgress,bastion,authoredMotion:hero!=='bastion'?authored:undefined,ground:{x:actor.root.x,y:actor.root.y,facing,scale:nativeSize/150},stride,isWalking:current.phase==='Ходьба',attack,cast,hit,death,fallAngle:Math.abs(actor.root.rotation),time:death?dying.poseAge:time});
      if(death>0)groundRig(actor,width*(index+.5)/5,ground,current.facing,dying.fall);else actor.shadow.setPosition(actor.root.x,ground);
      rigAppearance(actor.root,current.appearance??'color');actor.label.setPosition(width*(index+.5)/5,ground+27).setVisible(current.showLabels!==false);actor.shadow.setRotation(0).setAlpha(death?dying.alpha*.22:.28);
      below=Math.max(below,(actor.fallSupport?.()??actor.body.getBounds().bottom)-ground);
     });
     this.game.canvas.dataset.grips=JSON.stringify(this.actors.map((actor,index)=>({hero:units[index].hero,...actor.gripDiagnostics?.()})));
     this.game.canvas.dataset.walkers=JSON.stringify(this.actors.map((actor,index)=>({hero:units[index].hero,...actor.walkDiagnostics?.()})));
     this.game.canvas.dataset.figureBounds=JSON.stringify(this.actors.map(actor=>actor.root.getBounds()));this.game.canvas.dataset.figureSize=String(nativeSize);this.game.canvas.dataset.appearance=current.appearance??'color';
     this.game.canvas.dataset.reviewPhase=current.phase;this.game.canvas.dataset.reviewTime=String(Math.round(time));this.game.canvas.dataset.groundOverlap=String(Math.round(below));
     if(performance.now()-this.lastReport>100){this.lastReport=performance.now();setElapsed(time);}
    }
   }

}

