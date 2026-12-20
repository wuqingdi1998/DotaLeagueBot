import {createRutaMagic} from './rutaMagic';
import {skillEffect} from './skillEffects';
import {heroAction} from '@/lib/autobattler/weaponProfiles';
import type {ContactShape} from '../model/weaponContact';
import {bastionMotion} from '../model/bastionMotion';
import {combatFigureSize} from '../model/arenaSizing';
import {combatNumbers,placeCombatNumber,type ScreenRect} from '../model/combatNumbers';
import {gameTypography} from '../model/typography';
import type Phaser from 'phaser';
import {heroById} from '@/lib/autobattler/catalog';
import {basicSkill} from '@/lib/autobattler/abilities';
import type {Unit} from '@/lib/autobattler/simulation';
import {heroVisuals} from '../model/visuals';
import {clamp,type CombatEvent} from '../model/combatPresentation';
import {createActionSources,type SourceAnchor} from '../model/actionSources';
import type {AuthoredMotion} from '../model/authoredMotion';
import type {CombatAudio} from '../services/combatAudio';
import {screenPosition} from './combatActors';

export interface CombatAnchor extends SourceAnchor{impact?:{x:number;y:number};contact?:ContactShape;action?:Pick<AuthoredMotion,'kind'|'age'|'windup'>}
export function createCombatEffects(scene:Phaser.Scene,width:number,height:number,audio:CombatAudio,version=6,startTime=-1,chapter=1){
 const heightScale=version>=7?combatFigureSize(width,height)/(width<800?114:145):1;
 const bodyHeightFallback=150*heightScale;
 const bodyHeight=bodyHeightFallback*.5;
 const magic=createRutaMagic(scene),healing=createRutaMagic(scene,4);
 const ground=scene.add.graphics().setDepth(3);
 const graphics=scene.add.graphics().setDepth(2200),numbers=scene.add.container(0,0).setDepth(2500);
 const banner=scene.add.text(width/2,65,'',{fontFamily:gameTypography.heading,fontSize:width<800?'17px':'22px',color:'#ffe4a4',stroke:'#091725',strokeThickness:5,align:'center'}).setOrigin(.5).setDepth(3000);
 const labels:{text:Phaser.GameObjects.Text;start:number;x:number;y:number;target:string;kind:string;amount:number}[]=[],lanes=new Map<string,number>();
 const impacts=new Map<string,{x:number;y:number;time:number}>();
 const windups=new Set<string>(),sources=createActionSources();
 let previous=startTime,bannerTime=-2000,hasRendered=false;
 function announce(text:string,time:number){if(time-bannerTime<650)return;banner.setText(text);bannerTime=time;}
 function draw(history:CombatEvent[],units:Unit[],time:number,canPlay:boolean,occupied:ScreenRect[]=[],anchors:Record<string,CombatAnchor>={}){
  // Keep the complete history only for attack variants. Long flights can outlast labels.
  const events=history.filter(event=>event.time<time+260&&(event.time>time-900||
   event.kind==='release'&&event.time+(event.duration??200)>time));
  const position=(unit:Unit)=>anchors[unit.id]??screenPosition(unit,width,height,version,chapter);
  const actionKind=(event:CombatEvent)=>event.delivery==='skill'||event.kind==='heal'?(events.some(other=>other.actor===event.actor&&other.time===event.time&&other.kind==='skill')?'skill':'basic'):'attack';
  const g=graphics;g.clear();ground.clear();magic.reset();healing.reset();
  sources.track(events,units,time,anchors);
  for(const event of events){const point=anchors[event.actor]?.impact,key=`${event.actor}:${event.target}:${event.time}`;if(event.kind==='damage'&&event.delivery!=='dot'&&time>=event.time&&time-event.time<=50&&point&&!impacts.has(key))impacts.set(key,{...point,time:event.time});}
  for(const [key,impact] of impacts)if(time-impact.time>1000)impacts.delete(key);
  if(!graphics.visible){previous=time;hasRendered=true;return;}
  for(const unit of units){
   const anchor=anchors[unit.id],action=anchor?.action;
   if(!action?.kind||action.age===undefined||action.age>=0||unit.hp<=0||
    heroAction(unit.hero,action.kind)?.source!=='staff-top'||!anchor.tip)continue;
   const charge=clamp((action.age+action.windup)/action.windup);
   if(unit.hero==='ruta'){magic.charge(anchor.tip,anchor.size??bodyHeightFallback,charge);continue;}
   g.lineStyle(1.5,0xb9e899,charge*.7);g.strokeCircle(anchor.tip.x,anchor.tip.y,3+charge*6);
   g.fillStyle(0xe3f7b7,charge*.4);g.fillCircle(anchor.tip.x,anchor.tip.y,2+charge*2);
  }
  const active=events.filter(event=>event.time<=time&&event.time>time-900);
  const upcoming=events.filter(event=>event.time>time&&event.time<time+260&&event.kind==='damage'&&event.delivery!=='dot');
  for(const event of upcoming){
   const source=units.find(unit=>unit.id===event.actor),target=units.find(unit=>unit.id===event.target);
   if(!source||!target||source.hp<=0||target.hp<=0)continue;
   const a=position(source),b=position(target),progress=1-(event.time-time)/260;
   const isRanged=(heroAction(source.hero,actionKind(event))?.delivery??(heroById[source.hero].range>=100?'projectile':'melee'))==='projectile';
   const windupKey=`${event.time}-${event.actor}`;
   if((heroAction(source.hero,actionKind(event))?.delivery==='melee'||!heroAction(source.hero,actionKind(event))&&!isRanged)&&!windups.has(windupKey)){windups.add(windupKey);if(canPlay&&(hasRendered||startTime<0))audio.play('swing');}
   if(isRanged&&version<15){
    const tip=anchors[source.id]?.tip,startX=tip?.x??a.x,startY=tip?.y??a.y-bodyHeight;
    const x=startX+(b.x-startX)*progress,y=startY+(b.y-bodyHeight-startY)*progress-Math.sin(progress*Math.PI)*18;
    g.lineStyle(2,heroVisuals[source.hero].color,.65);g.lineBetween(x-(b.x-a.x)*.07,y-(b.y-a.y)*.07,x,y);
    g.fillStyle(0xffe8ae);g.fillCircle(x,y,3);
   }
  }
  for(const event of events.filter(event=>event.kind==='release'&&event.time<=time&&event.time+(event.duration??0)>time)){
   const source=units.find(unit=>unit.id===event.actor),target=units.find(unit=>unit.id===event.target);if(!source||!target)continue;
   const a=position(source),b=position(target),p=clamp((time-event.time)/(event.duration??200));
   const start=sources.get(event)??anchors[source.id]?.tip??{x:a.x,y:a.y-(a.size??145)*.7},end={x:b.x,y:b.y-(b.size??145)*.5},x=start.x+(end.x-start.x)*p,y=start.y+(end.y-start.y)*p;
   const staffPulse=heroAction(source.hero,'attack')?.source==='staff-top';
   if(staffPulse&&canPlay&&event.time>previous&&(hasRendered||startTime<0))audio.play('staffRelease');
   if(staffPulse&&source.hero==='ruta'){
    magic.flight(start,end,a.size??bodyHeightFallback,p,time-event.time);
    continue;
   }
   if(staffPulse&&time-event.time<120){g.lineStyle(2,0xc5ed9b,(1-(time-event.time)/120)*.8);g.strokeCircle(start.x,start.y,4+(time-event.time)*.1);}
   g.lineStyle(3,0xcbe4a9,.8);g.lineBetween(x-(end.x-start.x)*.10,y-(end.y-start.y)*.10,x,y);g.fillStyle(0xf3f4bd);g.fillCircle(x,y,3.5);
  }
  for(const event of active){
   const source=units.find(unit=>unit.id===event.actor),target=units.find(unit=>unit.id===event.target);
   if(!source||!target)continue;
   const a=position(source),b=position(target),bodyHeight=(b.size??bodyHeightFallback)*.50,age=time-event.time,progress=clamp(age/700),isNew=event.time>previous;
   const hero=heroById[source.hero],visual=heroVisuals[source.hero];
   if(event.kind==='skill'||event.kind==='basic'){
    const isUltimate=event.kind==='skill',skill=isUltimate?hero.skill:basicSkill(hero);
    if(isNew){
     if(isUltimate)announce(`${hero.name} · ${skill.name}`,time);
     if(canPlay)audio.play(isUltimate?(source.hero==='ruta'?'leafCanopy':source.hero==='orion'?'starWard':source.hero==='selena'?'crescentHarvest':'ultimate'):source.hero==='bastion'?'shieldBash':source.hero==='orion'?'spearThrust':source.hero==='selena'?'dagger':skill.effect==='heal'?'heal':skill.effect==='shield'?'shield':source.hero==='iskra'?'fire':'magic');
    }
    if(source.hero==='ruta'){
     const origin=sources.get(event)??a.tip;
     if(origin)magic.burst(origin,(a.size??bodyHeightFallback)*(isUltimate?1.12:.8),age);
     continue;
    }
    skillEffect(isUltimate&&['orion','bastion'].includes(source.hero)?ground:g,source.hero,{...a,shield:sources.get(event)??a.shield,blades:sources.getPoints(event)??a.blades},progress,isUltimate,visual.color);
    const origin=sources.get(event);if(origin&&age<180){const strength=1-age/180,isStaff=heroAction(source.hero,event.kind)?.source==='staff-top';g.lineStyle(2,isStaff?0xbce8a1:0xc9d9ff,strength*.8);g.strokeCircle(origin.x,origin.y,5+age*.08);g.fillStyle(isStaff?0xe0f7b0:0xffe7ae,strength*.5);g.fillCircle(origin.x,origin.y,4);}
   }
   if(['shield','haste','poison','weaken','stun'].includes(event.kind)){
    const color=event.kind==='shield'?0xa2ddff:event.kind==='haste'?0xffd981:event.kind==='poison'?0xb5d875:0xc9a0ff;
    const radius=(b.size??bodyHeightFallback)*(.30+.20*progress);
    ground.lineStyle(2,color,(1-progress)*.75);ground.strokeEllipse(b.x,b.y-2,radius*2,radius*.48);
    if(isNew&&canPlay&&event.kind==='shield')audio.play('shield');
   }
   if(event.kind!=='damage'&&event.kind!=='heal')continue;
   if(event.kind==='heal'&&event.amount<=0)continue;
   const isHeal=event.kind==='heal',isBlocked=!isHeal&&event.amount===0,isDot=event.delivery==='dot';
   const impactKey=`${event.actor}:${event.target}:${event.time}`;
   const impact=impacts.get(impactKey)??{x:b.x,y:b.y-bodyHeight};
   const color=isHeal?0x86efb6:isBlocked?0xa2ddff:isDot?0xb5d875:source.hero==='iskra'?0xffb65a:0xffe6b2;
   if(age<180&&!isDot&&(event.absorbed??0)>0){g.lineStyle(3,0x9cdeff,(1-age/180)*.85);g.strokeEllipse(b.x,b.y-bodyHeight*.75,34,48);}
   const pulse=source.hero==='ruta'&&event.delivery==='attack'&&!isHeal;
   const growth=source.hero==='ruta'&&isHeal;
   if(pulse&&age<370){
    // A projectile bursts where it landed, even if the victim steps away.
    if(!impacts.has(impactKey))impacts.set(impactKey,{...impact,time:event.time});
    const release=events.find(other=>other.kind==='release'&&other.actor===event.actor&&
     other.target===event.target&&other.time+(other.duration??0)===event.time);
    magic.burst(impact,b.size??bodyHeightFallback,age,release?sources.get(release):undefined);
   }
   if(growth)healing.heal(b,b.size??bodyHeightFallback,age,actionKind(event)==='skill');
   if(age<180&&!isDot&&!pulse&&!growth){
    const strength=1-age/180;
    g.fillStyle(color,strength*.55);g.fillCircle(impact.x,impact.y,4+age*.012);
    g.lineStyle(2,color,strength);g.strokeCircle(impact.x,impact.y,8+age*.12);
   }
   if(isHeal&&!growth){
    if(heroAction(source.hero,actionKind(event))?.delivery==='beam'){g.lineStyle(2,0x85ffc4,(1-progress)*.4);g.lineBetween(a.x,a.y-bodyHeight*.93,b.x,b.y-bodyHeight*.93);}
    for(let i=0;i<4;i++){
     const x=b.x+Math.sin(i*2.2)*24,y=b.y-25-progress*85-i*9;
     g.lineStyle(2,0xaaffd3,1-progress);g.lineBetween(x-3,y,x+3,y);g.lineBetween(x,y-3,x,y+3);
    }
   }else if(!isHeal&&!isDot&&heroAction(source.hero,actionKind(event))?.delivery==='melee'&&age<180){
    const contact=anchors[source.id]?.contact,tip=anchors[source.id]?.tip;
    if(contact){g.lineStyle(source.hero==='iskra'?4:2,color,(1-age/180)*.65);if(contact.path){for(let i=1;i<contact.path.length;i++)g.lineBetween(contact.path[i-1].x,contact.path[i-1].y,contact.path[i].x,contact.path[i].y);}else g.lineBetween(contact.from.x,contact.from.y,contact.to.x,contact.to.y);}
    else if(tip){g.lineStyle(2,color,(1-age/180)*.65);g.lineBetween(tip.x-12*(source.side?-1:1),tip.y,tip.x,tip.y);}
   }
   if(!isDot&&!pulse&&!growth)for(let i=0;i<(event.delivery==='skill'?5:3);i++){
    const angle=i*1.9+event.time*.01,x=impact.x+Math.cos(angle)*progress*45,y=impact.y+Math.sin(angle)*progress*35+progress*progress*20;
    g.fillStyle(color,1-progress);g.fillCircle(x,y,Math.max(1,3*(1-progress)));
   }
   if(isNew){
    if(canPlay&&event.kind==='damage')audio.play(isBlocked?'shield':isDot?'magic':source.hero==='bastion'?(event.delivery==='attack'?(['steelCut','steelReturn','steelChop','steelThrust'] as const)[bastionMotion(history,source.id,event.time).variant]:'shieldBash'):source.hero==='iskra'?'fire':source.hero==='orion'?'spearThrust':source.hero==='selena'?'dagger':heroAction(source.hero,actionKind(event))?.delivery==='melee'?'sword':'magic');
   }
  }
  const reserved=[...occupied,...labels.map(label=>label.text.getBounds())];
  for(const number of combatNumbers(active.filter(event=>event.time>previous))){
   const target=units.find(unit=>unit.id===number.target);if(!target)continue;
   const b=position(target),bodyHeight=(b.size??bodyHeightFallback)*.50,lane=lanes.get(target.id)??0;lanes.set(target.id,(lane+1)%3);
   const isBlocked=number.kind==='blocked',isHeal=number.kind==='heal',isDot=number.kind==='poison';
   const value=isBlocked?`⬡ ${Math.round(number.amount)}`:`${isHeal?'+':''}${Math.round(number.amount)}`,fontSize=isBlocked?12:number.amount>target.maxHp*.12?21:14;
   const recent=labels.findLast(label=>label.target===number.target&&label.kind===number.kind&&time-label.start<200);
   if(recent){recent.amount+=number.amount;recent.text.setText(`${isBlocked?'⬡ ':isHeal?'+':''}${Math.round(recent.amount)}`);continue;}
   const text=scene.add.text(0,0,value,{fontFamily:gameTypography.interface,fontSize:`${fontSize}px`,fontStyle:'bold',color:isHeal?'#a6ffd2':isBlocked?'#a3e6ff':isDot?'#c5e69c':'#fff0d0',stroke:'#101a29',strokeThickness:4}).setOrigin(.5);
   const point=placeCombatNumber(b.x+(lane-1)*12,b.y-bodyHeight*.6,text.width,text.height,{x:8,y:16,width:width-16,height:height-28},reserved);
   text.setPosition(point.x,point.y);reserved.push(text.getBounds());
   numbers.add(text);labels.push({text,start:time,x:point.x,y:point.y,target:number.target,kind:number.kind,amount:number.amount});
   if(labels.length>12)labels.shift()!.text.destroy();
  }
  const liveOccupied=[...occupied];
  for(let index=labels.length-1;index>=0;index--){
   const label=labels[index],progress=(time-label.start)/700;
   if(progress>=1){label.text.destroy();labels.splice(index,1);continue;}
   const free=placeCombatNumber(label.x,label.y-progress*24,label.text.width,label.text.height,{x:8,y:16,width:width-16,height:height-28},liveOccupied);
   label.text.setPosition(free.x,free.y).setAlpha(1-clamp((progress-.5)*2));liveOccupied.push(label.text.getBounds());
  }
  banner.setAlpha(1-clamp((time-bannerTime-700)/350));
  previous=time;hasRendered=true;
 }
 function saveSources(){return {casts:sources.save(),impacts:[...impacts].map(([key,point])=>[key,{...point}] as const)};}
 function restoreSources(saved:ReturnType<typeof saveSources>,project:(point:{x:number;y:number})=>{x:number;y:number}){sources.restore(saved.casts,project);for(const [key,point] of saved.impacts)impacts.set(key,{...project(point),time:point.time});}
 return {draw,announce,saveSources,restoreSources,sources:sources.save,setVisible:(visible:boolean)=>{graphics.setVisible(visible);magic.setVisible(visible);healing.setVisible(visible);ground.setVisible(visible);numbers.setVisible(visible);banner.setVisible(visible);},visible:()=>graphics.visible||numbers.visible||banner.visible,dispose:()=>{magic.dispose();healing.dispose();ground.destroy();graphics.destroy();numbers.destroy(true);banner.destroy();}};
}
