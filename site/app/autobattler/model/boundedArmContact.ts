import type {ContactPoint} from './weaponContact';
interface ArmChain{shoulder:ContactPoint;upper:number;lower:number;angles:number[];edge:ContactPoint[];elbowRange?:[number,number]}
/** Small corrections remain inside the authored elbow branch and fixed limb lengths. */
export function boundedArmContact(chain:ArmChain,target:ContactPoint,weight:number){
 const limits=[.35,.45,.4];
 const evaluate=(delta:number[])=>{
  const elbow=chain.angles[1]+delta[1];if(chain.elbowRange&&(elbow<chain.elbowRange[0]||elbow>chain.elbowRange[1]))return Infinity;
  const a=chain.angles[0]+delta[0],b=a+chain.angles[1]+delta[1],c=b+chain.angles[2]+delta[2];
  const wrist={x:chain.shoulder.x-Math.sin(a)*chain.upper+Math.cos(b)*chain.lower,y:chain.shoulder.y+Math.cos(a)*chain.upper+Math.sin(b)*chain.lower};
  const points=chain.edge.map(point=>({x:wrist.x+Math.cos(c)*point.x-Math.sin(c)*point.y,y:wrist.y+Math.sin(c)*point.x+Math.cos(c)*point.y}));
  let miss=Infinity;
  for(let i=0;i<points.length-1;i++){
   const from=points[i],to=points[i+1],dx=to.x-from.x,dy=to.y-from.y,t=Math.max(0,Math.min(1,((target.x-from.x)*dx+(target.y-from.y)*dy)/Math.max(.000001,dx*dx+dy*dy)));
   miss=Math.min(miss,(from.x+dx*t-target.x)**2+(from.y+dy*t-target.y)**2);
  }
  return miss+delta.reduce((sum,value)=>sum+value*value,0)*.02;
 };
 let best=[0,0,0],cost=evaluate(best);
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
  const candidate=[i*limits[0]/3,j*limits[1]/3,k*limits[2]/3],next=evaluate(candidate);if(next<cost){best=candidate;cost=next;}
 }
 for(let step=.06;step>.001;step*=.5)for(let iteration=0;iteration<3;iteration++)for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
  const candidate=[...best];candidate[axis]=Math.max(-limits[axis],Math.min(limits[axis],candidate[axis]+step*sign));const next=evaluate(candidate);if(next<cost){best=candidate;cost=next;}
 }
 return best.map(value=>value*weight);
}
