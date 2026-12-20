import type Phaser from 'phaser';
import type {RigPose} from './humanoidRig';
import atlas from '@/public/autobattler/turn-heads-v1.json';
export function loadTurnHeads(scene:Phaser.Scene){scene.load.atlas('turn-heads','/autobattler/turn-heads-v1.png',atlas);}
/** A real front drawing bridges the two side poses; the head never collapses into a thin strip. */
export function turnHead(scene:Phaser.Scene,hero:string,parent:Phaser.GameObjects.Container,side:Phaser.GameObjects.Components.Alpha[],x:number,y:number,width:number,height:number,origin=.57){
 const image=scene.add.image(x,y,'turn-heads',hero).setDisplaySize(width,height).setOrigin(.5,origin).setVisible(false),scale=image.scaleX;parent.add(image);
 return {image,apply:(pose:RigPose)=>{const phase=pose.turnProgress??1,isFront=!!pose.isTurning&&!pose.isDead&&phase>=.16&&phase<=.84;image.setVisible(isFront).setAlpha(1).setScale(scale*(pose.ground?.facing??1),height/image.frame.height).setRotation(isFront?(.5-phase)*.08:0);for(const node of side)node.setAlpha(isFront?0:1);}};
}
