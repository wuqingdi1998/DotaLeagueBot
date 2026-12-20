import {PathQueue} from './pathQueue';
export interface MovePoint{x:number;y:number}
export interface MoveObstacle extends MovePoint{radius:number}
export const movementBounds={left:410,right:590,top:60,bottom:450};
export const pointDistance=(a:MovePoint,b:MovePoint)=>Math.hypot(a.x-b.x,a.y-b.y);
export function insideMovementBounds(point:MovePoint){return point.x>=410&&point.x<=590&&point.y>=60&&point.y<=450;}
export function segmentIsFree(a:MovePoint,b:MovePoint,obstacles:MoveObstacle[]){
 if(!insideMovementBounds(b))return false;
 const dx=b.x-a.x,dy=b.y-a.y,length=dx*dx+dy*dy;
 return obstacles.every(obstacle=>{const t=length?Math.max(0,Math.min(1,((obstacle.x-a.x)*dx+(obstacle.y-a.y)*dy)/length)):0;const x=a.x+dx*t-obstacle.x,y=a.y+dy*t-obstacle.y,r=obstacle.radius-.001;return r<=0||x*x+y*y>=r*r;});
}
/** Deterministic A* on a private navigation grid; this is not the visible formation grid. */
export function movementPath(start:MovePoint,goal:MovePoint,obstacles:MoveObstacle[]):MovePoint[]{
 if(segmentIsFree(start,goal,obstacles))return [goal];
 const step=5,columns=37,rows=79,key=(x:number,y:number)=>y*columns+x;
 const point=(index:number)=>({x:410+index%columns*step,y:60+Math.floor(index/columns)*step});
 const near=(p:MovePoint)=>key(Math.max(0,Math.min(columns-1,Math.round((p.x-410)/step))),Math.max(0,Math.min(rows-1,Math.round((p.y-60)/step))));
 const first=near(start),open=new PathQueue(),cost=new Map([[first,0]]),parents=new Map<number,number>(),closed=new Set<number>();
 open.push(first,pointDistance(start,goal));
 while(open.length){
  const current=open.pop(),a=current===first?start:point(current);if(closed.has(current))continue;closed.add(current);
  if(pointDistance(a,goal)<step*1.8&&segmentIsFree(a,goal,obstacles)){
   const path:MovePoint[]=[goal];let at=current;while(at!==first){path.unshift(point(at));at=parents.get(at)!;}const simplified:MovePoint[]=[];let from=start,index=0;
   while(index<path.length){let far=path.length-1;while(far>index&&!segmentIsFree(from,path[far],obstacles))far--;simplified.push(path[far]);from=path[far];index=far+1;}return simplified;
  }
  const x=current%columns,y=Math.floor(current/columns);
  for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]){
   const nx=x+dx,ny=y+dy;if(nx<0||nx>=columns||ny<0||ny>=rows)continue;
   const next=key(nx,ny),b=point(next);if(closed.has(next)||!segmentIsFree(a,b,obstacles))continue;
   const value=cost.get(current)!+pointDistance(a,b);if(value>=(cost.get(next)??Infinity))continue;
   cost.set(next,value);parents.set(next,current);open.push(next,value+pointDistance(b,goal));
  }
 }
 return [];
}
