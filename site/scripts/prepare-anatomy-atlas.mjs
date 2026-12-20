import sharp from 'sharp';
import {writeFileSync} from 'node:fs';
import {anatomyComponents} from './anatomy-components.mjs';

// Metadata only: no resampling, cropping or modification of source pixels.
const [input,output,additionalNames='']=process.argv.slice(2);
if(!input||!output)throw new Error('Expected anatomy PNG and output JSON');
const names=['head','torso','upperNear','upperFar','foreNear','foreFar','grip','openHand','thighNear','thighFar','calfNear','calfFar','bootNear','bootFar','hair','coat',...additionalNames.split(',').filter(Boolean)];
if(names.length%4||new Set(names).size!==names.length)throw new Error('Expected complete rows of four distinct anatomy names');
const rows=names.length/4;
const {data,info}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const frames=process.argv.includes('--connected')?anatomyComponents(data,info.width,info.height,names):{};
for(const [index,name] of names.entries()){
 if(frames[name])continue;
 const left=Math.round(index%4*info.width/4),right=Math.round((index%4+1)*info.width/4),top=Math.round(Math.floor(index/4)*info.height/rows),bottom=Math.round((Math.floor(index/4)+1)*info.height/rows);
 let minX=right,minY=bottom,maxX=left,maxY=top;
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)if(data[(y*info.width+x)*4+3]>180){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
 if(minX>=maxX||minY>=maxY)throw new Error(`Empty anatomy cell ${name}`);
 const x=Math.max(left,minX-2),y=Math.max(top,minY-2);
 frames[name]={x,y,w:Math.min(right,maxX+3)-x,h:Math.min(bottom,maxY+3)-y};
}
writeFileSync(output,JSON.stringify(frames,null,2)+'\n');
console.log(`Prepared ${names.length} anatomy bounds; source pixels preserved`);
