import type Phaser from 'phaser';
interface GroundRig{root:Phaser.GameObjects.Container;body:Phaser.GameObjects.Container|Phaser.GameObjects.Mesh2D;shadow:Phaser.GameObjects.Ellipse;size:number;fallSupport?:()=>number|undefined}
/** Keep the whole articulated silhouette above the support plane while its joints settle. */
export function groundRig(actor:GroundRig,x:number,y:number,direction:number,fall:number){
 const paintedBottom=actor.fallSupport?.(),penetration=paintedBottom===undefined?Math.max(0,actor.body.getBounds().bottom-y):paintedBottom-y;
 actor.root.y-=penetration;
 const point=actor.root.getWorldTransformMatrix().applyInverse(x+direction*actor.size*.3*fall,y);
 actor.shadow.setPosition(actor.shadow.parentContainer?point.x:x+direction*actor.size*.3*fall,actor.shadow.parentContainer?point.y:y);
 return penetration;
}
