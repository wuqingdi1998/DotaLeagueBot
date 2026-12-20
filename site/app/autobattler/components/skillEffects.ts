import type Phaser from 'phaser';
import type {CombatAnchor} from './combatEffects';
/** Each effect belongs to an existing skill event; no visual creates an extra hit. */
export function skillEffect(g:Phaser.GameObjects.Graphics,hero:string,a:CombatAnchor,progress:number,isUltimate:boolean,color:number){
 const size=a.size??145,h=size*.50,opacity=(1-progress)*(isUltimate?.65:.35),r=size*(.20+progress*.30),x=a.x,y=a.y-h;
 if(hero==='bastion'){
  g.lineStyle(3,0xc4ddc7,opacity);g.beginPath();g.moveTo(x-r*.65,y-r*.5);g.lineTo(x+r*.65,y-r*.5);g.lineTo(x+r*.52,y+r*.35);g.lineTo(x,y+r*.8);g.lineTo(x-r*.52,y+r*.35);g.closePath();g.strokePath();
 }else if(hero==='orion'){
  const source=isUltimate?a.shield??{x,y}:a.impact??a.tip??{x,y},points=isUltimate?16:8,radius=isUltimate?r:size*(.045+progress*.05);
  g.lineStyle(2,0xd5ddff,opacity);g.beginPath();for(let i=0;i<points;i++){const angle=i*Math.PI*2/points-Math.PI/2,length=radius*(i%2?.38:1),px=source.x+Math.cos(angle)*length,py=source.y+Math.sin(angle)*length;if(i)g.lineTo(px,py);else g.moveTo(px,py);}g.closePath();g.strokePath();
 }else if(hero==='selena'){
  const points=isUltimate?a.blades??[a.tip??{x,y}]:[a.impact??a.tip??{x,y}];
  points.forEach((source,index)=>{const sign=index%2?1:-1;g.lineStyle(2,index%2?0xa6c3a3:0xd5b5fc,opacity);g.beginPath();g.arc(source.x,source.y,isUltimate?r*.55:size*(.04+progress*.04),-1.3+sign*progress,1.4+sign*progress,sign<0);g.strokePath();});
 }else{
  const tip=a.tip??{x:x+r*.3,y};for(let i=0;i<3;i++){g.lineStyle(6-i*2,i===0?0xd85732:i===1?0xffb754:0xffe5a2,opacity);g.beginPath();g.arc(tip.x,tip.y,r*.5+i*3,-1.5+progress,1.1+progress);g.strokePath();}
 }
 g.lineStyle(1,color,opacity*.3);g.strokeEllipse(x,a.y-3,r*1.8,r*.35);
}
