import type Phaser from 'phaser';
import {loadSelenaBackDeathArt} from './selenaBackDeathArt';
import frames from '@/public/autobattler/selena-anatomy-v1.json';
import equipment from '@/public/autobattler/selena-equipment-v1.json';
import turns from '@/public/autobattler/selena-turn-back-v2.json';
export const selenaTurnFrames=turns;

export const selenaArtMarks={
 upperNear:[{x:736,y:69},{x:669,y:260}],upperFar:[{x:933,y:102},{x:1042,y:245}],
 foreNear:[{x:65,y:397},{x:252,y:470}],foreFar:[{x:338,y:399},{x:519,y:478}],
 thighNear:[{x:125,y:585},{x:211,y:794}],thighFar:[{x:390,y:590},{x:493,y:797}],
 calfNear:[{x:715,y:589},{x:700,y:798}],calfFar:[{x:967,y:588},{x:1021,y:798}],
 mainWrist:{x:647,y:407},mainGrip:{x:742,y:433},offWrist:{x:918,y:439},offGrip:{x:1006,y:437},
 bootNear:{ankle:{x:103,y:892},heel:{x:64,y:1053},toe:{x:197,y:1055}},
 bootFar:{ankle:{x:398,y:918},heel:{x:368,y:1052},toe:{x:495,y:1053}},
 headBase:{x:155,y:260},scarfRoot:{x:1086,y:861},skirtNear:{x:186,y:1124},skirtFar:{x:444,y:1127},beltRoot:{x:687,y:1183},collarClasp:{x:1004,y:1248},
 mainHandle:{x:240,y:300},offHandle:{x:969,y:304},mainScale:32/621,offScale:32/623,weaponRotation:-.55,
 mainEdge:[{x:628,y:390},{x:662,y:450},{x:673,y:520},{x:666,y:590},{x:635,y:660},{x:583,y:720},{x:531,y:760},{x:469,y:790},{x:415,y:805},{x:350,y:812},{x:280,y:804},{x:220,y:782},{x:180,y:756}],
 offEdge:[{x:1351,y:390},{x:1391,y:450},{x:1406,y:520},{x:1401,y:590},{x:1374,y:660},{x:1327,y:720},{x:1277,y:760},{x:1220,y:790},{x:1176,y:805},{x:1100,y:817},{x:1030,y:813},{x:960,y:793},{x:920,y:767}],
} as const;

export function loadSelenaArt(scene:Phaser.Scene){
 loadSelenaBackDeathArt(scene);
 scene.load.atlas('selena-turn','/autobattler/selena-turn-back-v2.png',{frames:Object.fromEntries(turns.map(({x,y,w,h},index)=>[`view${index}`,{frame:{x,y,w,h}}]))});
 scene.load.atlas('selena-anatomy','/autobattler/selena-anatomy-v1.png',{frames:Object.fromEntries(Object.entries(frames).map(([name,frame])=>[name,{frame}]))});
 scene.load.atlas('selena-equipment','/autobattler/selena-equipment-v1.png',{frames:Object.fromEntries(Object.entries(equipment).map(([name,frame])=>[name,{frame}]))});
}
