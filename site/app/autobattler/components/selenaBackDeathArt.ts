import type Phaser from 'phaser';
import right from '@/public/autobattler/selena-back-death-right-v1.json';
import rear from '@/public/autobattler/selena-back-death-rear-v1.json';
import left from '@/public/autobattler/selena-back-death-left-v1.json';
import {loadBackDeathArt} from './backDeathArtLoader';

export const selenaBackDeathArt={keys:['selena-back-death-right','selena-back-death-rear','selena-back-death-left'],frames:[right,rear,left]};
export const loadSelenaBackDeathArt=(scene:Phaser.Scene)=>loadBackDeathArt(scene,'selena',1,selenaBackDeathArt);
