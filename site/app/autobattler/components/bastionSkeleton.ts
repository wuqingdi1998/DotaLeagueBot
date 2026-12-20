import type {BastionKey} from '../model/bastionClips';
import {bastionProportions as proportions} from '../model/bastionProportions';
import type Phaser from 'phaser';
import {solveBastionLeg} from '../model/bastionGait';
import {type ContactPoint} from '../model/weaponContact';
import {bastionArtMarks} from './bastionArt';
import {rigTextureAppearance} from './rigTextureAppearance';
import {sourceLocalPoint,sourcePoint} from './paintedLimb';

/** Additional atlas frames split the existing greave and shoe with overlap at the ankle. */
export function bastionSkeleton(scene:Phaser.Scene,size:number,tone=0xffffff){
 const texture=scene.textures.get('bastion-cutout');
 if(!texture.has('calf')){texture.add('calf',0,509,853,229,284);texture.add('shoe',0,509,1108,229,119);texture.add('forearmBody',0,475,535,242,150);texture.add('hand',0,675,535,103,150);texture.add('helmetBody',0,72,125,305,246);texture.add('crest',0,72,25,305,145);}
 const rig=scene.add.container(0,0).setScale(size/150),images:Phaser.GameObjects.Image[]=[];
 const hasAnatomy=scene.textures.exists('bastion-anatomy');
 function image(name:string,x:number,y:number,width:number,height:number,ox=.5,oy=.5){const anatomy=hasAnatomy&&scene.textures.get('bastion-anatomy').has(name),hands=scene.textures.exists('bastion-hands')&&scene.textures.get('bastion-hands').has(name),equipment=scene.textures.exists('bastion-equipment')&&scene.textures.get('bastion-equipment').has(name),sprite=scene.add.image(x,y,equipment?'bastion-equipment':hands?'bastion-hands':anatomy?'bastion-anatomy':'bastion-cutout',name).setOrigin(ox,oy).setDisplaySize(width,height);sprite.setTint(tone).setData('contactBody',!['cape','weapon','steelSword','accessory','lionShield','crest'].includes(name));images.push(sprite);return sprite;}
 const pelvis=scene.add.container(0,proportions.pelvisY),chest=scene.add.container(0,-27);
 const cape=image('cape',-12,-39,64,70,.12,.1);
 function leg(x:number,isNear:boolean){
  const suffix=isNear?'Near':'Far';
  const hip=scene.add.container(x,0),knee=scene.add.container(0,proportions.legLength),ankle=scene.add.container(0,proportions.legLength),shoe=image(hasAnatomy?`boot${suffix}`:'shoe',0,0,28,hasAnatomy?23:14,.36,hasAnatomy?.53:.23);
  hip.add([image(hasAnatomy?`thigh${suffix}`:'thigh',0,0,23,29,.5,.12),knee]);knee.add([image(hasAnatomy?`calf${suffix}`:'calf',0,0,21,28,.4,.05),ankle]);ankle.add(shoe);
  return {hip,knee,ankle,shoe};
 }
 function arm(x:number,isShield:boolean){
  const shoulder=scene.add.container(x,-18),elbow=scene.add.container(0,22),wrist=scene.add.container(16.4,0);
  shoulder.add([image(hasAnatomy?(isShield?'upperNear':'upperFar'):'upperArm',0,0,27,32,.5,.15),elbow]);const forearm=image(hasAnatomy?(isShield?'foreNear':'foreFar'):'forearmBody',0,0,27*242/303,16, .12*303/242,.5);forearm.setFlipX(false);elbow.add([forearm,wrist]);
  const item=isShield?image(hasAnatomy?'lionShield':'accessory',-3,16,hasAnatomy?40:49,hasAnatomy?78:65,.5,.5):image(hasAnatomy?'steelSword':'weapon',-6.6,0,hasAnatomy?24:32,78,.5,hasAnatomy?.81:.87),hand=image(hasAnatomy?(isShield?'gripNear':'gripFar'):'hand',0,0,hasAnatomy?10.3:27*103/303,hasAnatomy?10:16,isShield?.16:hasAnatomy?.84:1-20/103,.5);hand.setFlipX(!isShield);wrist.add(isShield?[hand,item]:[item,hand]);
  return {shoulder,elbow,wrist,item,hand,isShield,correction:{shoulder:0,elbow:0,wrist:0}};
 }
 const rear=leg(11,false),front=leg(-11,true),sword=arm(18,false),guard=arm(-25,true),torso=image('torso',0,0,proportions.torsoWidth,proportions.torsoHeight),neck=scene.add.container(0,-42),head=image(hasAnatomy?'head':'helmetBody',0,0,hasAnatomy?34:59,hasAnatomy?44:61*246/346,.5,hasAnatomy?.60:(.57*346-100)/246),plume=image('crest',(185-152.5)/305*59,(130-.57*346)/346*61,59,61*145/346,185/305,130/145).setVisible(!hasAnatomy);
 neck.setScale(proportions.helmetScale);neck.add([plume,head]);chest.add([sword.shoulder,torso,neck,guard.shoulder]);pelvis.add([cape,rear.hip,front.hip,chest]);rig.add(pelvis);
 function placeLeg(limb:ReturnType<typeof leg>,target:ContactPoint,pitch=0){
  const solution=solveBastionLeg(target.x-pelvis.x-limb.hip.x,target.y-proportions.soleOffset-pelvis.y,proportions.legLength);
  limb.hip.rotation=solution.hip;limb.knee.rotation=solution.knee;limb.ankle.rotation=solution.ankle+pitch;return solution.reachError;
 }
 function chestPoint(point:ContactPoint){const x=point.x-pelvis.x-chest.x,y=point.y-pelvis.y-chest.y,c=Math.cos(-chest.rotation),s=Math.sin(-chest.rotation);return {x:x*c-y*s,y:x*s+y*c};}
 function aimArm(limb:ReturnType<typeof arm>,target:ContactPoint,tip:ContactPoint,_preferred:number,weight:number){
  limb.correction={shoulder:0,elbow:0,wrist:0};if(weight<=0)return;
  const point=chestPoint(target),base=limb.shoulder;
  const authored=[base.rotation,limb.elbow.rotation,limb.wrist.rotation],limits=[.35,.45,.40],edge=contactLocalPoints(limb.isShield);
  // Search inside the permitted corrections: clamping an unconstrained IK solution
  // afterwards can move the blade farther away than its original authored pose.
  const evaluate=(delta:number[])=>{
   const a=authored[0]+delta[0],b=a+authored[1]+delta[1],c=b+authored[2]+delta[2];
   const points=edge.map(p=>({x:base.x-Math.sin(a)*22+Math.cos(b)*limb.wrist.x+Math.cos(c)*p.x-Math.sin(c)*p.y,y:base.y+Math.cos(a)*22+Math.sin(b)*limb.wrist.x+Math.sin(c)*p.x+Math.cos(c)*p.y}));
   let miss=Infinity;
   for(let i=0;i<points.length-1;i++){const from=points[i],to=points[i+1],dx=to.x-from.x,dy=to.y-from.y,t=Math.max(0,Math.min(1,((point.x-from.x)*dx+(point.y-from.y)*dy)/(dx*dx+dy*dy)));miss=Math.min(miss,(from.x+dx*t-point.x)**2+(from.y+dy*t-point.y)**2);}
   return miss+delta.reduce((sum,value)=>sum+value*value,0)*.02;
  };
  let best=[0,0,0],cost=evaluate(best);
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
   const candidate=[i*limits[0]/3,j*limits[1]/3,k*limits[2]/3],score=evaluate(candidate);
   if(score<cost){best=candidate;cost=score;}
  }
  for(let step=.06;step>.001;step*=.5)for(let iteration=0;iteration<3;iteration++)for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
   const candidate=[...best];candidate[axis]=Math.max(-limits[axis],Math.min(limits[axis],candidate[axis]+step*sign));const score=evaluate(candidate);
   if(score<cost){best=candidate;cost=score;}
  }
  limb.correction={shoulder:best[0]*weight,elbow:best[1]*weight,wrist:best[2]*weight};
  base.rotation+=limb.correction.shoulder;limb.elbow.rotation+=limb.correction.elbow;limb.wrist.rotation+=limb.correction.wrist;
 }
 function aimAuthored(limb:ReturnType<typeof arm>,target:ContactPoint,tip:ContactPoint,weight:number,hit?:BastionKey){
  if(weight<=0)return;
  const point=chestPoint(target);
  const a=hit?.shoulder??limb.shoulder.rotation;
  const b=a+(hit?.elbow??limb.elbow.rotation);
  const c=hit?hit.blade-hit.chest:b+limb.wrist.rotation;
  const x=-Math.sin(a)*22+Math.cos(b)*limb.wrist.x+Math.cos(c)*tip.x-Math.sin(c)*tip.y,y=Math.cos(a)*22+Math.sin(b)*limb.wrist.x+Math.sin(c)*tip.x+Math.cos(c)*tip.y;
  const angle=Math.atan2(point.y-limb.shoulder.y,point.x-limb.shoulder.x)-Math.atan2(y,x),delta=Math.atan2(Math.sin(angle),Math.cos(angle));
  limb.shoulder.rotation+=Math.max(-.55,Math.min(.55,delta))*weight;
 }
 const swordLocalTip=hasAnatomy?sourceLocalPoint(sword.item,bastionArtMarks.swordTip):{x:-6.6,y:-.86*78},shieldLocalTip={x:-3+.4*(hasAnatomy?40:49),y:16};
 const swordTip=()=>hasAnatomy?sourcePoint(sword.item,bastionArtMarks.swordTip):sword.wrist.getWorldTransformMatrix().transformPoint(swordLocalTip.x,swordLocalTip.y);
 const shieldTip=()=>guard.item.getWorldTransformMatrix().transformPoint((shieldLocalTip.x+3)/guard.item.scaleX,0);
 const soles=()=>[front,rear].map(limb=>limb.shoe.getWorldTransformMatrix().transformPoint(0,10.78/limb.shoe.scaleY));
 const artworkSoles=()=>[front,rear].map((limb,index)=>{const marks=index===0?bastionArtMarks.nearSole:bastionArtMarks.farSole,matrix=limb.shoe.getWorldTransformMatrix();return Object.fromEntries(Object.entries(marks).map(([name,point])=>[name,matrix.transformPoint((point.x-limb.shoe.originX)*limb.shoe.frame.width,(point.y-limb.shoe.originY)*limb.shoe.frame.height)]));});
 const artworkGrip=()=>{const h=bastionArtMarks.handGrip,w=bastionArtMarks.swordGrip,hand=sword.hand.getWorldTransformMatrix().transformPoint(((sword.hand.flipX?1-h.x:h.x)-sword.hand.originX)*sword.hand.frame.width,(h.y-sword.hand.originY)*sword.hand.frame.height),handle=sword.item.getWorldTransformMatrix().transformPoint((w.x-sword.item.originX)*sword.item.frame.width,(w.y-sword.item.originY)*sword.item.frame.height);return {hand,handle,error:Math.hypot(hand.x-handle.x,hand.y-handle.y)};};
 function flash(active:boolean){for(const sprite of images)if(sprite.visible)rigTextureAppearance(sprite,active?'flash':'color');}
 const contactLocalPoints=(shield:boolean)=>shield?bastionArtMarks.shieldEdge.map(point=>({x:-3+(point.x-.5)*(hasAnatomy?40:49),y:16+(point.y-.5)*(hasAnatomy?78:65)})):hasAnatomy?bastionArtMarks.swordEdge.map(point=>sourceLocalPoint(sword.item,point)):[{x:-6.6,y:-78*.20},swordLocalTip];
 const contactShape=(shield=false)=>{const matrix=(shield?guard:sword).wrist.getWorldTransformMatrix(),path=contactLocalPoints(shield).map(point=>matrix.transformPoint(point.x,point.y));return {kind:shield?'surface' as const:'edge' as const,from:path[0],to:path.at(-1)!,...(path.length>2?{path}: {})};};
 const contactLocalPoint=(shield:boolean,along:number)=>{const points=contactLocalPoints(shield),at=Math.max(0,Math.min(points.length-1,along*(points.length-1))),i=Math.min(points.length-2,Math.floor(at)),t=at-i;return {x:points[i].x+(points[i+1].x-points[i].x)*t,y:points[i].y+(points[i+1].y-points[i].y)*t};};
 const contactAimPoint=(shield:boolean)=>shield?contactLocalPoint(true,.5):hasAnatomy?sourceLocalPoint(sword.item,bastionArtMarks.swordAim):{x:-6.6,y:-39};
 return {rig,contactShape,contactLocalPoint,contactAimPoint,plume,pelvis,chest,cape,front,rear,sword,guard,neck,head,placeLeg,aimArm,aimAuthored,swordTip,shieldTip,swordLocalTip,shieldLocalTip,soles,artworkSoles,artworkGrip,flash};
}
