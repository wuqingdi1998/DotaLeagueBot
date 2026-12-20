'use client';
import {createPhaserGame} from '../services/createPhaserGame';
import {useEffect,useRef,useState} from 'react';
import {createMotionReview,type MotionReviewControl} from './createMotionReview';
const phases=['Ожидание','Ходьба','Разворот','Базовая атака','Ультимейт','Попадание','Смерть'];
export function HeroMotionReview(){
 const host=useRef<HTMLDivElement>(null),control=useRef<MotionReviewControl>({phase:phases[0],time:0,epoch:0,isPlaying:true,facing:1,showLabels:false});
 const [appearance,setAppearance]=useState<'color'|'gray'|'silhouette'>('color'),[showLabels,setLabels]=useState(false);
 const [isMirrored,setMirrored]=useState(false);
 const [phase,setPhase]=useState(phases[0]),[elapsed,setElapsed]=useState(0),[isPlaying,setPlaying]=useState(true);
 function select(next:string){setPhase(next);setElapsed(0);setPlaying(true);control.current={...control.current,phase:next,time:0,epoch:performance.now(),isPlaying:true};}
 useEffect(()=>{
  let isDisposed=false,game:import('phaser').Game|undefined,observer:ResizeObserver|undefined;
  void Promise.all([import('phaser'),document.fonts.ready]).then(([{default:Phaser}])=>{
   if(isDisposed||!host.current)return;
   const Review=createMotionReview(Phaser,control,setElapsed);
   game=createPhaserGame(Phaser,{type:Phaser.CANVAS,parent:host.current,width:host.current.clientWidth,height:Math.max(340,host.current.clientHeight),backgroundColor:'#0b1c32',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:Review,audio:{noAudio:true}});
   observer=new ResizeObserver(()=>{if(game&&host.current)game.scale.resize(Math.max(1,host.current.clientWidth),Math.max(340,host.current.clientHeight));});observer.observe(host.current);
  });
  return()=>{isDisposed=true;observer?.disconnect();game?.destroy(true);};
 },[]);
 return <section className="ab-motion-review" aria-label="Движения пяти героев"><div className="ab-toolbar">{phases.map(name=><button key={name} aria-pressed={phase===name} onClick={()=>select(name)}>{name}</button>)}</div>
 <div ref={host} className="ab-motion-canvas"/>
 <div className="ab-motion-controls"><label>Вид пятёрки <select aria-label="Вид пятёрки" value={appearance} onChange={event=>{const next=event.target.value as typeof appearance;setAppearance(next);control.current.appearance=next;}}><option value="color">Цвет</option><option value="gray">Серый</option><option value="silhouette">Силуэты</option></select></label><label><input type="checkbox" checked={showLabels} onChange={event=>{setLabels(event.target.checked);control.current.showLabels=event.target.checked;}}/>Показывать имена</label><button aria-pressed={isMirrored} onClick={()=>{const next=!isMirrored;setMirrored(next);control.current.facing=next?-1:1;}}>Лицом влево</button><button onClick={()=>{const next=!isPlaying;control.current={...control.current,phase,time:elapsed,epoch:performance.now(),isPlaying:next};setPlaying(next);}}>{isPlaying?'Остановить':'Воспроизвести'}</button><button onClick={()=>select(phase)}>Повторить</button><label>Положение анимации <input aria-label="Положение анимации" type="range" min="0" max="3000" step="25" value={elapsed} onChange={event=>{const time=Number(event.target.value);setElapsed(time);setPlaying(false);control.current={...control.current,phase,time,epoch:performance.now(),isPlaying:false};}}/></label><span>{Math.round(elapsed)} мс</span></div>
 </section>;
}
