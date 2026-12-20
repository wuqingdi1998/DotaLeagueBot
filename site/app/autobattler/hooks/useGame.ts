'use client';
import {useEffect,useState,useRef} from 'react';
import {gameRequest,type GameResponse} from '../services/client';
import {requestLevel,restoreLevelOperation} from '../services/levelOperation';
export function useGame(){
 const [data,setData]=useState<GameResponse>(),[error,setError]=useState(''),[isBusy,setBusy]=useState(false);
 const active=useRef(false);
 useEffect(()=>{
  let isActive=true;active.current=true;
  gameRequest().then(restoreLevelOperation).then(value=>{if(isActive)setData(value);}).catch(error=>{if(isActive)setError(error.message);}).finally(()=>{active.current=false;});
  return()=>{isActive=false;};
 },[]);
 async function act(input?:Record<string,unknown>){
  if(active.current)return;active.current=true;setBusy(true);setError('');
  try{
   const next=!input?await gameRequest().then(restoreLevelOperation):input.action==='level'&&data?.playerId&&typeof input.hero==='string'?
    await requestLevel(data.playerId,input.hero):await gameRequest(input);
   setData(previous=>({...previous,...next}));return next;
  }catch(error){setError(error instanceof Error?error.message:'Ошибка запроса');if(input?.action==='summon')throw error;}
  finally{active.current=false;setBusy(false);}
 }
 return {data,error,isBusy,act};
}
