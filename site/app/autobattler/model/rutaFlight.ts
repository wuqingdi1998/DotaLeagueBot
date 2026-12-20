import type {ContactPoint} from './weaponContact';

/** A small lift in screen space, independent of facing. The derivative orients the painted tip. */
export function rutaFlight(start:ContactPoint,end:ContactPoint,size:number,progress:number,reduced=false){
 const t=Math.max(0,Math.min(1,progress)),dx=end.x-start.x,dy=end.y-start.y;
 const distance=Math.hypot(dx,dy);
 const lift=reduced?0:Math.min(distance*.095,size*.135);
 return {
  x:start.x+dx*t,y:start.y+dy*t-4*lift*t*(1-t),
  angle:Math.atan2(dy-4*lift*(1-2*t),dx),
  trail:Math.min(size*.56,distance*t),
 };
}
