import type Phaser from 'phaser';
import type {ContactPoint} from '../model/weaponContact';

/** Orient the drawing by independently marked joints, rather than by its rectangular crop. */
export function paintedLimb(image:Phaser.GameObjects.Image,from:ContactPoint,to:ContactPoint,length:number,axis:'down'|'right'){
 const frame=image.frame,dx=to.x-from.x,dy=to.y-from.y;
 image.setOrigin((from.x-frame.cutX)/frame.width,(from.y-frame.cutY)/frame.height).setScale(length/Math.hypot(dx,dy)).setRotation((axis==='down'?Math.PI/2:0)-Math.atan2(dy,dx));
 return image;
}
export function sourcePoint(image:Phaser.GameObjects.Image,point:ContactPoint){
 const frame=image.frame,x=point.x-frame.cutX,y=point.y-frame.cutY;
 return image.getWorldTransformMatrix().transformPoint((image.flipX?frame.width-x:x)-image.originX*frame.width,(image.flipY?frame.height-y:y)-image.originY*frame.height);
}
export function sourceLocalPoint(image:Phaser.GameObjects.Image,point:ContactPoint){
 const frame=image.frame,x=point.x-frame.cutX,y=point.y-frame.cutY,vx=((image.flipX?frame.width-x:x)-image.originX*frame.width)*image.scaleX,vy=((image.flipY?frame.height-y:y)-image.originY*frame.height)*image.scaleY,c=Math.cos(image.rotation),s=Math.sin(image.rotation);
 return {x:image.x+vx*c-vy*s,y:image.y+vx*s+vy*c};
}
