import type Phaser from 'phaser';
import type {stageCamera} from '../model/stageCamera';
import {stageProfile} from '@/lib/autobattler/stageGeometry';

/** One cached local treatment keeps the painted edges crisp and quiets the fighting ground. */
export function quietArena(scene:Phaser.Scene,chapter:number){
 const key='arena-quiet',profile=stageProfile(chapter),source=scene.textures.get('arena').getSourceImage() as HTMLImageElement;
 if(scene.textures.exists(key))scene.textures.remove(key);
 const texture=scene.textures.createCanvas(key,profile.width,profile.height);
 if(!texture)return 'arena';
 const context=texture.getContext(),patch=document.createElement('canvas');patch.width=profile.width;patch.height=profile.height;
 const brush=patch.getContext('2d')!;
 brush.filter='blur(3px) saturate(.70) contrast(.80)';brush.drawImage(source,0,0);brush.filter='none';
 brush.globalCompositeOperation='destination-in';
 brush.save();brush.translate(profile.width*.5,profile.height*(profile.groundMid-.045));brush.scale(1,.28);
 const mask=brush.createRadialGradient(0,0,30,0,0,profile.width*.48);
 mask.addColorStop(0,'#000c');mask.addColorStop(.6,'#0009');mask.addColorStop(1,'#0000');brush.fillStyle=mask;brush.fillRect(-profile.width*2,-profile.height*4,profile.width*4,profile.height*8);brush.restore();
 context.drawImage(source,0,0);context.drawImage(patch,0,0);texture.refresh();return key;
}

/** Canvas can copy the stationary, shaded scenery at 1:1 until the viewport changes. */
export function cacheArenaBackdrop(scene:Phaser.Scene,image:Phaser.GameObjects.Image,camera:ReturnType<typeof stageCamera>,sourceKey:string){
 const key='arena-viewport';
 const source=scene.textures.get(sourceKey).getSourceImage() as HTMLImageElement|HTMLCanvasElement;
 const canvas=document.createElement('canvas');
 canvas.width=scene.scale.width;
 canvas.height=scene.scale.height;
 const context=canvas.getContext('2d',{alpha:false});
 if(!context)return false;
 context.fillStyle='#101e34';
 context.fillRect(0,0,canvas.width,canvas.height);
 context.drawImage(source,camera.x,camera.y,source.width*camera.scale,source.height*camera.scale);
 context.fillStyle='rgba(5,18,31,0.1)';
 context.fillRect(0,0,canvas.width,canvas.height);
 image.setTexture(sourceKey);
 if(scene.textures.exists(key))scene.textures.remove(key);
 if(!scene.textures.addCanvas(key,canvas))return false;
 image.setTexture(key).setPosition(canvas.width/2,canvas.height/2).setScale(1);
 return true;
}
