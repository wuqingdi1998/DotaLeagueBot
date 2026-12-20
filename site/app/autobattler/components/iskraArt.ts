import type Phaser from 'phaser';
import frames from '@/public/autobattler/iskra-anatomy-v1.json';
import turns from '@/public/autobattler/iskra-turn-back-v4.json';
export const iskraTurnFrames=turns;

export const iskraArtMarks={
 upperNear:[{x:803,y:94},{x:738,y:281}],upperFar:[{x:1115,y:102},{x:1058,y:270}],
 foreNear:[{x:75,y:462},{x:270,y:469}],foreFar:[{x:389,y:477},{x:567,y:486}],
 thighNear:[{x:128,y:681},{x:226,y:895}],thighFar:[{x:451,y:689},{x:532,y:894}],
 calfNear:[{x:788,y:675},{x:783,y:904}],calfFar:[{x:1111,y:679},{x:1094,y:906}],
 handWrist:{x:705,y:473},handGrip:{x:816,y:476},swordGrip:{x:448,y:1210},
 bootNear:{ankle:{x:118,y:1048},heel:{x:66,y:1184},toe:{x:248,y:1184}},
 bootFar:{ankle:{x:435,y:1060},heel:{x:400,y:1169},toe:{x:548,y:1169}},
 // Outer cutting edge; source pixels are checked independently in the review.
 bladeEdge:[{x:379,y:820},{x:378,y:700},{x:387,y:580},{x:417,y:460},{x:470,y:340},{x:534,y:244},{x:603,y:170},{x:675,y:118},{x:730,y:90},{x:774,y:75},{x:860,y:75}],
} as const;
export function loadIskraArt(scene:Phaser.Scene){
 scene.load.atlas('iskra-turn','/autobattler/iskra-turn-back-v4.png',{frames:Object.fromEntries(turns.map(({x,y,w,h},index)=>[`view${index}`,{frame:{x,y,w,h}}]))});
 scene.load.atlas('iskra-anatomy','/autobattler/iskra-anatomy-v1.png',{frames:Object.fromEntries(Object.entries(frames).map(([name,frame])=>[name,{frame}]))});
 scene.load.image('iskra-sword','/autobattler/iskra-sword-v1.png');
}
