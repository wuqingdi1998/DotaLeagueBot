import type Phaser from 'phaser';
import right from '@/public/autobattler/bastion-back-death-right-v1.json';
import rear from '@/public/autobattler/bastion-back-death-rear-v1.json';
import left from '@/public/autobattler/bastion-back-death-left-v1.json';
import {loadBackDeathArt} from './backDeathArtLoader';

export const bastionBackDeathArt={keys:['bastion-back-death-right','bastion-back-death-rear','bastion-back-death-left'],frames:[right,rear,left]};
export const loadBastionBackDeathArt=(scene:Phaser.Scene)=>loadBackDeathArt(scene,'bastion',1,bastionBackDeathArt);
