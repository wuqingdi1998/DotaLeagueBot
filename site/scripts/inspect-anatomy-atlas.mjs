import sharp from 'sharp';
import {readFileSync} from 'node:fs';

// Inspect isolated opaque components; never modify generated artwork.
const [png,json]=process.argv.slice(2),frames=JSON.parse(readFileSync(json,'utf8'));
const {data,info}=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
for(const [name,frame] of Object.entries(frames)){
 const seen=new Uint8Array(frame.w*frame.h),parts=[];
 const solid=(x,y)=>data[((frame.y+y)*info.width+frame.x+x)*4+3]>180;
 for(let y=0;y<frame.h;y++)for(let x=0;x<frame.w;x++){
  const first=y*frame.w+x;if(seen[first]||!solid(x,y))continue;
  const queue=[first];seen[first]=1;let count=0,left=x,right=x,top=y,bottom=y;
  while(queue.length){const at=queue.pop(),px=at%frame.w,py=Math.floor(at/frame.w);count++;left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
   for(const [nx,ny] of [[px-1,py],[px+1,py],[px,py-1],[px,py+1]]){if(nx<0||ny<0||nx>=frame.w||ny>=frame.h)continue;const index=ny*frame.w+nx;if(!seen[index]&&solid(nx,ny)){seen[index]=1;queue.push(index);}}
  }
  parts.push({count,x:frame.x+left,y:frame.y+top,w:right-left+1,h:bottom-top+1});
 }
 parts.sort((a,b)=>b.count-a.count);console.log(name,JSON.stringify(parts.filter(part=>part.count>2).slice(0,4)));
}
