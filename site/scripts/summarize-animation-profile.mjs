import {readFileSync} from 'node:fs';

const profile=JSON.parse(readFileSync(process.argv[2],'utf8'));
const nodes=new Map(profile.nodes.map(node=>[node.id,node])),parents=new Map();
for(const node of profile.nodes)for(const child of node.children??[])parents.set(child,node.id);
const self=new Map(),total=new Map();
for(let i=0;i<(profile.samples??[]).length;i++){
 const id=profile.samples[i],duration=(profile.timeDeltas[i]??0)/1000;
 self.set(id,(self.get(id)??0)+duration);
 for(let ancestor=id;ancestor!==undefined;ancestor=parents.get(ancestor))total.set(ancestor,(total.get(ancestor)??0)+duration);
}
for(const [label,values] of [['self',self],['inclusive',total]]){
 console.log(label);
 console.log([...values].sort((a,b)=>b[1]-a[1]).slice(0,16).map(([id,time])=>{
  const frame=nodes.get(id).callFrame;
  return `${time.toFixed(1)} ms ${frame.functionName||'(anonymous)'} ${frame.url.split('/').slice(-2).join('/')}:${frame.lineNumber+1}`;
 }).join('\n'));
}
