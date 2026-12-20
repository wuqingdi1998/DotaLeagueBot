import type Phaser from 'phaser';
import type {RigPose} from './humanoidRig';
import {paintedImageBottom} from './bodyContact';

export interface BackDeathFrame{x:number;y:number;w:number;h:number;footX:number;footY:number;bodyHeight:number}
export interface BackDeathArt{keys:string[];frames:BackDeathFrame[][]}

/** Authored joint poses replace the rigid standing back view during a fall.
 * The source already contains the collapse, so the actor's front-rig fall
 * rotation must not rotate this full sequence a second time. */
export function paintedBackDeath(scene:Phaser.Scene,parent:Phaser.GameObjects.Container,tone:number,height:number,art:BackDeathArt){
 let active:Phaser.GameObjects.Image|undefined,frameIndex=-1,blend=0;
 const groups:Phaser.GameObjects.Image[][]=[],allViews:Phaser.GameObjects.Image[]=[];
 function groupViews(group:number){
  if(groups[group])return groups[group];
  groups[group]=art.frames[group].map((frame,i)=>{
  const scale=height/frame.bodyHeight,view=scene.add.image(0,0,art.keys[group],`pose${i}`).setScale(scale).setOrigin((frame.footX-frame.x)/frame.w,(frame.footY-frame.y)/frame.h).setTint(tone).setVisible(false),bounds=view.getBounds.bind(view);
  view.getBounds=output=>{const rect=bounds(output);if(!view.visible){const point=parent.getWorldTransformMatrix().transformPoint(0,-20);rect.setTo(point.x,point.y,0,0);}return rect;};
   parent.add(view);allViews.push(view);return view;
  });return groups[group];
 }
 function hide(){allViews.forEach(view=>view.setVisible(false));active=undefined;frameIndex=-1;blend=0;parent.rotation=0;}
 function apply(pose:RigPose,turnFrame:number,turnCount:number){
  if(!pose.isDead||turnFrame<0)return false;
  const angle=turnFrame/Math.max(1,turnCount-1),group=angle<.4?0:angle>.6?2:1;if(!art.frames[group]?.length)return false;const views=groupViews(group);
  frameIndex=Math.round(Math.max(0,Math.min(1,pose.death))*(views.length-1));active=views[frameIndex];blend=Math.min(1,pose.death/.06);active.setVisible(true).setAlpha(blend);active.scaleX=Math.abs(active.scaleX)*(pose.ground?.facing??1);
  const root=parent.parentContainer;if(root)parent.rotation=-root.rotation*Math.sign(root.scaleX||1);
  return true;
 }
 return {hide,apply,frame:()=>frameIndex,blend:()=>blend,bounds:()=>active&&active.alpha>0?active.getBounds():undefined,supportBottom:()=>active&&active.alpha>0?paintedImageBottom(active):undefined};
}
