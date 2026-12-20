import {stageCamera} from './stageCamera';
import type {Unit} from '@/lib/autobattler/simulation';
import {projectFormation} from '@/lib/autobattler/formationGeometry';

/** Camera projection only: recorded coordinates and the 3×7 formation stay authoritative. */
export function combatScreenPoint(unit:Pick<Unit,'x'|'y'>,width:number,height:number,version:number,chapter=1){
 if(version>=12)return stageCamera(width,height,chapter,version).worldPoint(unit);
 const point=projectFormation(unit,version);
 return {x:point.x/100*width,y:(version>=8?48+(point.y-55)*.68:point.y)/100*height};
}

/** Bounded separation of living silhouettes. Stable ordering avoids frame-dependent randomness. */
export function combatLayout(units:Unit[],width:number,height:number,size:number,version:number,chapter=1){
 const bases=Object.fromEntries(units.map(unit=>[unit.id,combatScreenPoint(unit,width,height,version,chapter)]));
 const points=structuredClone(bases);
 if(version<8||version>=11)return points;
 for(let pass=0;pass<5;pass++)for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++){
  if(units[i].hp<=0||units[j].hp<=0)continue;
  const a=points[units[i].id],b=points[units[j].id],dx=(b.x-a.x)/(size*.8),dy=(b.y-a.y)/(size*.5),distance=Math.hypot(dx,dy);
  if(distance>=1)continue;
  const shift=(1-distance)*.27,sx=(distance>.01?dx/distance:units[i].side===units[j].side?0:1)*shift*size*.8,sy=(distance>.01?dy/distance:1)*shift*size*.5;
  a.x-=sx;a.y-=sy;b.x+=sx;b.y+=sy;
  for(const id of [units[i].id,units[j].id]){points[id].x=Math.max(bases[id].x-size*.4,Math.min(bases[id].x+size*.4,points[id].x));points[id].y=Math.max(bases[id].y-size*.3,Math.min(bases[id].y+size*.3,points[id].y));}
 }
 return points;
}
