import {remapGait} from '../model/remapGait';
import {heroWeapon} from '@/lib/autobattler/weaponProfiles';
import type Phaser from 'phaser';
import type {RigPose} from './humanoidRig';
import {createBastionGait,updateBastionGait,solveBastionLeg} from '../model/bastionGait';

export function walkingLeg(scene:Phaser.Scene,textureKey:string,x:number,y:number,width=23,length=21){
 const texture=scene.textures.get(textureKey),frame=texture.get('boot'),split=Math.round(frame.cutHeight*.73);
 if(!texture.has('walkCalf')){texture.add('walkCalf',0,frame.cutX,frame.cutY,frame.cutWidth,split+10);texture.add('walkShoe',0,frame.cutX,frame.cutY+split,frame.cutWidth,frame.cutHeight-split);}
 const hip=scene.add.container(x,y),knee=scene.add.container(0,length),ankle=scene.add.container(0,length);
 const thigh=scene.add.image(0,0,textureKey,'thigh').setDisplaySize(width*.8,30).setOrigin(.5,.12),calf=scene.add.image(0,0,textureKey,'walkCalf').setDisplaySize(width,24).setOrigin(.38,.12),shoe=scene.add.image(0,0,textureKey,'walkShoe').setDisplaySize(width,10).setOrigin(.38,.25);
 ankle.add(shoe);knee.add([calf,ankle]);hip.add([thigh,knee]);return {hip,knee,ankle,shoe,length,baseY:y};
}

export function plantedWalk(legs:ReturnType<typeof walkingLeg>[],hero?:string){
 const style=hero?heroWeapon(hero):undefined;
 let gait=createBastionGait(),cached:ReturnType<typeof updateBastionGait>|undefined,needsRemap=false,wasDead=false,reachError=0;
 function apply(pose:RigPose){
  const dead=!!pose.isDead||pose.death>0;if(dead){wasDead=true;return 0;}
  if(wasDead){gait=createBastionGait();cached=undefined;wasDead=false;}
  const ground=pose.ground??{x:0,y:0,scale:1,facing:1};
  if(needsRemap&&gait.previous){remapGait(gait,ground);needsRemap=false;}
  const travel=gait.previous?Math.hypot(ground.x-gait.previous.x,ground.y-gait.previous.y):0,same=pose.time===gait.lastTime&&gait.previous?.x===ground.x&&gait.previous?.y===ground.y;
  if(pose.isReducedMotion){gait.previous=undefined;cached=undefined;}
  let feet=same&&cached?cached:updateBastionGait(gait,ground,pose.time,!pose.isReducedMotion&&!pose.isTurning&&(pose.isWalking||(Math.abs(pose.attack)+Math.abs(pose.cast)>.05&&travel>.02*ground.scale)),style);cached=feet;
  feet.forEach((foot,i)=>{const leg=legs[i],limit=leg.length*1.44,dx=foot.x-leg.hip.x;if(Math.abs(dx)>limit){foot.x=leg.hip.x+Math.sign(dx)*limit;foot.isPlanted=false;const point={x:ground.x+foot.x*ground.scale*ground.facing*(ground.widthScale??1),y:ground.y+foot.y*ground.scale};Object.assign(gait.feet[i],{point,anchor:{...point},start:{...point},isPlanted:false});}});
  if(pose.isTurning){const progress=pose.turnProgress??0;feet=feet.map((foot,i)=>({...foot,y:-Math.sin(progress*Math.PI)*(i===0?5:2),isPlanted:false}));feet.forEach((foot,i)=>{if(gait.feet[i])Object.assign(gait.feet[i],{isPlanted:false,point:{x:ground.x+foot.x*ground.scale*ground.facing*(ground.widthScale??1),y:ground.y+foot.y*ground.scale}});});}

  let crouch=0;feet.forEach((foot,i)=>{const leg=legs[i],dx=foot.x-leg.hip.x,maxY=Math.sqrt(Math.max(1,(leg.length*2-.4)**2-dx*dx));crouch=Math.max(crouch,foot.y-7.5-leg.baseY-maxY);});
  reachError=0;feet.forEach((foot,i)=>{const leg=legs[i];leg.hip.y=leg.baseY+Math.max(0,crouch);const solution=solveBastionLeg(foot.x-leg.hip.x,foot.y-7.5-leg.hip.y,leg.length);leg.hip.rotation=solution.hip;leg.knee.rotation=solution.knee;leg.ankle.rotation=solution.ankle;reachError=Math.max(reachError,solution.reachError);});
  return Math.max(0,crouch);
 }
 const soles=()=>legs.map(leg=>leg.shoe.getWorldTransformMatrix().transformPoint(0,7.5/leg.shoe.scaleY));
 return {apply,step:()=>Math.sin(gait.travel/(style?.stride??52)*Math.PI*2),saveState:()=>structuredClone({gait,wasDead}),restoreState:(state:{gait:typeof gait;wasDead:boolean}|undefined)=>{if(state){gait=structuredClone(state.gait);wasDead=state.wasDead;cached=undefined;needsRemap=true;}},
  diagnostics:()=>({feet:soles(),anchors:gait.feet.map(foot=>({...foot.point})),planted:gait.feet.map(foot=>foot.isPlanted),reachError,footError:Math.max(0,...soles().map((foot,i)=>gait.feet[i]?Math.hypot(foot.x-gait.feet[i].point.x,foot.y-gait.feet[i].point.y):0))}),
 };
}
