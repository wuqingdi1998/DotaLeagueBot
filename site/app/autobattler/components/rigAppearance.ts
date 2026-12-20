import type Phaser from 'phaser';
import {rigTextureAppearance} from './rigTextureAppearance';

/** Inspection changes only draw style, never equipment geometry or animation. */
export function rigAppearance(root:Phaser.GameObjects.Container,appearance:'color'|'gray'|'silhouette'){
 for(const node of root.list){
  if('list' in node){rigAppearance(node as Phaser.GameObjects.Container,appearance);continue;}
  if('visible' in node&&node.visible===false||!('setTexture' in node))continue;
  const image=node as Phaser.GameObjects.Image;
  if(appearance!=='color'||['gray','silhouette'].includes(image.getData('rigAppearance') as string))rigTextureAppearance(image,appearance);
 }
}
