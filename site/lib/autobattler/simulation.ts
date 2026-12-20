import type {RecordedRouteSegment} from './routeMotion';
import {heroAction} from './weaponProfiles';
import {actionPreparation,actionRecovery,type ActionKind} from './actionTiming';
import {createCombatMovement} from './combatMovement';
import {leaderAttackBonus} from './leadership';
import {applyPoison,takePoisonTick} from './poison';
import {GameRuleError} from './errors';
import {formationPoint,migrateFormation} from './formationGeometry';
import { heroById, rules, type Hero } from './catalog';
import {basicSkill,heroStats,levelMultiplier,attackReach} from './abilities';
export interface Unit { id:string; hero:string; side:number; x:number; y:number; hp:number; maxHp:number;
  level:number; attack:number; defense:number; interval:number; nextBasic:number; attacks:number; hasLastStand?:boolean; effectDurations?:Partial<Record<"shield"|"haste"|"stun"|"poison"|"weaken",number>>;
  energy:number; shield:number; shieldUntil:number; stunnedUntil:number; immuneUntil:number; hasteUntil:number; hasteFactor:number;
  weakUntil:number; poisonUntil:number; poisonPower:number; poisonSource:string; nextPoisonTick?:number; poisonInterval?:number; nextAttack:number; nextSkill:number;
  damage:number; received:number; healing:number; skills:number }
export interface Battle { routes?:RecordedRouteSegment[];waves?:{start:number;end:number}[]; chapter?:number; stage?:number; version:number; seed:number; frames:{time:number; units:Unit[]}[];
  events:{time:number; actor:string; target:string; kind:string; amount:number;delivery?:'attack'|'skill'|'dot';health?:number;shield?:number;duration?:number;power?:number;absorbed?:number;action?:ActionKind}[];
  winner:number; duration:number; units:Unit[] }
/** Fixed 100ms authoritative simulation. Rendering never influences combat. */
export function simulate(left:(string|null)[],right:(string|null)[],seed:number,scale=1,levels:Record<string,number>={},enemyLevels:Record<string,number>={},survivors?:Unit[],chapter=1,options:{isReview?:boolean}={}):Battle {
  const teams=[left,right].map(migrateFormation);
  if(teams.some(team=>{const count=team.filter(Boolean).length;return options.isReview?count<1||count>5:count!==5;})||teams.flat().some(id=>id!==null&&!heroById[id])) throw new GameRuleError('Нужны два состава по пять героев');
  let randomState=seed>>>0;
  const random=()=>{randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;return randomState/4294967296;};
  const units:Unit[]=teams.flatMap((team,side)=>team.flatMap((hero,position)=>{
    if(!hero)return [];
    const level=(side?enemyLevels:levels)[hero]??1,stats=heroStats(heroById[hero],level),factor=side?scale:1;
    return {
    id:`${side}-${position}`,hero,side,...formationPoint(position,side),hp:Math.round(stats.hp*factor),
    level,attack:stats.attack*factor,defense:stats.defense,interval:stats.interval,nextBasic:3000,attacks:0,
    maxHp:Math.round(stats.hp*factor),energy:heroById[hero].role==='Mage'?20:0,shield:0,shieldUntil:0,stunnedUntil:0,
    immuneUntil:0,hasteUntil:0,hasteFactor:1,weakUntil:0,poisonUntil:0,poisonPower:0,poisonSource:'',nextAttack:500+Math.floor(random()*400),nextSkill:rules.step,
    damage:0,received:0,healing:0,skills:0 };}));
  if(survivors)for(const unit of units.filter(unit=>unit.side===0)){const previous=survivors.find(other=>other.id===unit.id);if(previous){unit.hp=Math.min(unit.maxHp,previous.hp);unit.energy=previous.energy;unit.damage=previous.damage;unit.received=previous.received;unit.healing=previous.healing;unit.skills=previous.skills;}}
  const movement=createCombatMovement(chapter),pending=new Map<string,{kind:ActionKind;impact:number;target:string}>();
  const flights:{impact:number;resolve:(time:number)=>void}[]=[];
  const battle:Battle={version:rules.version,seed,routes:movement.recorded,frames:[],events:[],winner:-1,duration:0,units};
  const record=(time:number,actor:Unit,target:Unit,kind:string,amount:number,delivery?:'attack'|'skill'|'dot',absorbed?:number)=>battle.events.push({time,actor:actor.id,target:target.id,kind,amount:Math.round(amount),...(delivery?{delivery}:{}),...(absorbed!==undefined?{absorbed}:{}),...(['damage','heal'].includes(kind)?{health:target.hp,shield:target.shield}:{})});
  const shield=(target:Unit,amount:number,time:number,duration:number,source:Unit=target)=>{
    if(amount<=0)return;
    target.shield=Math.max(target.shield,amount);
    target.shieldUntil=time+duration;
    (target.effectDurations??={}).shield=duration;
    battle.events.push({time,actor:source.id,target:target.id,kind:'shield',amount:target.shield,duration});
  };
  const heal=(time:number,actor:Unit,target:Unit,amount:number)=>{
    const isSupport=heroById[actor.hero].role==='Support';
    const restored=Math.min(target.maxHp-target.hp,amount*(isSupport?1.15:1));
    target.hp+=restored;actor.healing+=restored;record(time,actor,target,'heal',restored);
    if(isSupport&&restored>0)shield(target,restored*.2,time,3000,actor);
  };
  const hit=(time:number,actor:Unit,target:Unit,power:number,delivery:'attack'|'skill'|'dot'='attack')=>{
    const amount=Math.max(1,Math.round(power*100/(100+target.defense)));
    const absorbed=Math.min(target.shield,amount); target.shield-=absorbed;
    const actual=Math.min(target.hp,amount-absorbed);target.hp-=actual;actor.damage+=actual;target.received+=actual;
    if(target.hp>0&&target.hp<target.maxHp*.3&&!target.hasLastStand&&heroById[target.hero].role==='Tank'&&heroById[target.hero].rarity!=='Legendary'){
      target.hasLastStand=true;shield(target,target.maxHp*.1,time,3000);record(time,target,target,'passive',0);
    }
    target.energy=Math.min(100,target.energy+5);record(time,actor,target,'damage',actual,delivery,absorbed);return actual;
  };
  const ordinaryHit=(time:number,unit:Unit,target:Unit,canFinishAfterDeath=false)=>{
    const hero=heroById[unit.hero];if((unit.hp<=0&&!canFinishAfterDeath)||target.hp<=0)return;
    const isPoisoned=target.poisonUntil>time,hasPrecision=hero.role==='Marksman'&&unit.attacks%4===0;
    const leaderBonus=leaderAttackBonus(units,unit,target,time),fighterBonus=hero.role==='Fighter'&&target.stunnedUntil>time?.2:0;
    const amount=hit(time,unit,target,unit.attack*(unit.weakUntil>time?.75:1)*(1+leaderBonus+fighterBonus+(hasPrecision?.4:0)));
    if(unit.hp>0&&hero.role==='Assassin'&&hero.rarity!=='Legendary'&&isPoisoned&&amount>0)heal(time,unit,unit,amount*.2);
    if(unit.hp>0&&hero.role==='Mage'&&target.weakUntil>time)unit.energy=Math.min(100,unit.energy+8);
  };
  for(let time=0;time<=rules.limit;time+=rules.step){
    for(const unit of units){
      if(unit.shieldUntil<=time)unit.shield=0;
      if(unit.hp<=0)continue;
      if(unit.nextPoisonTick!==undefined){
        const tick=takePoisonTick(unit,time),source=tick?units.find(other=>other.id===tick.source):undefined;
        if(tick&&source)hit(time,source,unit,tick.power,'dot');
      }else if(unit.poisonUntil>time&&time%1000===0){
        const source=units.find(other=>other.id===unit.poisonSource);if(source)hit(time,source,unit,unit.poisonPower,'dot');
      }
    }
    // Both sides choose actions from the same living snapshot; lethal exchanges can draw.
    for(const unit of units)if(unit.hp<=0&&pending.delete(unit.id)){movement.release(unit);record(time,unit,unit,'interrupt',0);}
    const living=units.filter(unit=>unit.hp>0);
    const targets=new Map(living.map(unit=>{
      const enemies=living.filter(other=>other.side!==unit.side).sort((a,b)=>heroById[unit.hero].role==='Assassin'?a.hp-b.hp:Math.hypot(a.x-unit.x,a.y-unit.y)-Math.hypot(b.x-unit.x,b.y-unit.y));
      return [unit.id,movement.target(unit,living)??enemies[0]] as const;
    }).filter((entry):entry is readonly [string,Unit]=>!!entry[1]));
    if(time>0)movement.step(living,targets,time);
    const actions:(()=>void)[]=[];
    for(let index=flights.length-1;index>=0;index--)if(flights[index].impact<=time){const flight=flights.splice(index,1)[0];actions.push(()=>flight.resolve(time));}
    for(const unit of living){
      const scheduled=pending.get(unit.id);
      const interrupt=()=>{pending.delete(unit.id);movement.unlock(unit,time);movement.release(unit);record(time,unit,unit,'interrupt',0);};
      if(unit.stunnedUntil>time){if(scheduled)interrupt();continue;}
      const scheduledFriendly=scheduled&&scheduled.kind!=='attack'&&['heal','shield','haste'].includes((scheduled.kind==='skill'?heroById[unit.hero].skill:basicSkill(heroById[unit.hero])).effect);
      if(scheduled&&!scheduledFriendly&&!living.some(other=>other.id===scheduled.target)){interrupt();continue;}
      const flight=scheduled&&scheduled.kind==='attack'?heroAction(unit.hero,'attack')?.flight??0:0;
      if(scheduled&&flight>0&&time>=scheduled.impact-flight){
        const target=living.find(other=>other.id===scheduled.target);
        if(!target){interrupt();continue;}
        pending.delete(unit.id);movement.lock(unit,time,flight+actionRecovery('attack'));
        unit.nextAttack=scheduled.impact+unit.interval/(unit.hasteUntil>time?unit.hasteFactor:1);unit.energy=Math.min(100,unit.energy+20);unit.attacks++;
        battle.events.push({time,actor:unit.id,target:target.id,kind:'release',action:'attack',amount:0,duration:flight});
        flights.push({impact:scheduled.impact,resolve:impact=>ordinaryHit(impact,unit,target,true)});continue;
      }
      if(scheduled&&time<scheduled.impact)continue;
      if(!scheduled&&movement.isLocked(unit,time))continue;
      const hero:Hero=heroById[unit.hero];
      const enemies=living.filter(other=>other.side!==unit.side);
      const target=scheduled?(scheduledFriendly?unit:living.find(other=>other.id===scheduled.target)):targets.get(unit.id);if(!target){if(scheduled)interrupt();continue;}
      enemies.sort((a,b)=>hero.role==='Assassin'?a.hp-b.hp:Math.hypot(a.x-unit.x,a.y-unit.y)-Math.hypot(b.x-unit.x,b.y-unit.y));
      const distance=Math.hypot(target.x-unit.x,target.y-unit.y),isPositioned=movement.canAttack(unit,target);
      const isUltimate=scheduled?scheduled.kind==='skill':unit.energy>=100 && time>=unit.nextSkill;
      const isBasic=scheduled?scheduled.kind==='basic':time>=unit.nextBasic&&(hero.role==='Support'||isPositioned&&distance<=(unit.hero==='bastion'?55:attackReach(hero)));
      if(scheduled){pending.delete(unit.id);if(scheduled.kind!=='skill'&&hero.role!=='Support'&&(!isPositioned||distance>(scheduled.kind==='basic'&&unit.hero==='bastion'?55:attackReach(hero)))){interrupt();continue;}}
      if(!scheduled){
       const kind:ActionKind|undefined=isUltimate?'skill':isBasic?'basic':isPositioned&&distance<=attackReach(hero)&&unit.nextAttack<=time+actionPreparation(unit.hero,'attack')?'attack':undefined;
       if(!kind)continue;const duration=actionPreparation(unit.hero,kind);
       pending.set(unit.id,{kind,impact:time+duration,target:target.id});movement.lock(unit,time,duration+actionRecovery(kind));
       battle.events.push({time,actor:unit.id,target:target.id,kind:'prepare',action:kind,amount:0,duration});continue;
      }
      if(isUltimate||isBasic){
        const skill=isUltimate?hero.skill:basicSkill(hero);const isFriendly=['heal','shield','haste'].includes(skill.effect);
        const targets=(isFriendly?living.filter(other=>other.side===unit.side).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp):isUltimate?enemies:[target]).slice(0,skill.targets);
        if(isUltimate){unit.energy=0;unit.nextSkill=time+6000;unit.skills++;}
        else{unit.nextBasic=time+6000;unit.energy=Math.min(100,unit.energy+10);}
        movement.lock(unit,time,650);record(time,unit,unit,isUltimate?'skill':'basic',0);
        actions.push(()=>{if(unit.hp<=0)return;for(const other of targets){
          if(other.hp<=0)continue;
          if(skill.effect==='heal')heal(time,unit,other,isUltimate?skill.power*levelMultiplier(unit.level)*(unit.side?scale:1):unit.attack*skill.power);
          else if(skill.effect==='shield')shield(other,skill.power*levelMultiplier(unit.level)*(unit.side?scale:1),time,skill.duration,unit);
          else if(skill.effect==='haste'){other.hasteUntil=time+skill.duration;other.hasteFactor=skill.power;(other.effectDurations??={}).haste=skill.duration;battle.events.push({time,actor:unit.id,target:other.id,kind:'haste',amount:0,duration:skill.duration,power:skill.power});}
          else if(skill.effect==='poison'){other.poisonUntil=time+skill.duration;other.poisonPower=unit.attack*skill.power;other.poisonSource=unit.id;(other.effectDurations??={}).poison=skill.duration;battle.events.push({time,actor:unit.id,target:other.id,kind:'poison',amount:0,duration:skill.duration,power:other.poisonPower});}
          else {const amount=hit(time,unit,other,unit.attack*skill.power*(unit.weakUntil>time?.75:1),'skill');
            if(skill.effect==='drain'&&unit.hp>0)heal(time,unit,unit,amount*.45);
            if(skill.poison&&other.hp>0)battle.events.push(applyPoison(other,unit,time,skill.poison));
            if(skill.effect==='weaken'){other.weakUntil=time+skill.duration;(other.effectDurations??={}).weaken=skill.duration;battle.events.push({time,actor:unit.id,target:other.id,kind:'weaken',amount:0,duration:skill.duration});}
            if(skill.effect==='stun' && other.immuneUntil<=time){other.stunnedUntil=time+skill.duration;other.immuneUntil=other.stunnedUntil+2500;(other.effectDurations??={}).stun=skill.duration;battle.events.push({time,actor:unit.id,target:other.id,kind:'stun',amount:0,duration:skill.duration});}
          }
        }});
      }else if(isPositioned&&distance<=attackReach(hero) && unit.nextAttack<=time){
        movement.lock(unit,time,380);unit.nextAttack=time+unit.interval/(unit.hasteUntil>time?unit.hasteFactor:1);unit.energy=Math.min(100,unit.energy+20);unit.attacks++;
        const hasPrecision=hero.role==='Marksman'&&unit.attacks%4===0;
        if(hasPrecision)record(time,unit,unit,'passive',0);
        actions.push(()=>ordinaryHit(time,unit,target));
      }
    }
    actions.forEach(action=>action());
    for(const unit of units)if(unit.hp<=0&&pending.delete(unit.id)){movement.release(unit);record(time,unit,unit,'interrupt',0);}
    for(const unit of units){unit.hp=Math.max(0,Math.min(unit.hp,unit.maxHp));unit.x=Math.max(410,Math.min(590,unit.x));unit.y=Math.max(60,Math.min(450,unit.y));}
    if(time%200===0)battle.frames.push({time,units:structuredClone(units)});
    const alive=[0,1].map(side=>units.some(unit=>unit.side===side && unit.hp>0));
    if(!alive[0]||!alive[1]||time===rules.limit){
      const health=[0,1].map(side=>units.filter(unit=>unit.side===side).reduce((sum,unit)=>sum+unit.hp/unit.maxHp,0));
      battle.winner=alive[0]&&!alive[1]?0:alive[1]&&!alive[0]?1:health[0]===health[1]?-1:health[0]>health[1]?0:1;
      for(const [id]of pending){const actor=units.find(unit=>unit.id===id);if(actor&&actor.hp>0)record(time,actor,actor,'interrupt',0);}pending.clear();
      battle.duration=time;break;
    }
  }
  if(battle.frames.at(-1)?.time!==battle.duration)battle.frames.push({time:battle.duration,units:structuredClone(units)});
  return battle;
}
