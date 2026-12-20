/** Stable binary heap for A*: avoid repeatedly scanning the entire open set. */
export class PathQueue{
 private items:{id:number;score:number;order:number}[]=[];private order=0;
 get length(){return this.items.length;}
 private before(a:{score:number;order:number},b:{score:number;order:number}){return a.score<b.score||a.score===b.score&&a.order<b.order;}
 push(id:number,score:number){
  const item={id,score,order:this.order++};this.items.push(item);let index=this.items.length-1;
  while(index>0){const parent=(index-1)>>1;if(!this.before(item,this.items[parent]))break;this.items[index]=this.items[parent];index=parent;}this.items[index]=item;
 }
 pop(){
  const first=this.items[0],last=this.items.pop();if(!last||!this.items.length)return first.id;
  let index=0;while(index*2+1<this.items.length){let child=index*2+1;if(child+1<this.items.length&&this.before(this.items[child+1],this.items[child]))child++;if(!this.before(this.items[child],last))break;this.items[index]=this.items[child];index=child;}this.items[index]=last;return first.id;
 }
}
