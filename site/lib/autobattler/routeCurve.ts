import type {MovePoint} from './movementPath';
export interface RouteGeometry{from:MovePoint;to:MovePoint;control?:MovePoint}
const tables=new WeakMap<RouteGeometry,{distances:number[];length:number}>();
export function curvePoint(curve:RouteGeometry,t:number){
 const {from:a,to:b,control:c}=curve;if(!c)return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
 const s=1-t;return {x:s*s*a.x+2*s*t*c.x+t*t*b.x,y:s*s*a.y+2*s*t*c.y+t*t*b.y};
}
function arcTable(curve:RouteGeometry){
 let table=tables.get(curve);if(table)return table;
 const distances=[0];let previous=curve.from,length=0;
 for(let i=1;i<=96;i++){const point=curvePoint(curve,i/96);length+=Math.hypot(point.x-previous.x,point.y-previous.y);distances.push(length);previous=point;}
 table={distances,length};tables.set(curve,table);return table;
}
export const routeLength=(curve:RouteGeometry)=>curve.control?arcTable(curve).length:Math.hypot(curve.to.x-curve.from.x,curve.to.y-curve.from.y);
/** Arc length owns speed; Bézier parameter must not accelerate a hero at a bend. */
export function routePointAtDistance(curve:RouteGeometry,distance:number){
 const length=routeLength(curve);let t=length?Math.max(0,Math.min(1,distance/length)):0;
 if(curve.control){const table=arcTable(curve);let low=0,high=96;while(low+1<high){const middle=(low+high)>>1;if(table.distances[middle]<=distance)low=middle;else high=middle;}const span=table.distances[high]-table.distances[low];t=(low+(span?Math.max(0,Math.min(1,(distance-table.distances[low])/span)):0))/96;}
 const point=curvePoint(curve,t),c=curve.control,dx=c?2*((1-t)*(c.x-curve.from.x)+t*(curve.to.x-c.x)):curve.to.x-curve.from.x,dy=c?2*((1-t)*(c.y-curve.from.y)+t*(curve.to.y-c.y)):curve.to.y-curve.from.y,norm=Math.hypot(dx,dy);
 return {...point,dx:norm?dx/norm:0,dy:norm?dy/norm:0};
}
export function maximumCurvature(curve:RouteGeometry){
 const c=curve.control;if(!c)return 0;const ax=c.x-curve.from.x,ay=c.y-curve.from.y,bx=curve.to.x-2*c.x+curve.from.x,by=curve.to.y-2*c.y+curve.from.y;
 let result=0;for(let i=0;i<=32;i++){const dx=2*(ax+bx*i/32),dy=2*(ay+by*i/32);result=Math.max(result,Math.abs(dx*2*by-dy*2*bx)/Math.max(.000001,Math.hypot(dx,dy)**3));}return result;
}
