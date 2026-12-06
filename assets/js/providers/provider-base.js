/** Common contract. Provider-specific capabilities must remain explicit. */
export class ProviderBase {
  constructor(name, capabilities = {}) {
    this.name = name; this.ready = false;
    this.capabilities = Object.freeze({ play:true, pause:true, stop:true, seek:false, volume:false, playbackRate:false, ...capabilities });
    this.listeners = new Map();
  }
  on(type, callback) { if (!this.listeners.has(type)) this.listeners.set(type,new Set()); this.listeners.get(type).add(callback); return () => this.listeners.get(type)?.delete(callback); }
  emit(type, detail={}) { for (const callback of this.listeners.get(type) ?? []) callback({ provider:this.name, ...detail }); }
  assertReady(){ if(!this.ready) throw new Error(`${this.name}: provider is not ready`); }
  async initialize(){ throw new Error(`${this.name}: initialize() is not implemented`); }
  async loadTrack(){ throw new Error(`${this.name}: loadTrack() is not implemented`); }
  async play(){ this.assertReady(); }
  async pause(){ this.assertReady(); }
  async stop(){ this.assertReady(); }
  async seekTo(){ throw new Error(`${this.name}: seek is not supported`); }
  async setVolume(){ throw new Error(`${this.name}: volume is not supported`); }
  async setPlaybackRate(){ throw new Error(`${this.name}: playback rate is not supported`); }
  async destroy(){ this.ready=false; this.listeners.clear(); }
}
