import type Phaser from 'phaser';
import right from '@/public/autobattler/orion-back-death-right-v2.json';
import rear from '@/public/autobattler/orion-back-death-rear-v2.json';
import left from '@/public/autobattler/orion-back-death-left-v2.json';
import {loadBackDeathArt} from './backDeathArtLoader';

export const orionBackDeathArt={keys:['orion-back-death-right','orion-back-death-rear','orion-back-death-left'],frames:[right,rear,left]};
export const loadOrionBackDeathArt=(scene:Phaser.Scene)=>loadBackDeathArt(scene,'orion',2,orionBackDeathArt);
