import type Phaser from 'phaser';
import {bastionTurnFrames} from './bastionArt';
import {paintedBodyTurn} from './paintedBodyTurn';
import {bastionBackDeathArt} from './bastionBackDeathArt';

export function bastionTurn(scene:Phaser.Scene,parent:Phaser.GameObjects.Container,pelvis:Phaser.GameObjects.Container,tone:number){
 return paintedBodyTurn(scene,parent,pelvis,tone,'bastion-turn-forward',bastionTurnFrames,151,false,bastionBackDeathArt);
}
