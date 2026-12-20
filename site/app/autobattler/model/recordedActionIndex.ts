import type {Battle} from '@/lib/autobattler/simulation';
type Event=Battle['events'][number];
interface ActorIndex{
 own:Event[];received:Event[];casts:Event[];attacks:Event[];damageAttacks:Event[];releases:Event[];
 preparation:Map<number,Event>;damageTarget:Map<number,string>;
}
const cache=new WeakMap<Event[],{length:number;actors:Map<string,ActorIndex>}>();
/** Immutable replay metadata: no nested scans through all waves in the render loop. */
export function recordedActionIndex(events:Event[],id:string){
 let index=cache.get(events);
 if(!index||index.length!==events.length){
  const actors=new Map<string,ActorIndex>();
  const actor=(id:string)=>{let entry=actors.get(id);if(!entry){entry={own:[],received:[],casts:[],attacks:[],damageAttacks:[],releases:[],preparation:new Map(),damageTarget:new Map()};actors.set(id,entry);}return entry;};
  for(const event of events){
   const entry=actor(event.actor);entry.own.push(event);actor(event.target).received.push(event);
   if(event.kind==='prepare'){const impact=event.time+(event.duration??0);if(!entry.preparation.has(impact))entry.preparation.set(impact,event);}
   if(event.kind==='basic'||event.kind==='skill')entry.casts.push(event);
   if(event.kind==='damage'&&event.delivery==='attack')entry.damageAttacks.push(event);
   if(event.kind==='release'&&event.action==='attack')entry.releases.push(event);
   if(event.kind==='damage'&&event.delivery!=='dot'&&!entry.damageTarget.has(event.time))entry.damageTarget.set(event.time,event.target);
  }
  for(const entry of actors.values()){
   const released=new Set(entry.releases.map(event=>event.time+(event.duration??0)));
   entry.attacks=entry.own.filter(event=>event.kind==='release'&&event.action==='attack'||event.kind==='damage'&&event.delivery==='attack'&&!released.has(event.time));
  }
  index={length:events.length,actors};cache.set(events,index);
 }
 return index.actors.get(id);
}
