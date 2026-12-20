import type {Battle} from '@/lib/autobattler/simulation';
type Event=Battle['events'][number];
const cache=new WeakMap<Battle['events'],{length:number;virtual:{event:Event;interrupt:number}[];activeCount?:number;result?:Event[]}>();
/** Build interrupted gesture metadata once per immutable replay, not once per actor and frame. */
export function presentationActions(events:Battle['events'],time:number){
 let entry=cache.get(events);
 if(!entry||entry.length!==events.length){
  const virtual=events.filter(event=>event.kind==='prepare'&&!events.some(other=>other.actor===event.actor&&(other.time===event.time+(event.duration??0)||other.kind==='release'&&other.time+(other.duration??0)===event.time+(event.duration??0))&&(event.action==='attack'?(other.kind==='damage'&&other.delivery==='attack'||other.kind==='release'&&other.action==='attack'):other.kind===event.action))).map(event=>({event:{...event,time:event.time+(event.duration??0),kind:event.action==='attack'?'damage':event.action??'basic',delivery:event.action==='attack'?'attack' as const:'skill' as const},interrupt:events.find(other=>other.actor===event.actor&&other.kind==='interrupt'&&other.time>=event.time&&other.time<=event.time+(event.duration??0))?.time??Infinity}));
  entry={length:events.length,virtual};cache.set(events,entry);
 }
 if(!entry.virtual.length)return events;
 const active=entry.virtual.filter(item=>time<item.interrupt);if(entry.activeCount!==active.length){entry.activeCount=active.length;entry.result=[...events,...active.map(item=>item.event)].sort((a,b)=>a.time-b.time);}
 return entry.result!;
}
