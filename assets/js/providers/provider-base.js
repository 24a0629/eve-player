export class ProviderBase {
  constructor(name){this.name=name;this.ready=false;}
  async initialize(){throw new Error(`${this.name}: initialize() is not implemented`);}
  async loadTrack(_track){throw new Error(`${this.name}: loadTrack() is not implemented`);}
  async play(){throw new Error(`${this.name}: play() is not implemented`);}
  async pause(){throw new Error(`${this.name}: pause() is not implemented`);}
  async stop(){throw new Error(`${this.name}: stop() is not implemented`);}
  async destroy(){}
}
