import type {ContactPoint} from './weaponContact';

interface ThrustChain{shoulder:ContactPoint;upper:number;lower:number;angles:number[];tip:ContactPoint}
/** Correct a point contact without rotating the rigid spear away from its authored axis. */
export function boundedThrustContact(chain:ThrustChain,target:ContactPoint,weight:number){
 const limits=[.35,.45,.4],axis=chain.angles.reduce((sum,angle)=>sum+angle,0);
 const evaluate=(delta:number[])=>{
  if(Math.abs(delta[0]+delta[1])>limits[2])return Infinity;
  const elbow=chain.angles[1]+delta[1];if(elbow<=-Math.PI/2+.05||elbow>=Math.PI/2-.05)return Infinity;
  const a=chain.angles[0]+delta[0],b=a+chain.angles[1]+delta[1];
  const tip={x:chain.shoulder.x-Math.sin(a)*chain.upper+Math.cos(b)*chain.lower+Math.cos(axis)*chain.tip.x-Math.sin(axis)*chain.tip.y,y:chain.shoulder.y+Math.cos(a)*chain.upper+Math.sin(b)*chain.lower+Math.sin(axis)*chain.tip.x+Math.cos(axis)*chain.tip.y};
  return (tip.x-target.x)**2+(tip.y-target.y)**2+delta.reduce((sum,v)=>sum+v*v,0)*.02;
 };
 let best=[0,0],cost=evaluate(best);
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const delta=[i*limits[0]/3,j*limits[1]/3],next=evaluate(delta);if(next<cost){best=delta;cost=next;}}
 for(let step=.06;step>.001;step*=.5)for(let iteration=0;iteration<3;iteration++)for(let axis=0;axis<2;axis++)for(const sign of [-1,1]){
  const candidate=[...best];candidate[axis]=Math.max(-limits[axis],Math.min(limits[axis],candidate[axis]+step*sign));const next=evaluate(candidate);if(next<cost){best=candidate;cost=next;}
 }
 return [best[0]*weight,best[1]*weight,-(best[0]+best[1])*weight];
}
