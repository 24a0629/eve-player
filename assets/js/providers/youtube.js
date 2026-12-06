import { ProviderBase } from "./provider-base.js";
let apiPromise;
function loadYouTubeAPI(){
  if(window.YT?.Player) return Promise.resolve(window.YT);
  if(apiPromise) return apiPromise;
  apiPromise=new Promise((resolve,reject)=>{
    const previous=window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady=()=>{ try{previous?.();}finally{resolve(window.YT);} };
    const script=document.createElement("script"); script.src="https://www.youtube.com/iframe_api"; script.onerror=()=>reject(new Error("YouTube IFrame APIを読み込めませんでした")); document.head.append(script);
  });
  return apiPromise;
}
/** Requires a dedicated, empty element as host. Runtime/API behavior must be tested in browser. */
export class YouTubeProvider extends ProviderBase {
  constructor({host,playerVars={}}={}){ super("youtube",{seek:true,volume:true,playbackRate:true}); this.host=host; this.playerVars=playerVars; this.player=null; this.pendingTrack=null; }
  async initialize(){
    if(!this.host) throw new Error("YouTube host element is required");
    const YT=await loadYouTubeAPI();
    this.player=await new Promise((resolve,reject)=>{
      let settled=false;
      const player=new YT.Player(this.host,{height:"360",width:"640",playerVars:{playsinline:1,rel:0,...this.playerVars},events:{onReady:()=>{settled=true;this.ready=true;resolve(player);this.emit("ready");},onStateChange:e=>this.#state(e),onError:e=>this.emit("error",{code:e.data,message:"YouTube playback error"}),onAutoplayBlocked:()=>this.emit("autoplay-blocked")}});
      setTimeout(()=>{if(!settled)reject(new Error("YouTube Playerの準備がタイムアウトしました"));},15000);
    });
    return this;
  }
  #state(e){const YT=window.YT; const map=new Map([[YT.PlayerState.PLAYING,"playing"],[YT.PlayerState.PAUSED,"paused"],[YT.PlayerState.ENDED,"ended"],[YT.PlayerState.BUFFERING,"buffering"],[YT.PlayerState.CUED,"cued"]]); const status=map.get(e.data)??"unknown";this.emit("state",{status});if(status==="ended")this.emit("ended");}
  async loadTrack(track){this.assertReady();if(track?.provider!=="youtube"||!track?.videoId)throw new TypeError("有効なYouTube track/videoIdが必要です");this.player.loadVideoById(track.videoId);this.emit("track-loaded",{trackId:track.id});}
  async play(){this.assertReady();this.player.playVideo();}
  async pause(){this.assertReady();this.player.pauseVideo();}
  async stop(){this.assertReady();this.player.stopVideo();}
  async seekTo(seconds){this.assertReady();this.player.seekTo(Math.max(0,Number(seconds)||0),true);}
  async setVolume(value){this.assertReady();this.player.setVolume(Math.min(100,Math.max(0,Number(value)||0)));}
  async setPlaybackRate(value){this.assertReady();this.player.setPlaybackRate(Number(value));}
  getCurrentTime(){return this.player?.getCurrentTime?.()??0;}
  getDuration(){return this.player?.getDuration?.()??0;}
  async destroy(){this.player?.destroy();this.player=null;await super.destroy();}
}
