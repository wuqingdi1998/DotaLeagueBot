import type Phaser from 'phaser';
export type RigTextureAppearance='color'|'gray'|'silhouette'|'flash';

/** Canvas ignores WebGL tint modes, so inspection uses cached texture variants. */
export function rigTextureAppearance(image:Phaser.GameObjects.Image,mode:RigTextureAppearance){
 const textures=image.scene.textures,base=(image.getData('rigBaseTexture') as string|undefined)??image.texture.key,frame=image.frame.name;
 image.setData('rigBaseTexture',base);
 if(mode==='color'){
  if(image.texture.key!==base)image.setTexture(base,frame);
  image.setData('rigAppearance','color');return;
 }
 const key=`_rig-${mode}:${base}`;
 if(!textures.exists(key)){
  const original=textures.get(base),source=original.getSourceImage() as CanvasImageSource&{width:number;height:number},canvas=document.createElement('canvas');
  canvas.width=source.width;canvas.height=source.height;const context=canvas.getContext('2d')!;
  if(mode==='gray')context.filter='grayscale(1)';
  context.drawImage(source,0,0);
  if(mode!=='gray'){context.globalCompositeOperation='source-in';context.fillStyle=mode==='silhouette'?'#080b10':'#fff0d0';context.fillRect(0,0,canvas.width,canvas.height);}
  const variant=textures.addCanvas(key,canvas)!;
  for(const name of original.getFrameNames()){const f=original.get(name);variant.add(name,0,f.cutX,f.cutY,f.cutWidth,f.cutHeight);}
 }
 const variant=textures.get(key);
 if(!variant.has(frame)){const f=textures.get(base).get(frame);variant.add(frame,0,f.cutX,f.cutY,f.cutWidth,f.cutHeight);}
 if(image.texture.key!==key)image.setTexture(key,frame);
 image.setData('rigAppearance',mode);
}
