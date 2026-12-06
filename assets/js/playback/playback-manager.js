/** Deterministic track selection; provider playback is delegated through ProviderManager. */
export class PlaybackManager {
  constructor({providers,events,random=Math.random,maxErrorSkips=5}){this.providers=providers;this.events=events;this.random=random;this.maxErrorSkips=maxErrorSkips;this.queue=[];this.library=[];this.current=null;this.currentProvider=null;this.repeatMode="off";this.shuffleEnabled=false;this.cycle=[];this.cyclePlayed=new Set();this.status="idle";this._providerUnsubs=[];}
  setLibrary(tracks){this.library=Array.isArray(tracks)?tracks.filter(t=>t&&t.id&&t.provider):[];this.#resetCycle();}
  enqueue(track){if(!track?.id)throw new TypeError("Track with id required");this.queue.push(track);this.#emitQueue();}
  enqueueMany(tracks){for(const t of tracks)this.enqueue(t);}
  removeFromQueue(index){if(!Number.isInteger(index)||index<0||index>=this.queue.length)return false;this.queue.splice(index,1);this.#emitQueue();return true;}
  moveQueue(from,to){if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||from>=this.queue.length||to<0||to>=this.queue.length)return false;const [item]=this.queue.splice(from,1);this.queue.splice(to,0,item);this.#emitQueue();return true;}
  clearQueue(){this.queue=[];this.#emitQueue();}
  setRepeat(mode){if(!["off","all","one"].includes(mode))throw new TypeError("repeat must be off, all, or one");this.repeatMode=mode;this.events?.emit("repeat:changed",mode);}
  setShuffle(enabled){this.shuffleEnabled=!!enabled;this.#resetCycle();this.events?.emit("shuffle:changed",this.shuffleEnabled);}
  #resetCycle(){this.cycle=[];this.cyclePlayed.clear();}
  #emitQueue(){this.events?.emit("queue:changed",[...this.queue]);}
  #eligible(){return this.library.filter(t=>t.id!==this.current?.id);}
  #nextFromCycle(){
    if(!this.library.length)return null;
    if(!this.shuffleEnabled){
      const index=this.library.findIndex(t=>t.id===this.current?.id);
      if(index<0)return this.library[0];
      if(index+1<this.library.length)return this.library[index+1];
      return this.repeatMode==="all"?this.library[0]:null;
    }
    let pool=this.#eligible();if(!pool.length&&this.repeatMode==="all")pool=[...this.library];if(!pool.length)return null;
    const validIds=new Set(pool.map(t=>t.id));this.cycle=this.cycle.filter(id=>validIds.has(id)&&!this.cyclePlayed.has(id));
    if(!this.cycle.length){this.cycle=pool.map(t=>t.id);for(let i=this.cycle.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[this.cycle[i],this.cycle[j]]=[this.cycle[j],this.cycle[i]];}}
    const id=this.cycle.shift();if(!id)return null;this.cyclePlayed.add(id);return this.library.find(t=>t.id===id)??null;
  }
  selectNext(){if(this.queue.length){const t=this.queue.shift();this.#emitQueue();return t;}if(this.repeatMode==="one"&&this.current)return this.current;return this.#nextFromCycle();}
  async playTrack(track){if(!track?.id||!track?.provider)throw new TypeError("Invalid track");const provider=this.providers.get(track.provider);if(!provider.ready)throw new Error(`${track.provider} provider is not ready`);this.#detachProvider();this.current=track;this.currentProvider=provider;this.#attachProvider(provider);this.status="loading";this.events?.emit("playback:loading",track);try{await provider.loadTrack(track);await provider.play();this.status="playing";this.events?.emit("playback:started",track);return true;}catch(error){this.status="error";this.events?.emit("playback:error",{track,error});throw error;}}
  async playNext(){const next=this.selectNext();if(!next){this.status="ended";this.events?.emit("playback:empty");return false;}return this.playTrack(next);}
  async pause(){if(!this.currentProvider)return;await this.currentProvider.pause();this.status="paused";this.events?.emit("playback:paused",this.current);}
  async resume(){if(!this.currentProvider)return;await this.currentProvider.play();this.status="playing";this.events?.emit("playback:resumed",this.current);}
  async stop(){if(this.currentProvider)await this.currentProvider.stop();this.status="idle";this.events?.emit("playback:stopped",this.current);}
  #attachProvider(provider){this._providerUnsubs=[provider.on("ended",()=>{this.events?.emit("playback:ended",this.current);this.playNext().catch(e=>this.events?.emit("playback:error",{track:this.current,error:e}));}),provider.on("error",detail=>{this.events?.emit("provider:error",detail);this.#skipAfterError();}),provider.on("state",detail=>this.events?.emit("provider:state",detail))];}
  #detachProvider(){for(const off of this._providerUnsubs)off();this._providerUnsubs=[];}
  async #skipAfterError(){if(this.status==="skipping-error")return;this.status="skipping-error";let skipped=0;while(skipped<this.maxErrorSkips){skipped++;try{const next=this.selectNext();if(!next){this.status="error";this.events?.emit("playback:stopped-after-errors",{skipped});return;}await this.playTrack(next);return;}catch(_){/* next candidate */}}this.status="error";this.events?.emit("playback:stopped-after-errors",{skipped});}
  destroy(){this.#detachProvider();this.status="destroyed";}
}
