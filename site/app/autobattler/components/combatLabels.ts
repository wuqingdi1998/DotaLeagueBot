import type Phaser from 'phaser';
import {placeCombatNumber} from '../model/combatNumbers';
import type {CombatActor} from './combatActors';

export function layoutCombatLabels(actors:CombatActor[],graphics:Phaser.GameObjects.Graphics,width:number,height:number){
 const alive=actors.filter(actor=>actor.label.visible);
 const occupied=actors.filter(actor=>actor.deathTime<0).flatMap(actor=>{const tip=actor.tip?.();return [{x:actor.root.x-actor.size*.29,y:actor.root.y-actor.size*.97,width:actor.size*.58,height:actor.size*.52},...(actor.side===1?[{x:actor.root.x-actor.size*.26,y:actor.root.y-actor.size*.96-14,width:actor.size*.52,height:16}]:[]),...(tip?[{x:tip.x-actor.size*.10,y:tip.y-actor.size*.08,width:actor.size*.20,height:actor.size*.16}]:[])];});
 for(const actor of [...alive].sort((a,b)=>a.root.y-b.root.y)){
  const bounds=actor.label.getBounds(),position=placeCombatNumber(actor.label.x,actor.label.y,bounds.width,bounds.height,{x:4,y:8,width:width-8,height:height-16},occupied);
  actor.label.setPosition(position.x,position.y);occupied.push(actor.label.getBounds());
  if(Math.hypot(position.x-actor.root.x,position.y-actor.root.y-12)>12){graphics.lineStyle(1,0xabc6d2,.45);graphics.lineBetween(actor.root.x,actor.root.y+3,position.x,position.y-bounds.height/2);}
 }
 return occupied;
}
