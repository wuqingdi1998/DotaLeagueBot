import type Phaser from 'phaser';
import {loadOrionBackDeathArt} from './orionBackDeathArt';
import frames from '@/public/autobattler/orion-anatomy-v1.json';
import turns from '@/public/autobattler/orion-turn-back-v4.json';
export const orionTurnFrames=turns;

export const orionEquipmentFrames={spear:{x:48,y:81,w:1441,h:170},shield:{x:113,y:318,w:608,h:615},shieldBack:{x:805,y:321,w:601,h:612}};
/** Source landmarks retain the original rigid shaft, round shield and closed gauntlets. */
export const orionArtMarks={
 upperNear:[{x:710,y:85},{x:655,y:239}],upperFar:[{x:981,y:95},{x:955,y:230}],
 foreNear:[{x:65,y:400},{x:240,y:434}],foreFar:[{x:341,y:408},{x:505,y:440}],
 thighNear:[{x:133,y:572},{x:175,y:774}],thighFar:[{x:428,y:580},{x:433,y:770}],
 calfNear:[{x:708,y:576},{x:695,y:786}],calfFar:[{x:974,y:589},{x:969,y:771}],
 mainWrist:{x:625,y:421},mainGrip:{x:730,y:421},offWrist:{x:914,y:420},offPalm:{x:1013,y:420},
 bootNear:{ankle:{x:105,y:903},heel:{x:84,y:1022},toe:{x:154,y:1029}},
 bootFar:{ankle:{x:388,y:914},heel:{x:373,y:1005},toe:{x:435,y:1012}},
 plumeRoot:{x:776,y:875},capeClasp:{x:1062,y:835},tabardRoot:{x:167,y:1121},collarClasp:{x:976,y:1171},
 spearGrip:{x:800,y:169},spearTip:{x:1480,y:165},spearButt:{x:54,y:169},spearScale:167/1436,
 shieldGrip:{x:356,y:628},shieldBackGrip:{x:1038,y:629},shieldScale:50/604,
} as const;

export function loadOrionArt(scene:Phaser.Scene){
 loadOrionBackDeathArt(scene);
 scene.load.atlas('orion-turn','/autobattler/orion-turn-back-v4.png',{frames:Object.fromEntries(turns.map(({x,y,w,h},index)=>[`view${index}`,{frame:{x,y,w,h}}]))});
 scene.load.atlas('orion-anatomy','/autobattler/orion-anatomy-v1.png',{frames:Object.fromEntries(Object.entries(frames).map(([name,frame])=>[name,{frame}]))});
 scene.load.atlas('orion-equipment','/autobattler/orion-equipment-v1.png',{frames:Object.fromEntries(Object.entries(orionEquipmentFrames).map(([name,frame])=>[name,{frame}]))});
}
