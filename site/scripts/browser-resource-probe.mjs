/** Counts live browser resources without keeping closed scenes alive for the test itself. */
export function installResourceProbe(){
 const probe=window.resourceProbe={contexts:new Set(),sources:new Set(),frames:new Set(),timeouts:new Set(),intervals:new Set(),observers:new Set(),scheduledSounds:0,visibility:[]};
 document.addEventListener('visibilitychange',()=>probe.visibility.push({state:document.visibilityState,time:performance.now()}));
 const NativeAudio=window.AudioContext;
 window.AudioContext=class extends NativeAudio{
  constructor(...args){super(...args);probe.contexts.add(this);}
  async close(){await super.close();probe.contexts.delete(this);for(const source of probe.sources)if(source.context===this)probe.sources.delete(source);}
  createOscillator(){return track(super.createOscillator());}
  createBufferSource(){return track(super.createBufferSource());}
 };
 function track(source){const start=source.start.bind(source);source.start=(...args)=>{probe.scheduledSounds++;probe.sources.add(source);source.addEventListener('ended',()=>probe.sources.delete(source),{once:true});return start(...args);};return source;}
 const request=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window);
 window.requestAnimationFrame=callback=>{const id=request(time=>{probe.frames.delete(id);callback(time);});probe.frames.add(id);return id;};
 window.cancelAnimationFrame=id=>{probe.frames.delete(id);cancel(id);};
 const timeout=window.setTimeout.bind(window),clearTimeout=window.clearTimeout.bind(window),interval=window.setInterval.bind(window),clearInterval=window.clearInterval.bind(window);
 window.setTimeout=(callback,delay,...args)=>{const id=timeout(()=>{probe.timeouts.delete(id);if(typeof callback==='function')callback(...args);},delay);probe.timeouts.add(id);return id;};
 window.clearTimeout=id=>{probe.timeouts.delete(id);clearTimeout(id);};
 window.setInterval=(callback,delay,...args)=>{const id=interval(callback,delay,...args);probe.intervals.add(id);return id;};
 window.clearInterval=id=>{probe.intervals.delete(id);clearInterval(id);};
 const NativeObserver=window.ResizeObserver;
 window.ResizeObserver=class extends NativeObserver{
  observe(...args){probe.observers.add(this);return super.observe(...args);}
  disconnect(){probe.observers.delete(this);return super.disconnect();}
 };
}

export async function readResources(page,session){
 await session.send('HeapProfiler.collectGarbage');
 const dom=await session.send('Memory.getDOMCounters'),heap=await session.send('Runtime.getHeapUsage');
 const live=await page.evaluate(()=>{const p=window.resourceProbe;return {canvases:document.querySelectorAll('canvas').length,audioContexts:p.contexts.size,sounds:p.sources.size,animationFrames:p.frames.size,timeouts:p.timeouts.size,intervals:p.intervals.size,resizeObservers:p.observers.size};});
 return {...live,documents:dom.documents,nodes:dom.nodes,listeners:dom.jsEventListeners,heapBytes:heap.usedSize};
}

export async function listenerInventory(session){
 const result={};
 const collect=async(expression,objectId)=>{const {listeners}=await session.send('DOMDebugger.getEventListeners',{objectId});result[expression]??={};for(const listener of listeners){const key=`${listener.type}:${listener.useCapture}:${listener.lineNumber}:${listener.columnNumber}`;result[expression][key]=(result[expression][key]??0)+1;}};
 try{
  for(const expression of ['window','document','screen.orientation']){
   const {result:target}=await session.send('Runtime.evaluate',{expression,objectGroup:'listener-audit'});
   await collect(expression,target.objectId);
  }
  for(const expression of ['HTMLCanvasElement','HTMLImageElement']){
   const {result:prototype}=await session.send('Runtime.evaluate',{expression:`${expression}.prototype`,objectGroup:'listener-audit'});
   const {objects}=await session.send('Runtime.queryObjects',{prototypeObjectId:prototype.objectId,objectGroup:'listener-audit'});
   const {result:items}=await session.send('Runtime.getProperties',{objectId:objects.objectId,ownProperties:true});
   for(const item of items)if(/^\d+$/.test(item.name)&&item.value?.objectId)await collect(expression,item.value.objectId);
  }
  const {result:prototype}=await session.send('Runtime.evaluate',{expression:'EventTarget.prototype',objectGroup:'listener-audit'});
  const {objects}=await session.send('Runtime.queryObjects',{prototypeObjectId:prototype.objectId,objectGroup:'listener-audit'});
  const {result:names}=await session.send('Runtime.callFunctionOn',{objectId:objects.objectId,functionDeclaration:'function(){return this.map(value=>value.constructor.name)}',returnByValue:true});
  const {result:items}=await session.send('Runtime.getProperties',{objectId:objects.objectId,ownProperties:true});
  for(const item of items)if(/^\d+$/.test(item.name)&&item.value?.objectId)await collect(`all:${names.value[Number(item.name)]}`,item.value.objectId);
  return result;
 }finally{await session.send('Runtime.releaseObjectGroup',{objectGroup:'listener-audit'});}
}
