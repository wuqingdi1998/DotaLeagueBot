export interface StagePoint{x:number;y:number}
/** Coordinates belong to the original 1672×941 illustrations, not browser pixels. */
const legacyProfiles={
 1:{name:'Солнечная поляна',width:1672,height:941,groundMid:.775,depth:.14,far:.68,near:.87},
 2:{name:'Лесные руины',width:1672,height:941,groundMid:.72,depth:.14,far:.62,near:.82},
 3:{name:'Площадь',width:1672,height:941,groundMid:.755,depth:.17,far:.64,near:.88},
} as const;
export const stageProfiles={
 1:{...legacyProfiles[1],depth:.22,far:.63,near:.91},
 2:{...legacyProfiles[2],depth:.21,far:.59,near:.85},
 3:{...legacyProfiles[3],depth:.23,far:.61,near:.90},
} as const;
export function stageProfile(chapter=1,version=14){const profiles=version>=14?stageProfiles:legacyProfiles;return profiles[chapter as keyof typeof profiles]??profiles[1];}
export function stageGroundPoint(unit:StagePoint,chapter=1,version=14):StagePoint{
 const profile=stageProfile(chapter,version),across=(450-unit.y)/390,depth=(unit.x-500)/180;
 return {x:.14+across*.72+depth*(version>=14?.11:.08),y:profile.groundMid-depth*profile.depth-across*.014};
}
interface SilhouetteRect{x:number;y:number;width:number;height:number}
const intersection=(a:SilhouetteRect,b:SilhouetteRect)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
function silhouette(point:StagePoint,hero:string){
 const isBastion=hero==='bastion',isOrion=hero==='orion',headRise=isBastion?120:isOrion?99:107,torsoRise=isBastion?78:isOrion?62:68;
 const rectangle=(width:number,height:number,rise:number):SilhouetteRect=>({x:point.x-width*.20*941/150/1672/2,y:point.y-(rise+height/2)*.20/150,width:width*.20*941/150/1672,height:height*.20/150});
 return {head:rectangle(isBastion?59:isOrion?66:53,isBastion?61:isOrion?64:56,headRise),torso:rectangle(isBastion?58:isOrion?54:47,isOrion?58:65,torsoRise)};
}
/** Heads carry the largest penalty. Evaluation chooses a free reservation, never a force. */
export function silhouettePenalty(point:StagePoint,other:StagePoint,chapter=1,hero='iskra',otherHero='iskra'){
 const a=silhouette(stageGroundPoint(point,chapter),hero),b=silhouette(stageGroundPoint(other,chapter),otherHero);
 return (intersection(a.head,b.head)*3+intersection(a.head,b.torso)*2+intersection(a.torso,b.head)*2+intersection(a.torso,b.torso))*12000;
}
