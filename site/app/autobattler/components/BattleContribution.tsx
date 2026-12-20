import type {Battle} from '@/lib/autobattler/simulation';
import {heroById} from '@/lib/autobattler/catalog';
import {HeroPortrait} from './HeroCard';

export function BattleContribution({battle}:{battle:Battle}){
 const units=battle.frames.at(-1)?.units.filter(unit=>unit.side===0)??[],maxDamage=Math.max(1,...units.map(unit=>unit.damage));
 return <div className="ab-battle-contribution" aria-label="Вклад героев"><div className="ab-contribution-heading"><span>Герой</span><span>Урон</span><span>Получено</span><span>Лечение</span></div>{units.map(unit=><div key={unit.id} className="ab-contribution-row"><span><HeroPortrait hero={heroById[unit.hero]} headshot/>{heroById[unit.hero].name}</span><span><i style={{width:`${unit.damage/maxDamage*100}%`}}/>{Math.round(unit.damage).toLocaleString('ru-RU')}</span><span>{Math.round(unit.received).toLocaleString('ru-RU')}</span><span>{Math.round(unit.healing).toLocaleString('ru-RU')}</span></div>)}</div>;
}
