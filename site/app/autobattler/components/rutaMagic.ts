import type Phaser from 'phaser';
import {clamp,smooth} from '../model/combatPresentation';
import {rutaFlight} from '../model/rutaFlight';
import type {ContactPoint} from '../model/weaponContact';
import {prepareRutaMagic,type MagicArt} from './rutaMagicArt';

/** All sprites are sampled from replay time. A paused frame never ages or emits particles. */
export function createRutaMagic(scene:Phaser.Scene,depth=2210){
 const layer=scene.add.container(0,0).setDepth(depth);
 const sprites:Phaser.GameObjects.Image[]=[];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let used=0;
 function paint(frame:MagicArt,x:number,y:number,width:number,height:number,angle:number,alpha:number){
  if(alpha<=.005||width<=0||height<=0)return;
  let sprite=sprites[used++];
  if(!sprite){
   sprite=scene.add.image(x,y,prepareRutaMagic(scene),frame);
   sprites.push(sprite);layer.add(sprite);
  }
  sprite.setFrame(frame).setVisible(true).setPosition(x,y).setDisplaySize(width,height)
   .setRotation(angle).setAlpha(clamp(alpha));
 }
 function bloom(point:ContactPoint,size:number,alpha:number){
  paint('halo',point.x,point.y,size,size,0,alpha);
  paint('spark',point.x,point.y,size*.48,size*.62,.16,alpha);
 }
 function charge(point:ContactPoint,size:number,progress:number){
  const p=smooth(progress);
  bloom(point,size*(.09+.24*p),.82*p);
  if(reduced)return;
  for(let i=0;i<4;i++){
   const angle=i*Math.PI/2+p*1.9,r=size*(.16-.136*p);
   paint('spark',point.x+Math.cos(angle)*r,point.y+Math.sin(angle)*r,size*.051,size*.069,angle,Math.sin(progress*Math.PI));
  }
 }
 function flight(start:ContactPoint,end:ContactPoint,size:number,p:number,age:number){
  const tip=rutaFlight(start,end,size,p,reduced);
  const distance=Math.hypot(end.x-start.x,end.y-start.y);
  if(age<115)bloom(start,size*(.26+age*.0015),1-age/115);
  if(!reduced&&distance>1){
   const span=tip.trail/distance;
   const back=rutaFlight(start,end,size,p-span);
   const length=Math.hypot(tip.x-back.x,tip.y-back.y);
   const angle=Math.atan2(tip.y-back.y,tip.x-back.x);
   paint('halo',tip.x*.68+back.x*.32,tip.y*.68+back.y*.32,length*1.28,size*.19,angle,.54);
   paint('wake',(tip.x+back.x)/2,(tip.y+back.y)/2,length*1.06,size*.20,angle,.94);
   for(let i=1;i<=7;i++){
    const t=i/8,point=rutaFlight(start,end,size,p-span*t);
    const a=i*2.4+p*4,offset=Math.sin(a)*size*.075*t,w=size*(i%2 ? .060 : .038);
    paint(i%2?'leaf':'spark',point.x-Math.sin(tip.angle)*offset,point.y+Math.cos(tip.angle)*offset,
     w,w,tip.angle+a*.36,(1-t*.7)*clamp(tip.trail/(size*.27)));
   }
  }
  const scale=size*(.68+.32*smooth(p*5));
  paint('halo',tip.x,tip.y,scale*.36,scale*.27,tip.angle,.89);
  paint('bolt',tip.x,tip.y,scale*.22,scale*.185,tip.angle,1);
  paint('spark',tip.x,tip.y,scale*.067,scale*.10,tip.angle,1);
 }
 function burst(point:ContactPoint,size:number,age:number,origin?:ContactPoint){
  const t=clamp(age/370),spread=1-(1-t)**3;
  if(t>=1)return;
  if(origin&&!reduced&&age<100){
   const impact=rutaFlight(origin,point,size,1);
   const fade=1-age/100,length=impact.trail*fade;
   paint('wake',point.x-Math.cos(impact.angle)*length*.5,point.y-Math.sin(impact.angle)*length*.5,
    length,size*.17*fade,impact.angle,fade);
  }
  bloom(point,size*(.22+.29*spread),1-clamp(age/210));
  if(reduced)return;
  for(let i=0;i<10;i++){
   const a=i*2.4,r=size*(.1+.029*(i%5))*spread,w=size*(i%2 ? .078 : .05)*(1-t*.55);
   paint(i%2?'leaf':'spark',point.x+Math.cos(a)*r,point.y+Math.sin(a)*r+size*.10*t*t,w,w,a+t*3,1-t*t);
  }
 }
 function heal(feet:ContactPoint,size:number,age:number,ultimate:boolean){
  const t=clamp(age/780),growth=1-(1-t)**3,alpha=1-smooth((t-.45)/.55);
  if(t>=1)return;
  const radius=size*(ultimate ? .44 : .32)*(.5+growth*.5);
  paint('grove',feet.x,feet.y-3,radius*2,radius*.58,0,.86*alpha);
  paint('halo',feet.x,feet.y-size*.31,radius*1.45,size*.72,0,.32*alpha);
  if(reduced)return;
  if(ultimate){
   const arc=smooth(t*2.6),light=alpha*arc;
   for(let i=-3;i<=3;i++){
    const angle=i*.39,x=feet.x+Math.sin(angle)*radius*.90*arc;
    const y=feet.y-size*(.68+.27*Math.cos(angle))*arc;
    paint('leaf',x,y,size*.13,size*.095,angle-Math.PI/2,light*.87);
    paint('spark',x,y-size*.05,size*.032,size*.065,angle,light);
   }
  }
  const count=ultimate?12:7;
  for(let i=0;i<count;i++){
   const f=clamp((t-i%3*.065)*1.14),a=i*2.4+f*2.3,w=size*(i%3 ? .077 : .056);
   const x=feet.x+Math.cos(a)*radius*.77,y=feet.y-size*(.05+f*(.55+i%4*.10));
   paint(i%3?'leaf':'spark',x,y,w,w*1.12,a-Math.PI/2,Math.sin(f*Math.PI)*alpha);
  }
 }
 function reset(){
  for(let i=0;i<used;i++)sprites[i].setVisible(false);
  used=0;
 }
 return {charge,flight,burst,heal,reset,setVisible:(visible:boolean)=>layer.setVisible(visible),dispose:()=>layer.destroy(true)};
}
