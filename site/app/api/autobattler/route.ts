import {GameRuleError} from '@/lib/autobattler/errors';
import {migrateFormation} from '@/lib/autobattler/formationGeometry';
import { randomInt,randomUUID } from 'node:crypto';
import { gameUser } from '@/lib/autobattler/access';
import { mutateProfile, readProfile, gameHistory } from '@/lib/autobattler/storage';
import { rewardStage, summon, validateTeam, levelUp } from '@/lib/autobattler/progression';
import { stages, heroes, rules } from '@/lib/autobattler/catalog';
import {simulateCampaign} from '@/lib/autobattler/campaign';
import { simulate } from '@/lib/autobattler/simulation';
import { adminChange } from '@/lib/autobattler/admin';
import {summonStatistics} from '@/lib/autobattler/statistics';

const random=()=>randomInt(0,0x100000000)/0x100000000;
function failure(error:unknown){
  if(error instanceof Response)return error;
  const incident=randomUUID().slice(0,8);
  console.error('Heroes request failed',{incident,version:rules.version,kind:error instanceof Error?error.name:'unknown',at:new Date().toISOString()});
  const isRejected=error instanceof GameRuleError;
  return Response.json({error:isRejected?error.message:'Не удалось получить подтверждение сохранения игры',incident,...(!isRejected?{outcomeUnknown:true}:{})},{status:isRejected?400:503});
}
export async function GET(){
  try{const user=await gameUser();return Response.json({playerId:user.discordId,profile:await readProfile(user.discordId),history:await gameHistory(user.discordId),isAdmin:user.isAdmin},{headers:{'Cache-Control':'no-store'}});}catch(error){return failure(error);}
}
export async function POST(request:Request){
  if(request.headers.get('origin') && request.headers.get('origin')!=='https://dev.lsesports.ru' && request.headers.get('origin')!==new URL(request.url).origin)return new Response(null,{status:403});
  try{
    const user=await gameUser(); const input:Record<string,unknown>=await request.json();
    if(typeof input.operationId!=='string'||!/^\w{8}-\w{4}-\w{4}-\w{4}-\w{12}$/.test(input.operationId))throw new GameRuleError('Нужен номер операции');
    if(typeof input.action!=='string'||!['team','summon','battle','level','admin','test','statistics'].includes(input.action))throw new GameRuleError('Неизвестное действие');
    if(['admin','test','statistics'].includes(input.action)&&!user.isAdmin)throw new Response(null,{status:403});
    const action=input.action;
    const result=await mutateProfile(user.discordId,input.operationId,JSON.stringify(input),profile=>{
      let extra:Record<string,unknown>={};
      if(action==='statistics')extra={statistics:summonStatistics()};
      if(action==='team'){validateTeam(profile,input.team);profile.team=migrateFormation(input.team);}
      if(action==='level')levelUp(profile,input.hero);
      if(action==='summon')extra={summoned:summon(profile,Number(input.count),random,undefined,input.shard??"blue")};
      if(action==='admin')adminChange(profile,input);
      if(action==='battle'||action==='test'){
        validateTeam(profile,profile.team);
        const stage=stages.find(stage=>stage.id===input.stage);
        if(!stage||stage.id>profile.unlocked)throw new GameRuleError('Этап ещё не открыт');
        let enemies:(string|null)[]=stage.team;
        if(action==='test'){
          if(input.mirror===true)enemies=profile.team;
          else if(Array.isArray(input.enemies)&&input.enemies.length===5&&input.enemies.every(id=>typeof id==='string'&&heroes.some(hero=>hero.id===id)))enemies=input.enemies;
          else throw new GameRuleError('Выберите пять противников');
        }
        const levels=Object.fromEntries(Object.entries(profile.collection).map(([id,copy])=>[id,copy.level??1]));
        const seed=randomInt(0,0x100000000);
        const battle=action==='battle'?simulateCampaign(profile.team,enemies,seed,stage.scale,levels,stage.chapter):simulate(profile.team,enemies,seed,1,levels,input.mirror===true?levels:{});
        battle.chapter=stage.chapter;battle.stage=stage.id;
        const experienceBefore=profile.experience??0;
        extra={battle,reward:action==='battle'?rewardStage(profile,stage.id,battle.winner===0):0,experienceReward:(profile.experience??0)-experienceBefore};
      }
      return {profile,...extra};
    });
    return Response.json({...result,profile:await readProfile(user.discordId),playerId:user.discordId});
  }catch(error){return failure(error);}
}
