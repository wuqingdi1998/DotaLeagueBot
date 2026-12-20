import type {ContactPoint,ContactShape} from './weaponContact';
export interface AlphaRegion{
 a:number;b:number;c:number;d:number;tx:number;ty:number;
 width:number;height:number;frameX:number;frameY:number;originX:number;originY:number;flipX:boolean;flipY:boolean;
 pixels:Uint8Array;textureWidth:number;
 bounds:{left:number;right:number;top:number;bottom:number};
 sourceRects?:{x:number;y:number;width:number;height:number}[];
}
export function opaqueBodyAt(regions:AlphaRegion[],point:ContactPoint){
 return regions.some(region=>{
  const box=region.bounds;if(point.x<box.left||point.x>box.right||point.y<box.top||point.y>box.bottom)return false;
  const det=region.a*region.d-region.b*region.c;if(Math.abs(det)<.000001)return false;
  const dx=point.x-region.tx,dy=point.y-region.ty;
  let x=(region.d*dx-region.c*dy)/det+region.originX*region.width,y=(-region.b*dx+region.a*dy)/det+region.originY*region.height;
  if(region.flipX)x=region.width-x;if(region.flipY)y=region.height-y;
  x=Math.floor(x);y=Math.floor(y);
  if(region.sourceRects&&!region.sourceRects.some(rect=>region.frameX+x>=rect.x&&region.frameX+x<rect.x+rect.width&&region.frameY+y>=rect.y&&region.frameY+y<rect.y+rect.height))return false;
  return x>=0&&y>=0&&x<region.width&&y<region.height&&region.pixels[(region.frameY+y)*region.textureWidth+region.frameX+x]>=128;
 });
}
function segmentProjection(point:ContactPoint,shape:ContactShape){
 const dx=shape.to.x-shape.from.x,dy=shape.to.y-shape.from.y,length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((point.x-shape.from.x)*dx+(point.y-shape.from.y)*dy)/length)):0;
 return {distance:Math.hypot(point.x-shape.from.x-dx*t,point.y-shape.from.y-dy*t),along:t};
}
/** Finds contact on actual opaque artwork; it never applies damage. */
interface VisibleContact extends ContactPoint{distance:number;along:number}
export function visibleBodyContact(regions:AlphaRegion[],shape:ContactShape,correctionRadius:number):VisibleContact|undefined{
 if(shape.path&&shape.path.length>1){
  let best:VisibleContact|undefined;
  for(let index=0;index<shape.path.length-1;index++){
   const contact=visibleBodyContact(regions,{kind:shape.kind,from:shape.path[index],to:shape.path[index+1]},correctionRadius);
   if(contact&&(!best||contact.distance<best.distance))best={...contact,along:(index+contact.along)/(shape.path.length-1)};
   if(best?.distance===0)break;
  }
  return best;
 }
 const length=Math.hypot(shape.to.x-shape.from.x,shape.to.y-shape.from.y),steps=Math.max(1,Math.ceil(length));
 for(let i=0;i<=steps;i++){const point={x:shape.from.x+(shape.to.x-shape.from.x)*i/steps,y:shape.from.y+(shape.to.y-shape.from.y)*i/steps};if(opaqueBodyAt(regions,point))return {...point,distance:0,along:i/steps};}
 let best:{x:number;y:number;distance:number;along:number}|undefined;
 const left=Math.min(shape.from.x,shape.to.x)-correctionRadius,right=Math.max(shape.from.x,shape.to.x)+correctionRadius,top=Math.min(shape.from.y,shape.to.y)-correctionRadius,bottom=Math.max(shape.from.y,shape.to.y)+correctionRadius;
 for(let y=Math.ceil(top);y<=bottom;y+=2)for(let x=Math.ceil(left);x<=right;x+=2){const point={x,y},projection=segmentProjection(point,shape);if(projection.distance>correctionRadius||best&&projection.distance>=best.distance)continue;if(opaqueBodyAt(regions,point))best={x,y,...projection};}
 // Refine the coarse search at the actual alpha edge. Thin painted contours can
 // lie between the two-pixel grid rows; the correction must aim at real ink.
 if(best){const center={x:best.x,y:best.y};for(let dy=-2;dy<=2;dy+=.5)for(let dx=-2;dx<=2;dx+=.5){const point={x:center.x+dx,y:center.y+dy},projection=segmentProjection(point,shape);if(projection.distance<best.distance&&opaqueBodyAt(regions,point))best={...point,...projection};}}
 return best;
}
