import {expect,it} from 'vitest';
import {stageCamera} from './stageCamera';
import {stageGroundPoint} from '@/lib/autobattler/stageGeometry';

it('keeps the physical board on each painted ground and uses the same transform for image and feet',()=>{
 for(const chapter of [1,2,3])for(const [width,height]of [[1366,524],[1920,832],[2560,1120],[1366,592],[1920,904],[2560,1264]]){
  const camera=stageCamera(width,height,chapter);
  for(const x of [410,440,500,560,590])for(const y of [60,70,250,430,450]){
   const world={x,y},foot=camera.worldPoint(world),art=stageGroundPoint(world,chapter);
   expect(foot).toEqual(camera.artPoint(art));expect(foot.y).toBeGreaterThanOrEqual(camera.ground.far);expect(foot.y).toBeLessThanOrEqual(camera.ground.near);expect(foot.x).toBeGreaterThan(0);expect(foot.x).toBeLessThan(width);
  }
  expect(camera.ground.near).toBeLessThanOrEqual(height-32);
  expect(stageCamera(width,height,chapter)).toMatchObject({scale:camera.scale,image:camera.image,ground:camera.ground});
 }
});

it('keeps both transverse triples ascending left-to-right with a deeper playable tabletop',()=>{
 const camera=stageCamera(1366,592);
 for(const y of [70,430]){const a=camera.worldPoint({x:440,y}),b=camera.worldPoint({x:560,y});expect(a.x).toBeLessThan(b.x);expect(a.y).toBeGreaterThan(b.y);expect(a.y-b.y).toBeGreaterThan(95);expect(a.y-b.y).toBeLessThan(145);}
});

it('retains the old projection for saved version 12 and 13 replays',()=>{
 const point={x:560,y:250},old=stageCamera(1366,626,1,13),current=stageCamera(1366,626,1,14);
 expect(old.worldPoint(point)).toEqual(stageCamera(1366,626,1,12).worldPoint(point));
 expect(current.profile.depth).toBeGreaterThan(old.profile.depth*1.5);
 expect(current.worldPoint(point)).not.toEqual(old.worldPoint(point));
});
