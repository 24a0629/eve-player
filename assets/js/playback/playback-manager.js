export class PlaybackManager {
  constructor({providers,events}){this.providers=providers;this.events=events;this.queue=[];this.current=null;this.repeatMode="off";this.shuffleEnabled=false;}
  enqueue(track){this.queue.push(track);this.events?.emit("queue:changed",[...this.queue]);}
  removeFromQueue(index){if(index<0||index>=this.queue.length)return false;this.queue.splice(index,1);this.events?.emit("queue:changed",[...this.queue]);return true;}
  // Manual queue takes priority. Mode selection and repeat policy are injected in a later phase.
  selectNext({selectByMode}={}){if(this.queue.length)return this.queue.shift();if(typeof selectByMode==="function")return selectByMode();return null;}
}
