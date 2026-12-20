import {stageGroundPoint,stageProfile,type StagePoint} from '@/lib/autobattler/stageGeometry';

export function stageCamera(width:number,height:number,chapter=1,version=15){
 const profile=stageProfile(chapter,version),scale=Math.max(width/profile.width,height/profile.height),x=(width-profile.width*scale)/2,y=Math.min((height-profile.height*scale)/2,height-profile.near*profile.height*scale-32);
 const artPoint=(point:StagePoint)=>({x:x+point.x*profile.width*scale,y:y+point.y*profile.height*scale});
 return {profile,scale,x,y,figureSize:Math.min(profile.height*(version>=17?.19:version>=15?.20:version>=14?.17:.187)*scale,version>=15?Infinity:height*.30),artPoint,
  worldPoint:(point:StagePoint)=>artPoint(stageGroundPoint(point,chapter,version)),
  ground:{far:y+profile.far*profile.height*scale,near:y+profile.near*profile.height*scale},
  image:{x:width/2,y:y+profile.height*scale/2,scale},
 };
}
