import type Phaser from 'phaser';
import turnFrames from '@/public/autobattler/bastion-turn-back-v7.json';
import {loadBastionBackDeathArt} from './bastionBackDeathArt';

// Bounds and joint landmarks were marked against the generated costume sheet.
export const bastionAnatomyFrames={
 head:{x:61,y:7,w:218,h:294},torso:{x:363,y:4,w:244,h:327},
 upperNear:{x:678,y:5,w:244,h:307},upperFar:{x:1015,y:29,w:170,h:259},
 foreNear:{x:8,y:366,w:286,h:211},foreFar:{x:338,y:387,w:265,h:192},
 handNear:{x:651,y:383,w:253,h:184},handFar:{x:982,y:403,w:235,h:160},
 thighNear:{x:45,y:628,w:209,h:311},thighFar:{x:359,y:644,w:201,h:290},
 calfNear:{x:710,y:627,w:154,h:310},calfFar:{x:1041,y:637,w:118,h:294},
 bootNear:{x:35,y:980,w:255,h:248},bootFar:{x:374,y:1004,w:186,h:195},
 cape:{x:620,y:942,w:303,h:306},gorget:{x:954,y:1003,w:280,h:199},
};
/** Independent marks in source artwork, not a shared wrist-derived point. */
export const bastionArtMarks={
 // Front rim measured on opaque shield artwork; the lower rim narrows inward.
 shieldEdge:[{x:.929,y:.16},{x:.965,y:.25},{x:.969,y:.40},{x:.936,y:.55},{x:.864,y:.70},{x:.784,y:.82}],
 swordGrip:{x:.495,y:.809},handGrip:{x:.76,y:.55},
 swordTip:{x:1148,y:27},swordAim:{x:1149,y:313},
 // Both sharpened edges of the straight blade, excluding its guard and hilt.
 swordEdge:[{x:1116,y:600},{x:1118,y:200},{x:1125,y:90},{x:1148,y:27},{x:1171,y:90},{x:1179,y:200},{x:1184,y:600}],
 nearSole:{heel:{x:.18,y:.974},toe:{x:.88,y:.974}},
 farSole:{heel:{x:.17,y:.965},toe:{x:.88,y:.965}},
};
export const bastionTurnFrames=turnFrames;
export function loadBastionArt(scene:Phaser.Scene){loadBastionBackDeathArt(scene);
 scene.load.atlas('bastion-turn-forward','/autobattler/bastion-turn-back-v7.png',{frames:Object.fromEntries(bastionTurnFrames.map(({x,y,w,h},i)=>[`view${i}`,{frame:{x,y,w,h}}]))});
 scene.load.atlas('bastion-anatomy','/autobattler/bastion-anatomy-v3.png',{
  frames:Object.fromEntries(Object.entries(bastionAnatomyFrames).map(([name,frame])=>[name,{frame}])),
 });
 scene.load.atlas('bastion-hands','/autobattler/bastion-hands-v2.png',{frames:{
  gripNear:{frame:{x:66,y:115,w:478,h:392}},
  gripFar:{frame:{x:680,y:119,w:480,h:381}},
  relaxed:{frame:{x:41,y:754,w:538,h:353}},
  open:{frame:{x:650,y:705,w:578,h:433}},
 }});
 scene.load.atlas('bastion-equipment','/autobattler/bastion-equipment-v2.png',{frames:{
  lionShield:{frame:{x:194,y:62,w:447,h:900}},
  steelSword:{frame:{x:1008,y:15,w:293,h:954}},
 }});
}
