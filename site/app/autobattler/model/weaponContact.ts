export interface ContactPoint{x:number;y:number}
export const weaponTips={
 bastion:{x:(.5-.5)*28,y:(.01-.87)*78},
 iskra:{x:(.76-.328)*42,y:(.01-.886)*78},
 selena:{x:(.65-.5)*42,y:(.01-.87)*78},
 orion:{x:(.99-.36)*65,y:(.01-.64)*76},
};
/** Fixed-length upper arm and forearm/blade chain; never stretches the artwork. */
export function solveWeaponArm(target:ContactPoint,shoulder:ContactPoint,elbow:ContactPoint,tip:ContactPoint,bendDirection:1|-1=1){
 const dx=target.x-shoulder.x,dy=target.y-shoulder.y;
 const upper=Math.hypot(elbow.x,elbow.y),lower=Math.hypot(tip.x,tip.y),distance=Math.hypot(dx,dy);
 const reach=Math.max(Math.abs(upper-lower)+.001,Math.min(upper+lower-.001,distance));
 const direction=Math.atan2(dy,dx),bend=Math.acos(Math.max(-1,Math.min(1,(upper*upper+reach*reach-lower*lower)/(2*upper*reach))));
 const angle=direction+bend*bendDirection,ex=Math.cos(angle)*upper,ey=Math.sin(angle)*upper;
 const lowerAngle=Math.atan2(Math.sin(direction)*reach-ey,Math.cos(direction)*reach-ex);
 const shoulderAngle=angle-Math.atan2(elbow.y,elbow.x);
 return {shoulder:shoulderAngle,elbow:lowerAngle-shoulderAngle-Math.atan2(tip.y,tip.x),miss:Math.abs(distance-reach)};
}
/** Wrist rotation lets the hand fold independently of a long blade or spear. */
export function solveWeaponChain(target:ContactPoint,shoulder:ContactPoint,elbow:ContactPoint,grip:ContactPoint,tip:ContactPoint){
 const direction=Math.atan2(target.y-shoulder.y,target.x-shoulder.x),length=Math.hypot(tip.x,tip.y);
 const hand={x:target.x-Math.cos(direction)*length,y:target.y-Math.sin(direction)*length};
 const arm=solveWeaponArm(hand,shoulder,elbow,grip);
 return {...arm,wrist:direction-Math.atan2(tip.y,tip.x)-arm.shoulder-arm.elbow};
}
export function blendAngle(from:number,to:number,amount:number){return from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*amount;}

/** A planted attack step closes the visible gap; recorded simulation feet stay unchanged. */
export function meleeContact(source:ContactPoint,target:ContactPoint,size:number,attack:number){
 const dx=target.x-source.x,dy=target.y-source.y,distance=Math.hypot(dx,dy),phase=Math.max(0,attack);
 const travel=Math.min(size*.95,distance*.42,Math.max(0,distance-size*.62))*phase;
 return {x:source.x+dx/Math.max(1,distance)*travel,y:source.y+dy/Math.max(1,distance)*travel};
}

export interface ContactShape {kind:'point'|'edge'|'surface';from:ContactPoint;to:ContactPoint;path?:ContactPoint[]}
export function contactShapeGap(shape:ContactShape,rect:{x:number;y:number;width:number;height:number}):number{
 if(shape.path&&shape.path.length>1)return Math.min(...shape.path.slice(1).map((to,index)=>contactShapeGap({kind:shape.kind,from:shape.path![index],to},rect)));
 const pointGap=(p:ContactPoint)=>Math.hypot(Math.max(0,rect.x-p.x,p.x-rect.x-rect.width),Math.max(0,rect.y-p.y,p.y-rect.y-rect.height));
 if(shape.kind==='point')return pointGap(shape.to);
 const a=shape.from,b=shape.to,dx=b.x-a.x,dy=b.y-a.y;let enter=0,leave=1;
 for(const [p,q]of [[-dx,a.x-rect.x],[dx,rect.x+rect.width-a.x],[-dy,a.y-rect.y],[dy,rect.y+rect.height-a.y]]){if(Math.abs(p)<1e-9){if(q<0){enter=2;break;}}else{const t=q/p;if(p<0)enter=Math.max(enter,t);else leave=Math.min(leave,t);}}
 if(enter<=leave)return 0;
 const corners=[{x:rect.x,y:rect.y},{x:rect.x+rect.width,y:rect.y},{x:rect.x,y:rect.y+rect.height},{x:rect.x+rect.width,y:rect.y+rect.height}];
 return Math.min(pointGap(a),pointGap(b),...corners.map(p=>{const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/Math.max(1e-9,dx*dx+dy*dy)));return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);}));
}

export function solveWeaponCut(target:ContactPoint,shoulder:ContactPoint,elbow:ContactPoint,grip:ContactPoint,tip:ContactPoint,preferred:number){
 const direction=Math.atan2(target.y-shoulder.y,target.x-shoulder.x),length=Math.hypot(tip.x,tip.y);let best={cost:Infinity,shoulder:0,elbow:0,wrist:0};
 for(let i=-10;i<=10;i++){const angle=direction+preferred+i*.08,hand={x:target.x-Math.cos(angle)*length,y:target.y-Math.sin(angle)*length},arm=solveWeaponArm(hand,shoulder,elbow,grip),cost=arm.miss*30+Math.abs(i)*.2;if(cost<best.cost)best={cost,shoulder:arm.shoulder,elbow:arm.elbow,wrist:angle-Math.atan2(tip.y,tip.x)-arm.shoulder-arm.elbow};}
 return best;
}
