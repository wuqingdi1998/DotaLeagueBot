import sharp from 'sharp';
import {readFileSync,writeFileSync} from 'node:fs';

// Source metadata only: the crest is above the spear, and boot clusters own the pivot.
const [png,json,reference,height='150']=process.argv.slice(2),frames=JSON.parse(readFileSync(json,'utf8'));
const ready=JSON.parse(readFileSync(reference,'utf8')).samples.find(s=>s.mode==='Ожидание'&&s.facing===1),targetHeight=Number(height);
const toeBias=(ready.artworkSoles.reduce((sum,s)=>sum+(s.heel.x+s.toe.x)/2,0)/2-ready.root.x)/(ready.size/150);
const {data,info}=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true}),solid=(x,y)=>data[(y*info.width+x)*4+3]>180;
for(const [index,f] of frames.entries()){
 const groups=[];let group,top=f.y+f.h;
 for(let y=f.y;y<f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++)if(solid(x,y))top=Math.min(top,y);
 for(let x=f.x;x<f.x+f.w;x++){
  let count=0;for(let y=f.footY-25;y<=f.footY;y++)if(solid(x,y))count++;
  if(count>=3){group??={left:x,right:x,count:0,sum:0};group.right=x;group.count+=count;group.sum+=x*count;}else if(group){groups.push(group);group=undefined;}
 }
 if(group)groups.push(group);const boots=groups.filter(g=>g.right-g.left>=12);if(!boots.length)throw new Error(`Missing boot support in view ${index}`);
 const center=boots.reduce((sum,g)=>sum+g.sum,0)/boots.reduce((sum,g)=>sum+g.count,0);f.bodyHeight=f.footY-top+1;f.footX=Math.round(center-toeBias*f.bodyHeight/targetHeight*Math.cos(index/(frames.length-1)*Math.PI));
 const h=f.bodyHeight;f.contactRects=[{x:f.footX-h*.1,y:top+h*.09,width:h*.2,height:h*.22},{x:f.footX-h*.14,y:top+h*.28,width:h*.28,height:h*.38},{x:f.footX-h*.12,y:top+h*.63,width:h*.24,height:h*.37}];
 console.log(index,JSON.stringify({footX:f.footX,footY:f.footY,bodyHeight:f.bodyHeight}));
}
writeFileSync(json,JSON.stringify(frames,null,2)+'\n');
