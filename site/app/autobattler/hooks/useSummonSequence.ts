'use client';
import {useEffect,useRef,useState,useCallback} from 'react';
import {GameRequestError} from '../services/client';
import {heroById} from '@/lib/autobattler/catalog';
import type {GameResponse} from '../services/client';
import {pendingKey,readPendingSummon,summonTiming,summonChargeTiming,type PendingSummon,type ShardColor} from '../model/summonSequence';

type Phase='idle'|'request'|'charge'|'opening'|'results'|'error';
export function useSummonSequence(data:GameResponse,onSummon:(input:Record<string,unknown>)=>Promise<GameResponse|undefined>,onLockChange:(value:boolean)=>void){
 const [phase,setPhase]=useState<Phase>('idle');
 const [isRejected,setRejected]=useState(false);
 const [shard,setShard]=useState<ShardColor>('blue');
 const [results,setResults]=useState<string[]>([]);
 const [revealed,setRevealed]=useState(0);
 const operation=useRef<PendingSummon|undefined>(undefined);
 const requestSummon=useCallback(async(pending:PendingSummon)=>{
  setRejected(false);setPhase('request');
  try{
   const result=await onSummon({action:'summon',count:pending.count,operationId:pending.id,shard:pending.shard??'blue'});
   if(result?.summoned?.length){setResults(result.summoned);setRevealed(0);setPhase('charge');}else setPhase('error');
  }catch(error){setRejected(error instanceof GameRequestError&&!error.isOutcomeUnknown);setPhase('error');}
 },[onSummon]);
 const current=results[revealed];
 const rarity=current?heroById[current].rarity:undefined;
 const isBatch=results.length>1;
 useEffect(()=>{
  if(!data.history||operation.current)return;
  const saved=readPendingSummon();if(!saved||(saved.owner!==undefined&&saved.owner!==data.playerId))return;
  const restored=data.history.find(entry=>entry.operation_id===saved.id)?.result.summoned;
  if(!restored?.length){
   if(saved.owner!==data.playerId||![1,10].includes(saved.count??0))return;
   const timer=setTimeout(()=>{operation.current=saved;setShard(saved.shard??'blue');void requestSummon(saved);},0);
   return()=>clearTimeout(timer);
  }
  const count=Math.max(0,Math.min(restored.length,Math.floor(saved.revealed??restored.length)));
  const timer=setTimeout(()=>{
   operation.current=saved;
   setShard(saved.shard==='gold'?'gold':'blue');
   setResults(restored);setRevealed(count);setPhase(count===restored.length?'results':'opening');
  },0);
  return ()=>clearTimeout(timer);
 },[data.history,data.playerId,requestSummon]);
 useEffect(()=>{onLockChange(phase!=='idle');},[phase,onLockChange]);
 useEffect(()=>{
  if(!operation.current||!results.length)return;
  localStorage.setItem(pendingKey,JSON.stringify({...operation.current,revealed}));
 },[results,revealed]);
 useEffect(()=>{
  if(phase==='charge'){
   const timer=setTimeout(()=>setPhase('opening'),isBatch?summonChargeTiming.batch:summonChargeTiming.single);
   return ()=>clearTimeout(timer);
  }
  if(phase==='opening'&&rarity){
   const timer=setTimeout(()=>{
    setRevealed(revealed+1);
    if(revealed+1===results.length)setPhase('results');
   },summonTiming[rarity]);
   return ()=>clearTimeout(timer);
  }
 },[phase,rarity,revealed,results.length,isBatch]);
 async function start(count:number){
  if(phase!=='idle'||operation.current)return;
  const pending:PendingSummon={id:crypto.randomUUID(),started:Date.now(),shard,revealed:0,count,owner:data.playerId};
  operation.current=pending;localStorage.setItem(pendingKey,JSON.stringify(pending));
  setResults([]);setRevealed(0);setPhase('request');
  await requestSummon(pending);
 }
 function skip(){
  if(!results.length||phase==='results')return;
  setRevealed(results.length);setPhase('results');
 }
 async function retry(){
  const pending=operation.current;if(!pending?.count||phase!=='error')return;
  await requestSummon(pending);
 }
 function finish(){
  if(phase==='error'&&!isRejected)return;
  operation.current=undefined;localStorage.removeItem(pendingKey);
  setResults([]);setRevealed(0);setPhase('idle');
 }
 return {phase,shard,setShard,results,revealed,rarity,isBatch,start,skip,finish,retry,isRejected};
}
