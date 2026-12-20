/** Locate complete opaque parts even when their painted edges cross a cell boundary.
 * This produces metadata only; it never rewrites or resamples source artwork. */
export function anatomyComponents(data,width,height,names,columns=4){
 const labels=new Uint32Array(width*height),parts=[undefined];
 for(let start=0;start<labels.length;start++){
  if(labels[start]||data[start*4+3]<=180)continue;
  const id=parts.length,queue=[start],part={left:width,right:0,top:height,bottom:0};labels[start]=id;
  while(queue.length){
   const at=queue.pop(),x=at%width,y=Math.floor(at/width);part.left=Math.min(part.left,x);part.right=Math.max(part.right,x);part.top=Math.min(part.top,y);part.bottom=Math.max(part.bottom,y);
   for(const next of [x>0?at-1:-1,x+1<width?at+1:-1,y>0?at-width:-1,y+1<height?at+width:-1])if(next>=0&&!labels[next]&&data[next*4+3]>180){labels[next]=id;queue.push(next);}
  }
  parts.push(part);
 }
 const frames={},selected=new Set(),rows=names.length/columns;
 for(const [index,name] of names.entries()){
  const counts=new Map(),left=Math.round(index%columns*width/columns),right=Math.round((index%columns+1)*width/columns),top=Math.round(Math.floor(index/columns)*height/rows),bottom=Math.round((Math.floor(index/columns)+1)*height/rows);
  for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){const id=labels[y*width+x];if(id)counts.set(id,(counts.get(id)??0)+1);}
  const id=[...counts].sort((a,b)=>b[1]-a[1])[0]?.[0];if(!id||selected.has(id))throw new Error(`Missing distinct complete anatomy part: ${name}`);selected.add(id);
  const p=parts[id],x=Math.max(0,p.left-2),y=Math.max(0,p.top-2);frames[name]={x,y,w:Math.min(width,p.right+3)-x,h:Math.min(height,p.bottom+3)-y};
 }
 return frames;
}
