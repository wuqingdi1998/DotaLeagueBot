import {simulate} from '@/lib/autobattler/simulation';
import {starter} from '@/lib/autobattler/catalog';
import {simulateCampaign} from '@/lib/autobattler/campaign';

/** Owner's animation preview uses real combat rules without touching an account or rewards. */
export function combatShowcase(){return simulateCampaign(starter,starter,42,.3);}

export function balancedShowcase(){return simulateCampaign(starter,starter,71,.9);}
export function crowdedShowcase(){return simulate(['bastion','iskra','orion','selena','ruta'],['orion','bastion','selena','iskra','ruta'],2026);}
export function duelShowcase(){const team=['bastion',...Array<null>(8).fill(null)];return simulate(team,team,2026,1,{},{},undefined,1,{isReview:true});}

export function poisonShowcase(){return simulate(starter,starter,42);}

export function defeatShowcase(){return simulate(starter,starter,42,3);}

/** Inspect converging attacks around one surviving enemy using the same simulation. */
export function lastEnemyShowcase(){return simulate(starter,['bastion',...Array<null>(8).fill(null)],2026,3,{},{},undefined,1,{isReview:true});}
