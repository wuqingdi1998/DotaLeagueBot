import type Phaser from 'phaser';
import type {RigPose} from './humanoidRig';

import {paintedImageBottom} from './bodyContact';
import {paintedBackDeath,type BackDeathArt} from './paintedBackDeath';
interface TurnState{alphas:number[];active:boolean;interruptedAt?:number}

/** The whole costume changes view together; no front head or horizontal squash. */
export function paintedBodyTurn(scene:Phaser.Scene,parent:Phaser.GameObjects.Container,pelvis:Phaser.GameObjects.Container,tone:number,key:string,frames:{x:number;y:number;w:number;h:number;footX:number;footY:number;bodyHeight?:number;contactRects?:{x:number;y:number;width:number;height:number}[]}[],height=151,nativeEnds=false,deathArt?:BackDeathArt){
 let state:TurnState={alphas:Array(frames.length).fill(0),active:false};
 if(!scene.textures.exists(key))return {supportBottom:():number|undefined=>undefined,frame:()=>-1,deathFrame:()=>-1,deathBounds:()=>undefined,fallRotation:():number|undefined=>undefined,apply:()=>{pelvis.setAlpha(1);},saveState:()=>structuredClone(state),restoreState:(saved:TurnState)=>{state=structuredClone(saved);}};
 const backDeath=deathArt&&deathArt.keys.every(key=>scene.textures.exists(key))?paintedBackDeath(scene,parent,tone,height,deathArt):undefined;
 const views=frames.map((frame,i)=>{
  const scale=height/(frame.bodyHeight??frame.h),view=scene.add.image(0,0,key,`view${i}`).setDisplaySize(frame.w*scale,frame.h*scale).setOrigin((frame.footX-frame.x)/frame.w,(frame.footY-frame.y)/frame.h).setTint(tone).setVisible(false),bounds=view.getBounds.bind(view);
  // Invisible views must not become physical bounds when the body falls.
  view.getBounds=output=>{const rect=bounds(output);if(!view.visible){const point=pelvis.getWorldTransformMatrix().transformPoint(0,-20);rect.setTo(point.x,point.y,0,0);}return rect;};
  if(frame.contactRects)view.setData('contactSourceRects',frame.contactRects);
  return view;
 });
 parent.add(views);
 function apply(pose:RigPose){
  const phase=pose.turnProgress??1,active=!!pose.isTurning&&!pose.isDead&&!pose.isReducedMotion;
  views.forEach(view=>view.setVisible(false));pelvis.setAlpha(1);backDeath?.hide();
  const interrupted=pose.isDead||pose.bastion?.isStunned||pose.authoredMotion?.isStunned;
  if(interrupted&&state.active&&state.interruptedAt===undefined)state.interruptedAt=pose.time;
  if(state.interruptedAt!==undefined&&backDeath?.apply(pose,state.alphas.findIndex(alpha=>alpha>0),frames.length)){
   const remaining=1-backDeath.blend(),facing=pose.ground?.facing??1;
   if(remaining>0)state.alphas.forEach((alpha,i)=>{views[i].setVisible(alpha>0).setAlpha(alpha*remaining);views[i].scaleX=Math.abs(views[i].scaleX)*facing;});
   pelvis.setAlpha(0);return;
  }
  if(interrupted&&state.interruptedAt!==undefined){
   // The actor owns the fall and final fade. Keep the interrupted body view
   // throughout it instead of dissolving a back view into a different costume side.
   const facing=pose.ground?.facing??1;
   state.alphas.forEach((alpha,i)=>{views[i].setVisible(alpha>0).setAlpha(alpha);views[i].scaleX=Math.abs(views[i].scaleX)*facing;});
   pelvis.setAlpha(1-state.alphas.reduce((sum,alpha)=>sum+alpha,0));return;
  }
  state.interruptedAt=undefined;state.active=active;
  if(!active){state.alphas.fill(0);return;}
  const facing=pose.ground?.facing??1,from=phase<.5?facing:-facing,index=Math.round((from>0?phase:1-phase)*(views.length-1));
  state.alphas.fill(0);
  // The actual assembled ready pose is the first/last whole-body key. A separately
  // painted duplicate can change head placement or equipment size at the handoff.
  if(nativeEnds&&(index===0||index===views.length-1))return;
  pelvis.setAlpha(0);
  const view=views[index];view.setVisible(true).setAlpha(1);view.scaleX=Math.abs(view.scaleX)*facing;state.alphas[index]=1;
 }
 return {apply,supportBottom:()=>{const bottom=backDeath?.supportBottom();if(bottom!==undefined)return bottom;const view=views.find(view=>view.visible&&view.alpha>0);return view?paintedImageBottom(view):undefined;},frame:()=>state.alphas.findIndex(alpha=>alpha>0),deathFrame:()=>backDeath?.frame()??-1,deathBounds:()=>backDeath?.bounds(),fallRotation:()=>backDeath&&backDeath.frame()>=0?parent.rotation:undefined,saveState:()=>structuredClone(state),restoreState:(saved:TurnState)=>{state=structuredClone(saved);}};
}
