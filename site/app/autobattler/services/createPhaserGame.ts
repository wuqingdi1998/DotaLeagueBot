import type PhaserType from 'phaser';

/** Phaser 4.2.1 leaves visibility/wheel listeners and its internal TileSprite in the canvas pool after destroy.
 * Own the small start/visibility boundary so every mounted game releases its listeners.
 * Keep this adapter aligned with Game.start when upgrading Phaser. */
export function createPhaserGame(Phaser:typeof PhaserType,config:PhaserType.Types.Core.GameConfig){
 class ManagedGame extends Phaser.Game{
  declare isRunning:boolean;
  private shouldReleaseTextureHelper=false;
  destroy(removeCanvas:boolean,noReturn=false){
   this.shouldReleaseTextureHelper=true;
   this.textures.tileSprite?.destroy();
   super.destroy(removeCanvas,noReturn);
  }
  protected start(){
   for(const key of Object.keys(this.canvas.dataset))delete this.canvas.dataset[key];
   this.isRunning=true;
   this.config.postBoot(this);
   this.loop.start(this.renderer?this.step.bind(this):this.headlessStep.bind(this));
   const events=Phaser.Core.Events;
   if(this.shouldReleaseTextureHelper)this.textures.tileSprite?.destroy();
   this.events.once(events.SYSTEM_READY,()=>{if(this.shouldReleaseTextureHelper)this.textures.tileSprite?.destroy();});
   this.events.on(events.HIDDEN,this.onHidden,this);
   this.events.on(events.VISIBLE,this.onVisible,this);
   this.events.on(events.BLUR,this.onBlur,this);
   this.events.on(events.FOCUS,this.onFocus,this);
   const visibility=()=>this.events.emit(document.hidden?events.HIDDEN:events.VISIBLE);
   const blur=()=>this.events.emit(events.BLUR),focus=()=>this.events.emit(events.FOCUS);
   document.addEventListener('visibilitychange',visibility);
   window.addEventListener('blur',blur);window.addEventListener('focus',focus);
   const wheelTarget=this.input.mouse?.target,wheelHandler=this.input.mouse?.onMouseWheel;
   this.events.once(events.DESTROY,()=>{
    if(wheelTarget&&wheelHandler)wheelTarget.removeEventListener('wheel',wheelHandler as EventListener);
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('blur',blur);window.removeEventListener('focus',focus);
   });
   if(this.config.autoFocus)window.focus();
  }
 }
 // A pooled canvas retains the previous FIT scene's inline dimensions. Reset before Scale boots.
 return new ManagedGame({canvasStyle:'display:block;',...config});
}
