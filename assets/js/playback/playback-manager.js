export class PlaybackManager {
  constructor({providers,events,onTrackChange=()=>{},onStatus=()=>{}}){this.providers=providers;this.events=events;this.onTrackChange=onTrackChange;this.onStatus=onStatus;this.queue=[];this.current=null;this.currentProvider=null;this.repeatMode="off";this.shuffleEnabled=false;this.catalog=[];this.playedIds=new Set();this.busy=false;this.status="idle";}
  setCatalog(tracks){this.catalog=[...tracks];}
  enqueue(track){if(!track?.id)return false;this.queue.push(track);this.#emitQueue();return true;}
  removeFromQueue(index){if(!Number.isInteger(index)||index<0||index>=this.queue.length)return false;this.queue.splice(index,1);this.#emitQueue();return true;}
  clearQueue(){this.queue=[];this.#emitQueue();}
  #emitQueue(){this.events?.emit("queue:changed",[...this.queue]);}
  #setStatus(status,extra={}){this.status=status;const data={status,track:this.current,...extra};this.onStatus(data);this.events?.emit("playback:status",data);}
  #providerFor(track){return /^[\w-]{11}$/.test(String(track?.id??""))?"youtube":"niconico";}
  async playTrack(track){if(!track||this.busy)return false;this.busy=true;try{const providerName=this.#providerFor(track);const provider=this.providers.get(providerName);await provider.initialize();await provider.loadTrack(track);this.current=track;this.currentProvider=provider;this.playedIds.add(String(track.id));this.onTrackChange(track);this.events?.emit("playback:track",track);this.#setStatus("loading",{provider:providerName});return true;}catch(error){this.#setStatus("error",{error,failedTrack:track});this.events?.emit("playback:error",{track,error});return false;}finally{this.busy=false;}}
  async playNext(){if(this.busy)return false;let next=this.queue.shift();if(next){this.#emitQueue();return this.playTrack(next);}if(this.repeatMode==="one"&&this.current)return this.playTrack(this.current);const pool=this.catalog.filter(t=>String(t.id)!==String(this.current?.id));if(!pool.length){if(this.repeatMode==="all"&&this.catalog.length){this.playedIds.clear();return this.playTrack(this.catalog[0]);}this.#setStatus("ended");return false;}let candidate;if(this.shuffleEnabled){const available=pool.filter(t=>!this.playedIds.has(String(t.id)));if(!available.length){this.playedIds.clear();candidate=pool[Math.floor(Math.random()*pool.length)];}else candidate=available[Math.floor(Math.random()*available.length)];}else{const index=this.catalog.findIndex(t=>String(t.id)===String(this.current?.id));const nextIndex=index<0?0:index+1;if(nextIndex>=this.catalog.length&&this.repeatMode!=="all"){this.#setStatus("ended");return false;}candidate=this.catalog[nextIndex%this.catalog.length];}return this.playTrack(candidate);}
  async togglePlayPause(){if(!this.currentProvider)return this.playNext();try{if(this.status==="playing"){await this.currentProvider.pause();this.#setStatus("paused");}else{await this.currentProvider.play();this.#setStatus("playing");}return true;}catch(error){this.events?.emit("playback:error",{track:this.current,error});return false;}}
  async stop(){await this.currentProvider?.stop();this.#setStatus("stopped");}
  onProviderState(status,extra={}){this.#setStatus(status,extra);}
  async seek(seconds){if(!this.currentProvider?.seekTo)return false;this.currentProvider.seekTo(seconds);return true;}
  setVolume(value){this.currentProvider?.setVolume?.(value);}
  getCurrentTime(){return this.currentProvider?.getCurrentTime?.()??0;}
  getDuration(){return this.currentProvider?.getDuration?.()??0;}
  setRepeatMode(mode){if(!["off","all","one"].includes(mode))throw new Error("Invalid repeat mode");this.repeatMode=mode;this.events?.emit("playback:settings",{repeatMode:this.repeatMode,shuffleEnabled:this.shuffleEnabled});}
  setShuffle(enabled){this.shuffleEnabled=!!enabled;if(!enabled)this.playedIds.clear();this.events?.emit("playback:settings",{repeatMode:this.repeatMode,shuffleEnabled:this.shuffleEnabled});}
  getSettings(){return {repeatMode:this.repeatMode,shuffleEnabled:this.shuffleEnabled};}
}
