'use client';
import {BastionReview} from '../components/BastionReview';
import {AuthoredHeroReview} from '../components/AuthoredHeroReview';
import {HeroMotionReview} from '../components/HeroMotionReview';
import {HeroArtReview} from '../components/HeroArtReview';
import {useState} from 'react';
import {heroes,rules,heroById} from '@/lib/autobattler/catalog';
import type {Profile} from '@/lib/autobattler/progression';
import type {GameResponse} from '../services/client';
import type {Battle} from '@/lib/autobattler/simulation';
import {combatShowcase,poisonShowcase,defeatShowcase,balancedShowcase,crowdedShowcase,duelShowcase,lastEnemyShowcase} from '../model/combatShowcase';
const pages=['Ресурсы','Герои','Кампания','Бои','Журнал','История','Образы','Движения','Бастион','Искра','Рута','Орион','Селена','Сброс'];
export default function DeveloperPanel({profile,act,data,onReplay,onPreview}:{profile:Profile;act:(input:Record<string,unknown>)=>void;data?:GameResponse;onReplay?:(entry:NonNullable<GameResponse['history']>[number])=>void;onPreview?:(battle:Battle)=>void}){
 const [page,setPage]=useState('Ресурсы');const [value,setValue]=useState(10);const [hero,setHero]=useState(heroes[0].id);const [confirmation,setConfirmation]=useState('');const [index,setIndex]=useState(0);const [enemies,setEnemies]=useState(heroes.slice(0,5).map(hero=>hero.id));
 const send=(command:string)=>act({action:'admin',command,value,hero,confirmation});
 const history=data?.history?.filter(entry=>entry.result.battle)??[];const events=data?.battle?.events??[];
 return <section className="ab-developer-panel"><h2>Лаборатория владельца</h2><nav className="ab-admin-tabs">{pages.map(name=><button key={name} aria-pressed={page===name} onClick={()=>{setPage(name);setIndex(0);}}>{name}</button>)}</nav><div className="ab-admin-page">
 {['Ресурсы','Герои','Кампания'].includes(page)&&<label>Количество / этап <input type="number" value={value} onChange={event=>setValue(Number(event.target.value))}/></label>}
 {page==='Ресурсы'&&<><div className="ab-toolbar">{[1,10,100].map(amount=><button key={amount} onClick={()=>act({action:'admin',command:'tickets',value:amount})}>+{amount}</button>)}<button onClick={()=>send('tickets')}>Начислить количество</button><button onClick={()=>send('zero')}>Обнулить синие осколки</button><button onClick={()=>send('gold')}>Начислить золотые осколки</button></div><p>Синих: {profile.tickets} · Золотых: {profile.goldenShards??0}</p><button onClick={()=>act({action:'statistics'})}>Проверить 100000 призывов</button>{data?.statistics&&<p>{Object.entries(data.statistics.totals).map(([name,count])=>`${name}: ${count}`).join(' · ')}</p>}</>}
 {page==='Герои'&&<><select aria-label="Герой для управления" value={hero} onChange={event=>setHero(event.target.value)}>{heroes.map(hero=><option key={hero.id} value={hero.id}>{hero.name} · {hero.rarity}</option>)}</select><div className="ab-toolbar">{[['hero','Выдать героя'],['all','Выдать всех'],['remove','Удалить героя'],['copies','Установить копии'],['collection','Стартовая коллекция']].map(([command,label])=><button key={command} onClick={()=>send(command)}>{label}</button>)}</div></>}
 {page==='Кампания'&&<div className="ab-toolbar"><button onClick={()=>act({action:'admin',command:'unlock',value:rules.stageCount})}>Открыть все этапы</button>{[['unlock','Открыть до этапа'],['clear','Отметить пройденным'],['campaign','Сбросить кампанию'],['rewards','Сбросить награды']].map(([command,label])=><button key={command} onClick={()=>send(command)}>{label}</button>)}</div>}
 {page==='Бои'&&<><div className="ab-enemy-selects">{enemies.map((id,position)=><select key={position} aria-label={`Противник ${position+1}`} value={id} onChange={event=>setEnemies(enemies.map((old,index)=>index===position?event.target.value:old))}>{heroes.map(hero=><option key={hero.id} value={hero.id}>{hero.name}</option>)}</select>)}</div><div className="ab-toolbar"><button onClick={()=>onPreview?.(duelShowcase())}>Дуэль Бастиона · без наград</button><button onClick={()=>onPreview?.(lastEnemyShowcase())}>Пятеро против последнего · без наград</button><button onClick={()=>onPreview?.(balancedShowcase())}>Равный бой · 3 волны</button><button onClick={()=>onPreview?.(crowdedShowcase())}>Плотный бой · без наград</button><button onClick={()=>onPreview?.(combatShowcase())}>Образец анимаций · 3 волны</button><button onClick={()=>onPreview?.(poisonShowcase())}>Яд Селены · тест без наград</button><button onClick={()=>onPreview?.(defeatShowcase())}>Проверка поражения · без наград</button><button onClick={()=>act({action:'test',stage:1,mirror:true})}>Зеркальный бой</button><button onClick={()=>act({action:'test',stage:1,enemies})}>Тестовый бой</button></div>{history.slice(index,index+2).map(entry=><button key={entry.operation_id} onClick={()=>onReplay?.(entry)}>Повтор записи · {new Date(entry.created_at).toLocaleString('ru-RU')}</button>)}</>}
 {page==='Журнал'&&<><p>Урон / получено / лечение / способности</p>{data?.battle?.units.slice(index,index+1).map(unit=><p key={unit.id}>{heroById[unit.hero].name}: {Math.round(unit.damage)} / {Math.round(unit.received)} / {Math.round(unit.healing)} / {unit.skills}</p>)}{events.slice(index*5,index*5+5).map((event,i)=><p key={i}>{event.time/1000} с · {event.actor} → {event.target} · {event.kind} {event.amount}</p>)}</>}
 {page==='История'&&profile.summons.slice(index*5,index*5+5).map((entry,i)=><p key={i}>{heroById[entry.hero].name} · {new Date(entry.at).toLocaleString('ru-RU')}</p>)}
 {['Бои','Журнал','История'].includes(page)&&<div className="ab-pager"><button disabled={!index} onClick={()=>setIndex(index-1)}>‹</button><span>{index+1}</span><button disabled={page==='Бои'?index+2>=history.length:page==='История'?(index+1)*5>=profile.summons.length:(index+1)*5>=events.length} onClick={()=>setIndex(index+1)}>›</button></div>}
 {page==='Бастион'&&<BastionReview/>}
 {page==='Искра'&&<AuthoredHeroReview/>}
 {page==='Рута'&&<AuthoredHeroReview key="ruta" hero="ruta"/>}
 {page==='Орион'&&<AuthoredHeroReview key="orion" hero="orion"/>}
 {page==='Селена'&&<AuthoredHeroReview key="selena" hero="selena"/>}
 {page==='Движения'&&<HeroMotionReview/>}
 {page==='Образы'&&<HeroArtReview/>}
 {page==='Сброс'&&<><p>Только ваш игровой профиль. Данные платформы сохраняются.</p><label>Для подтверждения введите СБРОСИТЬ<input value={confirmation} onChange={event=>setConfirmation(event.target.value)}/></label><button disabled={confirmation!=='СБРОСИТЬ'} onClick={()=>send('reset')}>Полный сброс моего игрового профиля</button></>}
 </div></section>;
}
