import type {Unit,Battle} from '@/lib/autobattler/simulation';
import {heroById} from '@/lib/autobattler/catalog';
import {visibleBattleEffects} from '@/lib/autobattler/battleEffects';
import {actionReadiness} from '../model/actionReadiness';
import {HeroPortrait} from './HeroCard';

const statusNames={shield:'Щит поглощает урон',haste:'Ускорение атак',stun:'Оглушение: действия недоступны',poison:'Яд: периодический урон',weaken:'Ослабление атаки'};
export function BattleRoster({units,time,events,focused,onFocusUnit}:{units:Unit[];time:number;events:Battle['events'];focused?:string;onFocusUnit?:(id?:string)=>void}){
 return <div className="ab-battle-roster is-allied" aria-label="Состояние отряда">{units.filter(unit=>unit.side===0).map(unit=>{
  const hero=heroById[unit.hero],isDead=unit.hp<=0,isCasting=events.some(event=>event.actor===unit.id&&event.kind==='skill'&&event.time<=time&&event.time>time-650),isReady=(unit.energy>=100||isCasting)&&!isDead,effects=isDead?[]:visibleBattleEffects(unit,time),action=actionReadiness(unit,time,events);
  return <article key={unit.id} className={`ab-battle-member ${isDead?'is-dead':''} ${isReady?'is-ready':''} ${isCasting?'is-casting':''} ${focused===unit.id?'is-focused':''}`} tabIndex={0} onMouseEnter={()=>onFocusUnit?.(unit.id)} onMouseLeave={()=>onFocusUnit?.()} onFocus={()=>onFocusUnit?.(unit.id)} onBlur={()=>onFocusUnit?.()} data-side="0" data-unit={unit.id} data-health={Math.round(unit.hp)} data-energy={Math.round(unit.energy)} title={`${hero.name}: ${Math.round(unit.hp)} / ${unit.maxHp} здоровья; энергия ${Math.round(unit.energy)}%; ${action.label}`}>
   <div className="ab-member-statuses">{effects.map(effect=><span key={effect.id} tabIndex={0} className={effect.isBuff?"is-buff":"is-debuff"} title={`${statusNames[effect.id]} · ${Math.ceil((unit[effect.until]-time)/1000)} с`}>{effect.icon}<small>{Math.ceil((unit[effect.until]-time)/1000)}</small></span>)}</div>
   <div className="ab-battle-member-portrait"><HeroPortrait hero={hero} headshot/>{isDead&&<span>Погиб</span>}</div>
   <div className="ab-battle-member-info">
   <div className="ab-member-health" role="meter" aria-label={`${hero.name}: здоровье`} aria-valuemin={0} aria-valuemax={unit.maxHp} aria-valuenow={Math.round(unit.hp)}><i style={{width:`${Math.max(0,unit.hp/unit.maxHp*100)}%`}}/><b>{Math.round(unit.hp)} / {unit.maxHp}</b>{unit.shield>0&&<em title={`Щит: ${Math.round(unit.shield)}`} style={{width:`${Math.min(100,unit.shield/unit.maxHp*100)}%`}}/>}</div>
   <div className="ab-member-energy" role="meter" aria-label={`${hero.name}: энергия`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(unit.energy)}><i style={{width:`${unit.energy}%`}}/><span>✦ {Math.round(unit.energy)}%</span></div>
   </div>
  </article>;
 })}</div>;
}
