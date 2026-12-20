'use client';
import {createPhaserGame} from '../services/createPhaserGame';
import {combatAtlases} from '../model/combatAtlases';
import {arenaSize} from '../model/arenaSizing';
import {BattleRoster} from './BattleRoster';
import { useCallback,useEffect,useRef,useState } from 'react';
import type { Battle,Unit } from '@/lib/autobattler/simulation';
import {createArena,type BattleProgress} from './createArena';
import {createCombatAudio,type CombatAudio} from '../services/combatAudio';
export default function BattleScene({battle,onFinish,onReplay,onExit,inspection=false}:{battle:Battle;onFinish:()=>void;onReplay?:()=>void;onExit?:()=>void;inspection?:boolean}){
  const host=useRef<HTMLDivElement>(null);const control=useRef<import('./createArena').CombatControl>({isPaused:false,speed:1,isMuted:false});
  const audio=useRef<CombatAudio|undefined>(undefined);
  const [snapshot,setSnapshot]=useState<{units:Unit[];time:number;focused?:string}>({units:battle.frames[0].units,time:0});
  const updateSnapshot=useCallback((units:Unit[],time:number,focused?:string)=>setSnapshot({units,time,focused}),[]);
  const [isMuted,setMuted]=useState(false);const [volume,setVolume]=useState(1);
  const [showEffects,setEffects]=useState(true),[appearance,setAppearance]=useState<'color'|'gray'|'silhouette'>('color');
  const [progress,setProgress]=useState<BattleProgress>({wave:1,count:battle.waves?3:1,phase:'entry'});
  const [isPaused,setPaused]=useState(false);const [speed,setSpeed]=useState(1);const [error,setError]=useState('');
  useEffect(()=>{Object.assign(control.current,{isPaused,speed,isMuted,showEffects,showLabels:showEffects,appearance});},[isPaused,speed,isMuted,showEffects,appearance]);
  useEffect(()=>{const timer=setTimeout(()=>(setMuted(localStorage.getItem('ab-combat-muted')==='true'),setVolume(Number(localStorage.getItem('ab-audio-volume')??1))),0);return()=>clearTimeout(timer);},[]);
  useEffect(()=>{
    let isDisposed=false;let game:import('phaser').Game|undefined;let observer:ResizeObserver|undefined;
    Promise.all([import('phaser'),document.fonts.ready]).then(([{default:Phaser}])=>{
      if(isDisposed||!host.current)return;
      audio.current=createCombatAudio();audio.current.setVolume(Number(localStorage.getItem('ab-audio-volume')??1));
      const Arena=createArena(Phaser,battle,control,onFinish,audio.current,setProgress,updateSnapshot);
      const {width,height}=arenaSize(host.current.clientWidth,host.current.clientHeight);
      game=createPhaserGame(Phaser,{type:battle.units.every(unit=>unit.hero in combatAtlases)?Phaser.CANVAS:Phaser.AUTO,parent:host.current,width,height,backgroundColor:'#101e34',fps:{smoothStep:false},
        scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:Arena,audio:{noAudio:true},render:{antialias:true}});
      observer=new ResizeObserver(()=>{if(!game||!host.current)return;const next=arenaSize(host.current.clientWidth,host.current.clientHeight);if(next.width!==game.scale.width||next.height!==game.scale.height)game.scale.resize(next.width,next.height);});observer.observe(host.current);
    }).catch(()=>setError('Не удалось загрузить арену. Обновите страницу.'));
    return()=>{isDisposed=true;observer?.disconnect();game?.destroy(true);audio.current?.dispose();};
  },[battle,onFinish,updateSnapshot]);
  useEffect(()=>{const keyboard=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();setPaused(value=>!value);}};window.addEventListener('keydown',keyboard);return()=>window.removeEventListener('keydown',keyboard);},[]);
  return <section className="ab-battle-player">
  <div ref={host} className="ab-arena" data-battle-wave={progress.wave} data-battle-phase={progress.phase}/>
  <div className="ab-battle-hud"><div className="ab-battle-clock"><time>{Math.floor(snapshot.time/60000)}:{String(Math.floor(snapshot.time/1000)%60).padStart(2,'0')}</time><span aria-label={`Волна ${progress.wave} из ${progress.count}`}>{progress.wave}/{progress.count}</span></div><div className="ab-battle-actions"><button className="ab-speed-button" aria-label={`Скорость ×${speed}`} title="Скорость боя" onClick={()=>setSpeed(speed===1?2:1)}>×{speed}</button><button aria-label={isPaused?'Продолжить':'Пауза'} title={isPaused?'Продолжить':'Пауза'} onClick={()=>{setPaused(!isPaused);if(isPaused)void audio.current?.resume();}}>{isPaused?'▶':'Ⅱ'}</button></div></div>
  <div className="ab-battle-dock"><BattleRoster units={snapshot.units} time={snapshot.time} events={battle.events} focused={snapshot.focused} onFocusUnit={id=>{control.current.focusedUnit=id;}}/></div>
  {isPaused&&<div className="ab-pause-backdrop"><section className="ab-pause-menu" role="dialog" aria-modal="false" aria-label="Пауза боя"><small>СРАЖЕНИЕ ПРИОСТАНОВЛЕНО</small><h2>Пауза</h2><p>Волна {progress.wave}/{progress.count} · Esc — продолжить</p><button aria-pressed={!isMuted} onClick={()=>{setMuted(!isMuted);localStorage.setItem('ab-combat-muted',String(!isMuted));if(isMuted)void audio.current?.resume();}}>{isMuted?'Звук выключен':'Звук включён'}</button><label className="ab-volume-control">Громкость <input aria-label="Громкость" type="range" min="0" max="1" step="0.05" value={volume} onChange={event=>{const next=Number(event.target.value);setVolume(next);audio.current?.setVolume(next);localStorage.setItem('ab-audio-volume',String(next));}}/></label>{inspection&&<><label>Темп просмотра<select aria-label="Темп просмотра боя" value={speed} onChange={event=>setSpeed(Number(event.target.value))}><option value="0.25">Замедленно ×0.25</option><option value="1">Обычно ×1</option><option value="2">Ускоренно ×2</option></select></label><button aria-pressed={showEffects} onClick={()=>setEffects(!showEffects)}>Эффекты и полосы {showEffects?'включены':'выключены'}</button><label>Вид фигур<select aria-label="Вид фигур боя" value={appearance} onChange={event=>setAppearance(event.target.value as typeof appearance)}><option value="color">Цвет</option><option value="gray">Серые фигуры</option><option value="silhouette">Силуэты</option></select></label></>}{onReplay&&<button onClick={onReplay}>Начать запись заново</button>}{onExit&&<button aria-label="Кампания" onClick={onExit}>Выйти к кампании</button>}<button className="ab-primary" onClick={()=>{setPaused(false);void audio.current?.resume();}}>Вернуться в бой</button></section></div>}
  {error&&<p role="alert">{error}</p>}</section>;
}
