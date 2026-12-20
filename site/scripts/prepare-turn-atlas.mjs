import sharp from 'sharp';
import {writeFileSync} from 'node:fs';

// This computes frame metadata; it never changes the source image pixels.
const [input,output,rowCount='3',skipCells='7']=process.argv.slice(2);
const rows=Number(rowCount),skipped=new Set(skipCells.split(',').filter(value=>/^\d+$/.test(value)).map(Number));
if(!input||!output)throw new Error('Expected source PNG and output JSON');
const {data,info}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true}),frames=[];
for(let index=0;index<4*rows;index++){
 if(skipped.has(index))continue; // Explicitly rejected source drawings are never included.
 const left=Math.round(index%4*info.width/4),right=Math.round((index%4+1)*info.width/4),top=Math.round(Math.floor(index/4)*info.height/rows),bottom=Math.round((Math.floor(index/4)+1)*info.height/rows);
 let minX=right,minY=bottom,maxX=left,maxY=top;
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)if(data[(y*info.width+x)*4+3]>180){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 if(maxY<=minY)throw new Error(`Empty turn cell ${index}`);
 const center=(left+right)/2;let headX=0,count=0;
 for(let y=minY;y<minY+(maxY-minY)*.24;y++)for(let x=Math.round(center-(right-left)*.18);x<center+(right-left)*.18;x++)if(data[(y*info.width+x)*4+3]>180){headX+=x;count++;}
 frames.push({x:Math.max(left,minX-2),y:Math.max(top,minY-2),w:Math.min(right,maxX+3)-Math.max(left,minX-2),h:Math.min(bottom,maxY+3)-Math.max(top,minY-2),footX:Math.round(count?headX/count:center),footY:maxY,sourceCell:index});
}
writeFileSync(output,JSON.stringify(frames,null,2)+'\n');
console.log(`Prepared ${frames.length} selected frame bounds; source pixels preserved`);
