'use client';
import {useEffect,useRef,useState} from 'react';
import {createPhaserGame} from '../services/createPhaserGame';
import {createCombatAudio,type CombatAudio} from '../services/combatAudio';
import {bastionReviewModes,bastionReviewDuration} from '../model/bastionReview';
import {createBastionReview} from './createBastionReview';

export function BastionReview(){
 const host=useRef<HTMLDivElement>(null),audio=useRef<CombatAudio|undefined>(undefined);
 const control=useRef({mode:'Ожидание',turnStop:'none' as 'none'|'stun'|'death',position:0,revision:0,isPlaying:true,speed:1,facing:1,distance:260,diagonal:0,walkSpeed:1,isMuted:true,showFeet:false,deathFrom:'Ожидание',showEffects:true,showLabels:true,figureScale:'detail' as 'detail'|'battle',appearance:'color' as 'color'|'gray'|'silhouette'});
 const [volume,setVolume]=useState(1);
 const [settings,setSettings]=useState(control.current),[elapsed,setElapsed]=useState(0);
 function change(patch:Partial<typeof settings>,seek=true){if(seek||patch.isPlaying===false)audio.current?.stop();if(patch.isPlaying===true)void audio.current?.resume();const next={...control.current,...patch};if(seek){next.revision++;next.position=patch.position??0;setElapsed(next.position);}control.current=next;setSettings({...next});}
 useEffect(()=>{
  let disposed=false,game:import('phaser').Game|undefined,observer:ResizeObserver|undefined;
  const sound=createCombatAudio();audio.current=sound;sound.setVolume(Number(localStorage.getItem('ab-audio-volume')??1));
  void Promise.all([import('phaser'),document.fonts.ready]).then(([{default:Phaser}])=>{
   if(disposed||!host.current)return;
   game=createPhaserGame(Phaser,{type:Phaser.CANVAS,parent:host.current,width:host.current.clientWidth,height:360,backgroundColor:'#0b1c32',scene:createBastionReview(Phaser,control,sound,setElapsed),audio:{noAudio:true}});
   observer=new ResizeObserver(()=>{if(game&&host.current)game.scale.resize(Math.max(1,host.current.clientWidth),360);});observer.observe(host.current);
  });
  return()=>{disposed=true;observer?.disconnect();game?.destroy(true);sound.dispose();};
 },[]);
 const inspectionControls=<><button aria-pressed={settings.showEffects} onClick={()=>change({showEffects:!settings.showEffects},false)}>Эффекты {settings.showEffects?'включены':'выключены'}</button><button aria-pressed={settings.showLabels} onClick={()=>change({showLabels:!settings.showLabels},false)}>Подписи {settings.showLabels?'включены':'выключены'}</button><label>Вид фигуры<select aria-label="Вид фигуры" value={settings.appearance} onChange={event=>change({appearance:event.target.value as typeof settings.appearance})}><option value="color">Цвет</option><option value="gray">Серая фигура</option><option value="silhouette">Силуэт</option></select></label><label>Размер<select aria-label="Размер фигуры" value={settings.figureScale} onChange={event=>change({figureScale:event.target.value as typeof settings.figureScale})}><option value="detail">Крупно</option><option value="battle">В бою</option></select></label></>;
 return <section className="ab-bastion-review" aria-label="Приёмка Бастиона"><div className="ab-bastion-modes">{bastionReviewModes.map(mode=><button key={mode} aria-pressed={settings.mode===mode} onClick={()=>change({mode,isPlaying:true})}>{mode}</button>)}{inspectionControls}</div><div className="ab-bastion-canvas" ref={host}/>
 <div className="ab-bastion-controls"><button onClick={()=>change({isPlaying:!settings.isPlaying},false)}>{settings.isPlaying?'Пауза':'Продолжить'}</button><button onClick={()=>change({position:0})}>Сначала</button><button onClick={()=>change({speed:settings.speed===1?.25:settings.speed===.25?2:1},false)}>Скорость ×{settings.speed}</button><button onClick={()=>change({facing:-settings.facing})}>Развернуть</button><button onClick={()=>{void audio.current?.resume();change({isMuted:!settings.isMuted},false);audio.current?.setEnabled(settings.isMuted);}}>Звук {settings.isMuted?'выключен':'включён'}</button><label>Громкость<input aria-label="Громкость Бастиона" type="range" min="0" max="1" step="0.05" value={volume} onChange={event=>{const value=Number(event.target.value);setVolume(value);audio.current?.setVolume(value);localStorage.setItem('ab-audio-volume',String(value));}}/></label><button aria-pressed={settings.showFeet} onClick={()=>change({showFeet:!settings.showFeet},false)}>Опора стоп</button>
 <label>Дистанция<select aria-label="Дистанция цели" value={settings.distance} onChange={event=>change({distance:Number(event.target.value)})}><option value={200}>Близко</option><option value={260}>Обычно</option><option value={320}>Далеко</option></select></label><label>Направление<select aria-label="Направление движения и цели" value={settings.diagonal} onChange={event=>change({diagonal:Number(event.target.value)})}><option value={0}>Прямо</option><option value={-1}>Выше</option><option value={1}>Ниже</option></select></label>
 {settings.mode==='Ходьба'&&<label>Шаг<select aria-label="Темп ходьбы" value={settings.walkSpeed} onChange={event=>change({walkSpeed:Number(event.target.value)})}><option value={.6}>Медленно</option><option value={1}>Обычно</option><option value={1.5}>Быстро</option></select></label>}
 {settings.mode==='Разворот'&&<label>Прерывание<select aria-label="Прерывание поворота" value={settings.turnStop} onChange={event=>change({turnStop:event.target.value as typeof settings.turnStop})}><option value="none">Без прерывания</option><option value="stun">Оглушение</option><option value="death">Смерть</option></select></label>}
 {settings.mode==='Смерть'&&<label>Из действия<select aria-label="Действие перед смертью" value={settings.deathFrom} onChange={event=>change({deathFrom:event.target.value})}>{['Ожидание','Ходьба','Атака 1','Атака 2','Атака 3','Атака 4','Навык','Ультимейт'].map(mode=><option key={mode}>{mode}</option>)}</select></label>}</div>
 <div className="ab-bastion-scrub"><button onClick={()=>change({position:Math.max(0,elapsed-16),isPlaying:false})}>Кадр ←</button><input aria-label="Кадр Бастиона" type="range" min={0} max={bastionReviewDuration(settings.mode)} step={10} value={Math.min(elapsed,bastionReviewDuration(settings.mode))} onChange={event=>change({position:Number(event.target.value),isPlaying:false})}/><button onClick={()=>change({position:elapsed+16,isPlaying:false})}>Кадр →</button><output>{Math.round(elapsed)} мс</output></div>
 </section>;
}
