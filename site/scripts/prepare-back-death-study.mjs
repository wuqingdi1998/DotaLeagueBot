import sharp from 'sharp';
import {writeFileSync} from 'node:fs';
import {anatomyComponents} from './anatomy-components.mjs';

const [input,output,rowCount='6',groupCount='3',headMark]=process.argv.slice(2),rows=Number(rowCount),groups=Number(groupCount),{data,info}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const named=anatomyComponents(data,info.width,info.height,Array.from({length:rows*4},(_,i)=>String(i)),4),frames=Object.values(named);
// Preserve small disconnected blade ends and hair strands belonging to this cell,
// while excluding complete neighboring figures whose boots cross the grid line.
const primary=frames.map(frame=>({...frame}));
for(const [i,frame] of frames.entries()){
 const left=i%4*info.width/4,right=(i%4+1)*info.width/4,top=Math.floor(i/4)*info.height/rows,bottom=(Math.floor(i/4)+1)*info.height/rows;
 let x0=frame.x,y0=frame.y,x1=frame.x+frame.w,y1=frame.y+frame.h;
 for(let y=Math.ceil(top);y<bottom;y++)for(let x=Math.ceil(left);x<right;x++){
  if(data[(y*info.width+x)*4+3]<=180||primary.some((other,j)=>j!==i&&x>=other.x&&x<other.x+other.w&&y>=other.y&&y<other.y+other.h))continue;
  x0=Math.min(x0,Math.max(0,x-2));y0=Math.min(y0,Math.max(0,y-2));x1=Math.max(x1,Math.min(info.width,x+3));y1=Math.max(y1,Math.min(info.height,y+3));
 }
 Object.assign(frame,{x:x0,y:y0,w:x1-x0,h:y1-y0});
}
for(const [i,frame] of frames.entries()){
 const span=frames.length/groups,firstIndex=Math.floor(i/span)*span,first=frames[firstIndex],top=headMark===undefined?first.y+2:Math.floor(firstIndex/4)*info.height/rows+Number(headMark);
 frame.bodyHeight=first.y+first.h-3-top+1;frame.footX=(i%4+.5)*info.width/4;frame.footY=frame.y+frame.h-3;
}
writeFileSync(output,JSON.stringify(frames,null,2)+'\n');console.log(`${frames.length} complete source rectangles and fixed standing scales; source image pixels unchanged`);
