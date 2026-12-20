import type Phaser from 'phaser';
import type {AlphaRegion} from '../model/pixelContact';
const alphaCache=new WeakMap<Phaser.Textures.Texture,{width:number;pixels:Uint8Array}>();
const frameEdges=new WeakMap<Phaser.Textures.Frame,{x:number;y:number}[]>();
function textureAlpha(texture:Phaser.Textures.Texture){
 const cached=alphaCache.get(texture);if(cached)return cached;
 const source=texture.getSourceImage() as CanvasImageSource&{width:number;height:number},canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
 const context=canvas.getContext('2d',{willReadFrequently:true})!;context.drawImage(source,0,0);
 const rgba=context.getImageData(0,0,canvas.width,canvas.height).data,pixels=new Uint8Array(canvas.width*canvas.height);
 for(let i=0;i<pixels.length;i++)pixels[i]=rgba[i*4+3];
 const result={width:canvas.width,pixels};alphaCache.set(texture,result);return result;
}
export function warmBodyContact(root:Phaser.GameObjects.Container){
 for(const child of root.list){if('list' in child){warmBodyContact(child as Phaser.GameObjects.Container);continue;}if('texture' in child&&child.getData('contactBody')!==false){const image=child as Phaser.GameObjects.Image;textureAlpha(image.texture);}}
}
/** Extremal opaque pixels, so rotating a transparent frame does not lift a falling body. */
export function paintedImageBottom(image:Phaser.GameObjects.Image){
 const base=image.getData('rigBaseTexture') as string|undefined,texture=base?image.scene.textures.get(base):image.texture,frame=texture.get(image.frame.name);let edge=frameEdges.get(frame);
 if(!edge){
  const alpha=textureAlpha(texture);edge=[];
  for(let x=0;x<frame.width;x++){
   let first=-1,last=-1;
   for(let y=0;y<frame.height;y++)if(alpha.pixels[(frame.cutY+y)*alpha.width+frame.cutX+x]>180){if(first<0)first=y;last=y;}
   if(first>=0)edge.push({x,y:first},{x,y:last});
  }
  frameEdges.set(frame,edge);
 }
 const matrix=image.getWorldTransformMatrix();let bottom=-Infinity;
 for(const point of edge){const x=(image.flipX?frame.width-point.x:point.x)-image.originX*frame.width,y=(image.flipY?frame.height-point.y:point.y)-image.originY*frame.height;bottom=Math.max(bottom,matrix.b*x+matrix.d*y+matrix.ty);}
 return bottom;
}
export function warmPaintedBounds(root:Phaser.GameObjects.Container){
 for(const child of root.list){if('list' in child)warmPaintedBounds(child as Phaser.GameObjects.Container);else if('texture' in child)paintedImageBottom(child as Phaser.GameObjects.Image);}
}
export function paintedRigBottom(root:Phaser.GameObjects.Container):number|undefined{
 if(!root.visible||root.alpha===0)return undefined;let bottom=-Infinity;
 for(const child of root.list){
  if('visible' in child&&child.visible===false||'alpha' in child&&child.alpha===0)continue;
  const value='list' in child?paintedRigBottom(child as Phaser.GameObjects.Container):'texture' in child?paintedImageBottom(child as Phaser.GameObjects.Image):undefined;
  if(value!==undefined)bottom=Math.max(bottom,value);
 }
 return Number.isFinite(bottom)?bottom:undefined;
}
export function bodyContactRegions(root:Phaser.GameObjects.Container):AlphaRegion[]{
 const regions:AlphaRegion[]=[];
 for(const child of root.list){
  if('visible' in child&&child.visible===false||'alpha' in child&&child.alpha===0)continue;
  if('list' in child){regions.push(...bodyContactRegions(child as Phaser.GameObjects.Container));continue;}
  if(!('texture' in child)||child.getData('contactBody')===false)continue;
  const image=child as Phaser.GameObjects.Image,base=image.getData('rigBaseTexture') as string|undefined,texture=base?image.scene.textures.get(base):image.texture,alpha=textureAlpha(texture),matrix=image.getWorldTransformMatrix(),bounds=image.getBounds();
  regions.push({a:matrix.a,b:matrix.b,c:matrix.c,d:matrix.d,tx:matrix.tx,ty:matrix.ty,width:image.frame.width,height:image.frame.height,frameX:image.frame.cutX,frameY:image.frame.cutY,originX:image.originX,originY:image.originY,flipX:image.flipX,flipY:image.flipY,pixels:alpha.pixels,textureWidth:alpha.width,sourceRects:image.getData('contactSourceRects') as AlphaRegion['sourceRects'],bounds:{left:bounds.left,right:bounds.right,top:bounds.top,bottom:bounds.bottom}});
 }
 return regions;
}
