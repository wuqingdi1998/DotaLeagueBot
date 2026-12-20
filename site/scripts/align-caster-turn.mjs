import sharp from 'sharp';
import {readFileSync,writeFileSync} from 'node:fs';

// Metadata only. Grounded boot clusters exclude the narrow staff from the pivot.
const [png,json,reference]=process.argv.slice(2),frames=JSON.parse(readFileSync(json,'utf8'));
const ready=JSON.parse(readFileSync(reference,'utf8')).samples.find(s=>s.mode==='Ожидание'&&s.facing===1);
const toeBias=(ready.artworkSoles.reduce((sum,s)=>sum+(s.heel.x+s.toe.x)/2,0)/2-ready.root.x)/(ready.size/150),targetHeight=146;
const {data,info}=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const alpha=(x,y)=>data[(y*info.width+x)*4+3]>180;
for(const [index,f] of frames.entries()){
 const groups=[];let group;
 for(let x=f.x;x<f.x+f.w;x++){
  let count=0;for(let y=f.footY-25;y<=f.footY;y++)if(alpha(x,y))count++;
  if(count>=3){group??={left:x,right:x,count:0,sum:0};group.right=x;group.count+=count;group.sum+=x*count;}else if(group){groups.push(group);group=undefined;}
 }
 if(group)groups.push(group);const boots=groups.filter(g=>g.right-g.left>=12);
 if(!boots.length)throw new Error(`Missing boot support in view ${index}`);
 const center=boots.reduce((sum,g)=>sum+g.sum,0)/boots.reduce((sum,g)=>sum+g.count,0),cellTop=Math.floor(index/4)*info.height/(frames.length/4);
 const left=Math.max(0,Math.round(center-36)),top=Math.ceil(cellTop+8),width=73,height=86,seen=new Uint8Array(width*height),parts=[];
 const hair=(x,y)=>{const at=(y*info.width+x)*4;return data[at+3]>180&&data[at]<155&&data[at+1]<135&&data[at+2]<110&&data[at]>=data[at+1]*.9;};
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const first=y*width+x;if(seen[first]||!hair(left+x,top+y))continue;
  const queue=[first];seen[first]=1;let count=0,minY=y;
  while(queue.length){const at=queue.pop(),px=at%width,py=Math.floor(at/width);count++;minY=Math.min(minY,py);for(const [nx,ny] of [[px-1,py],[px+1,py],[px,py-1],[px,py+1]]){if(nx<0||ny<0||nx>=width||ny>=height)continue;const next=ny*width+nx;if(!seen[next]&&hair(left+nx,top+ny)){seen[next]=1;queue.push(next);}}}
  parts.push({count,top:top+minY});
 }
 parts.sort((a,b)=>b.count-a.count);if(!parts.length)throw new Error(`Missing head in view ${index}`);
 f.bodyHeight=f.footY-parts[0].top+1;f.footX=Math.round(center-toeBias*f.bodyHeight/targetHeight*Math.cos(index/(frames.length-1)*Math.PI));
 const h=f.bodyHeight,headTop=f.footY-h;f.contactRects=[{x:f.footX-h*.1,y:headTop+h*.03,width:h*.2,height:h*.2},{x:f.footX-h*.13,y:headTop+h*.2,width:h*.26,height:h*.43},{x:f.footX-h*.12,y:headTop+h*.6,width:h*.24,height:h*.4}];
 console.log(index,JSON.stringify({footX:f.footX,footY:f.footY,bodyHeight:f.bodyHeight,headTop:parts[0].top}));
}
writeFileSync(json,JSON.stringify(frames,null,2)+'\n');
