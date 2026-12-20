'use client';
import {stageCamera} from '../model/stageCamera';
import {FormationFloor} from '../components/FormationFloor';
import {boardCell,migrateFormation,formationCellPercent} from '@/lib/autobattler/formationGeometry';
import {Fragment,useEffect,useRef,useState,type CSSProperties} from 'react';
import {heroById,stages,type Hero} from '@/lib/autobattler/catalog';
import {heroStats} from '@/lib/autobattler/abilities';
import type {Profile} from '@/lib/autobattler/progression';
import {assignPosition,type Formation} from '../model/formation';
import {HeroPortrait,roleIcons} from '../components/HeroCard';
import {useFormationDrag} from '../hooks/useFormationDrag';
import HeroGallery from './HeroGallery';
export default function TeamScene({profile,stageId,onSave,onBattle,onInspect}:{profile:Profile;stageId?:number;onInspect:(hero:Hero)=>void;onSave:(team:Formation)=>Promise<unknown>;onBattle:(stage:number)=>void}){
 const field=useRef<HTMLDivElement>(null),[size,setSize]=useState({width:1366,height:400});
 useEffect(()=>{if(!field.current)return;const observer=new ResizeObserver(entries=>{const {width,height}=entries[0].contentRect;setSize({width,height});});observer.observe(field.current);return()=>observer.disconnect();},[]);
 const [team,setTeam]=useState<Formation>(migrateFormation(profile.team));
 const [slot,setSlot]=useState<number|null>(null),[isSaved,setSaved]=useState(false),[isSaving,setSaving]=useState(false);
 const {drag,handlers}=useFormationDrag(team,next=>{setTeam(next);setSaved(false);setSlot(null);},id=>onInspect(heroById[id]));
 const stage=stages.find(item=>item.id===stageId)??stages[0],complete=team.filter(Boolean).length===5;
 const camera=stageCamera(size.width,size.height,stage.chapter);
 const project=(row:number,column:number)=>{const point=camera.worldPoint({x:440+column*60,y:70+row*60});return {x:point.x/size.width*100,y:point.y/size.height*100};};
 const power=(ids:Formation,isEnemy=false)=>Math.round(ids.reduce((sum,id)=>{if(!id)return sum;const stats=heroStats(heroById[id],isEnemy?1:profile.collection[id]?.level??1);return sum+stats.hp/10+stats.attack+stats.defense;},0)*(isEnemy?stage.scale:1));
 async function save(shouldBattle=false){if(!complete||isSaving)return;setSaving(true);try{const result=await onSave(team);if(result){setSaved(true);if(shouldBattle)onBattle(stage.id);}}finally{setSaving(false);}}
 return <section className={`ab-team-scene ${stageId?"ab-team-preparation":""} ${drag?"is-dragging":""}`} {...handlers}>{drag&&<div className="ab-drag-hero" style={{left:drag.x,top:drag.y}}><HeroPortrait hero={heroById[drag.id]} combat/></div>}<header className="ab-team-heading"><div><small>{stageId?`ПОДГОТОВКА · ЭТАП ${stage.id}`:"ВАШ ОТРЯД"}</small><h2>{stageId?stage.name:"Команда"}</h2></div><div className="ab-power"><strong>{power(team)}</strong>{stageId&&<><span>VS</span><strong>{power(stage.team,true)}</strong></>}</div></header>
 <div ref={field} className={`ab-tactics-field ${stageId?"":"ab-team-workshop"}`} style={stageId?{backgroundImage:`linear-gradient(0deg,#07162533,#07162511),url("/autobattler/chapter-${stage.chapter}.webp")`,backgroundSize:`${camera.profile.width*camera.scale}px ${camera.profile.height*camera.scale}px`,backgroundPosition:`${camera.x}px ${camera.y}px`,'--formation-figure':`${camera.figureSize}px`} as CSSProperties:undefined} aria-label="Поле расстановки">
 <FormationFloor project={stageId?project:undefined} isPreparation={!!stageId} selected={drag?.slot??slot} onSelect={index=>{setSlot(slot===index?null:index);setSaved(false);}}/>
 <span className="ab-field-side ab-side-player">ВАШ ОТРЯД</span>{stageId&&<span className="ab-field-side ab-side-enemy">ПРОТИВНИКИ</span>}
 {(stageId?[team,migrateFormation(stage.team)]:[team]).map((side,sideIndex)=>side.map((id,index)=>{
 const cell=boardCell(index,sideIndex),position=stageId?project(cell.row,cell.column):formationCellPercent(index,false,sideIndex),style={'--unit-x':`${position.x}%`,'--unit-y':`${position.y}%`,zIndex:Math.round(position.y)} as CSSProperties;
 const content=id?<HeroPortrait hero={heroById[id]} combat/>:null;
 const label=id?<div className="ab-field-label" data-side={sideIndex} style={{...style,zIndex:200}}><small>{heroById[id].name}</small><span className="ab-unit-level" aria-label={`Уровень ${sideIndex?1:profile.collection[id]?.level??1}`}>{roleIcons[heroById[id].role]} {sideIndex?1:profile.collection[id]?.level??1}</span></div>:null;
 return <Fragment key={`${sideIndex}-${index}`}>{sideIndex?<div style={style} className="ab-field-unit ab-enemy-unit">{content}</div>:<button data-formation-slot={index} data-formation-hero={id??undefined} style={style} className={`ab-field-unit ab-field-slot ${id?'is-occupied':'is-empty'} ${slot===index?'is-selected':''}`} aria-label={`Позиция ${index+1}, ${index<3?'передняя':index<6?'средняя':'задняя'}${id?`, ${heroById[id].name}`:''}`} aria-pressed={slot===index} onClick={()=>{setSlot(slot===index?null:index);setSaved(false);}}>{content}</button>}{label}</Fragment>;
 }))}
 </div>
 <HeroGallery profile={profile} team={team} isOwnedOnly onSelect={hero=>{const position=slot??team.findIndex(id=>!id);if(position<0)return;setTeam(assignPosition(team,position,hero.id));setSlot(null);setSaved(false);}}/>
 <footer className="ab-team-actions"><span role="status">{isSaved?'Состав сохранён':''}</span><button disabled={!complete||isSaving} onClick={()=>void save()}>Сохранить</button>{stageId&&<button className="ab-primary" disabled={!complete||isSaving} onClick={()=>void save(true)}>Начать бой</button>}</footer>
 </section>;
}
