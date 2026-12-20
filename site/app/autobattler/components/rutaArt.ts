import type Phaser from 'phaser';
import frames from '@/public/autobattler/ruta-anatomy-v1.json';
import turns from '@/public/autobattler/ruta-turn-back-v2.json';
export const rutaTurnFrames=turns;

/** Landmarks measured independently on the selected costume and staff artwork. */
export const rutaArtMarks={
 upperNear:[{x:713,y:65},{x:693,y:244}],upperFar:[{x:982,y:73},{x:1027,y:239}],
 foreNear:[{x:75,y:355},{x:209,y:416}],foreFar:[{x:359,y:371},{x:502,y:416}],
 thighNear:[{x:131,y:605},{x:193,y:806}],thighFar:[{x:417,y:600},{x:425,y:796}],
 calfNear:[{x:698,y:588},{x:694,y:794}],calfFar:[{x:982,y:594},{x:982,y:793}],
 mainWrist:{x:657,y:439},mainGrip:{x:751,y:411},offWrist:{x:933,y:446},offPalm:{x:987,y:408},
 bootNear:{ankle:{x:112,y:925},heel:{x:75,y:1049},toe:{x:235,y:1057}},
 bootFar:{ankle:{x:402,y:933},heel:{x:390,y:1044},toe:{x:510,y:1048}},
 hairRoot:{x:752,y:862},mantleClasp:{x:1034,y:1190},robeNear:{x:185,y:1135},robeFar:{x:440,y:1140},
 staffGrip:{x:496,y:650},staffEmission:{x:513,y:187},staffButt:{x:496,y:1514},staffScale:154/1501,
} as const;

export function loadRutaArt(scene:Phaser.Scene){
 scene.load.atlas('ruta-turn','/autobattler/ruta-turn-back-v2.png',{frames:Object.fromEntries(turns.map(({x,y,w,h},index)=>[`view${index}`,{frame:{x,y,w,h}}]))});
 scene.load.atlas('ruta-anatomy','/autobattler/ruta-anatomy-v1.png',{frames:Object.fromEntries(Object.entries(frames).map(([name,frame])=>[name,{frame}]))});
 scene.load.image('ruta-staff','/autobattler/ruta-staff-v1.png');
}
