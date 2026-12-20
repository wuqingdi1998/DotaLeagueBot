import type Phaser from 'phaser';
import type {BackDeathArt} from './paintedBackDeath';

/** Shared schema, while every hero owns its actual rear-view artwork and gear. */
export function loadBackDeathArt(scene:Phaser.Scene,hero:string,version:number,art:BackDeathArt){
 for(const [group,angle] of ['right','rear','left'].entries())scene.load.atlas(art.keys[group],`/autobattler/${hero}-back-death-${angle}-v${version}.png`,{frames:Object.fromEntries(art.frames[group].map(({x,y,w,h},index)=>[`pose${index}`,{frame:{x,y,w,h}}]))});
}
