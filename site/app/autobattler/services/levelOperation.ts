import {gameRequest,GameRequestError,type GameResponse} from './client';
type PendingLevel={action:'level';hero:string;operationId:string};
const key=(owner:string)=>`heroes-pending-level:${owner}`;
function read(owner:string):PendingLevel|undefined{
 try{const value=JSON.parse(localStorage.getItem(key(owner))??'null');
  if(value?.action==='level'&&typeof value.hero==='string'&&typeof value.operationId==='string')return value;
 }catch{localStorage.removeItem(key(owner));}
}
async function perform(owner:string,pending:PendingLevel){
 try{const result=await gameRequest(pending);localStorage.removeItem(key(owner));return result;}
 catch(error){if(error instanceof GameRequestError&&!error.isOutcomeUnknown)localStorage.removeItem(key(owner));throw error;}
}
export async function restoreLevelOperation(data:GameResponse){
 const pending=data.playerId?read(data.playerId):undefined;
 return pending?perform(data.playerId!,pending):data;
}
export async function requestLevel(owner:string,hero:string){
 const pending=read(owner);
 if(pending&&pending.hero!==hero)throw new Error('Сначала обновите данные: ожидается подтверждение предыдущего повышения');
 const operation=pending??{action:'level',hero,operationId:crypto.randomUUID()};
 localStorage.setItem(key(owner),JSON.stringify(operation));
 return perform(owner,operation);
}
