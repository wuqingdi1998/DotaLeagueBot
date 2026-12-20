import {useEffect,useRef,useState} from 'react';
import {createCombatAudio,type CombatAudio} from '../services/combatAudio';
import {summonTiming} from '../model/summonSequence';
import type {Rarity} from '@/lib/autobattler/catalog';
export function useSummonAudio(phase:string,rarity:Rarity|undefined,revealed:number){
 const audio=useRef<CombatAudio|undefined>(undefined),[isMuted,setMuted]=useState(false);
 useEffect(()=>{
  const sound=createCombatAudio();audio.current=sound;
  sound.setVolume(Number(localStorage.getItem('ab-audio-volume')??1));
  const timer=setTimeout(()=>setMuted(localStorage.getItem('ab-combat-muted')==='true'),0);
  const visibility=()=>{if(document.hidden)sound.stop();};document.addEventListener('visibilitychange',visibility);
  return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',visibility);sound.dispose();};
 },[]);
 useEffect(()=>{audio.current?.setEnabled(!isMuted);},[isMuted]);
 useEffect(()=>{
  if(phase!=='opening'||!rarity)return;
  audio.current?.play(rarity==='Legendary'?'boss':rarity==='Epic'?'ultimate':'magic');
  const timer=setTimeout(()=>{if(!document.hidden)audio.current?.play(rarity==='Legendary'?'ultimate':rarity==='Epic'?'heal':'shield');},summonTiming[rarity]*.65);
  return()=>{clearTimeout(timer);audio.current?.stop();};
 },[phase,rarity,revealed]);
 return {isMuted,unlock:()=>audio.current?.resume(),toggle:()=>{setMuted(!isMuted);localStorage.setItem('ab-combat-muted',String(!isMuted));if(isMuted)void audio.current?.resume();}};
}
