import {ProviderBase} from "./provider-base.js";
let apiPromise;
function loadYouTubeAPI(){
  if(window.YT?.Player) return Promise.resolve(window.YT);
  if(apiPromise) return apiPromise;
  apiPromise=new Promise((resolve,reject)=>{
    const previous=window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady=()=>{try{previous?.();}finally{resolve(window.YT);}};
    const script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";script.async=true;
    script.onerror=()=>reject(new Error("YouTube IFrame APIの読み込みに失敗しました。"));
    document.head.append(script);
    setTimeout(()=>{if(!window.YT?.Player)reject(new Error("YouTube IFrame APIの準備がタイムアウトしました。"));},15000);
  });
  return apiPromise;
}
export class YouTubeProvider extends ProviderBase {
  constructor({elementId="youtube-player",onState=()=>{},onError=()=>{}}={}){super("youtube");this.elementId=elementId;this.onState=onState;this.onError=onError;this.player=null;this.readyPromise=null;}
  async initialize(){
    if(this.ready)return this;
    const YT=await loadYouTubeAPI();
    this.readyPromise=new Promise((resolve,reject)=>{
      this.player=new YT.Player(this.elementId,{width:"100%",height:"100%",videoId:"",playerVars:{playsinline:1,rel:0,iv_load_policy:3},events:{
        onReady:()=>{this.ready=true;resolve(this);},
        onStateChange:e=>{const names={[-1]:"unstarted",0:"ended",1:"playing",2:"paused",3:"buffering",5:"cued"};this.onState({provider:this.name,state:names[e.data]??"unknown",rawState:e.data});},
        onError:e=>this.onError({provider:this.name,code:e.data,message:this.#errorMessage(e.data)})
      }});
      setTimeout(()=>{if(!this.ready)reject(new Error("YouTubeプレイヤーの準備がタイムアウトしました。"));},20000);
    });
    await this.readyPromise;return this;
  }
  #errorMessage(code){return ({2:"動画IDが無効です。",5:"HTML5プレイヤーで再生できません。",100:"動画が見つからないか、非公開です。",101:"この動画は外部サイトでの再生が許可されていません。",150:"この動画は外部サイトでの再生が許可されていません。",153:"動画の再生元を確認できませんでした。"})[code]??`YouTube再生エラー (${code})`;}
  async loadTrack(track,{autoplay=true}={}){if(!this.ready)await this.initialize();const id=String(track?.id??"");if(!/^[\w-]{11}$/.test(id))throw new Error("YouTube動画IDとして認識できません。");this.player.loadVideoById(id);if(!autoplay)this.player.pauseVideo();}
  async play(){if(!this.ready)await this.initialize();this.player.playVideo();}
  async pause(){this.player?.pauseVideo();}
  async stop(){this.player?.stopVideo();}
  getCurrentTime(){return this.player?.getCurrentTime?.()??0;}
  getDuration(){return this.player?.getDuration?.()??0;}
  seekTo(seconds){if(Number.isFinite(Number(seconds)))this.player?.seekTo(Math.max(0,Number(seconds)),true);}
  getVolume(){return this.player?.getVolume?.()??100;}
  setVolume(value){this.player?.setVolume(Math.max(0,Math.min(100,Number(value)||0)));}
  async destroy(){this.player?.destroy();this.player=null;this.ready=false;}
}
