import { ProviderBase } from "./provider-base.js";
/** NicoNico embed adapter. postMessage command compatibility varies; validate against live embeds. */
export class NicoNicoProvider extends ProviderBase {
  constructor({host,origin="https://embed.nicovideo.jp",timeoutMs=12000}={}){super("niconico",{seek:true,volume:false,playbackRate:false});this.host=host;this.origin=origin;this.timeoutMs=timeoutMs;this.frame=null;this.videoId=null;this._message=e=>this.#onMessage(e);}
  async initialize(){if(!this.host)throw new Error("NicoNico host element is required");window.addEventListener("message",this._message);this.ready=true;this.emit("ready");return this;}
  async loadTrack(track){this.assertReady();if(track?.provider!=="niconico"||!track?.videoId)throw new TypeError("有効なニコニコ videoIdが必要です");this.videoId=track.videoId;this.frame=document.createElement("iframe");this.frame.title="NicoNico player";this.frame.allow="autoplay; fullscreen";this.frame.referrerPolicy="strict-origin-when-cross-origin";this.frame.src=`${this.origin}/watch/${encodeURIComponent(track.videoId)}?jsapi=1`;this.frame.style.cssText="width:100%;aspect-ratio:16/9;border:0";this.host.replaceChildren(this.frame);this.emit("track-loaded",{trackId:track.id});}
  #send(command,value){if(!this.frame?.contentWindow)throw new Error("NicoNico player is not loaded");this.frame.contentWindow.postMessage({source:"eve-player",eventName:command,data:value},this.origin);}
  async play(){this.assertReady();this.#send("play");}
  async pause(){this.assertReady();this.#send("pause");}
  async stop(){this.assertReady();this.#send("stop");}
  async seekTo(seconds){this.assertReady();this.#send("seek",Math.max(0,Number(seconds)||0));}
  #onMessage(event){if(event.origin!==this.origin||event.source!==this.frame?.contentWindow)return;const data=event.data;if(!data||typeof data!=="object")return;const name=data.eventName??data.type;const payload=data.data??data; if(name==="playerStatusChange"){const status=payload.playerStatus??payload.status??"unknown";this.emit("state",{status,raw:payload});if(["ended","end",3].includes(status))this.emit("ended");}else if(name==="error")this.emit("error",{message:"NicoNico player error",raw:payload});else this.emit("message",{name,raw:payload});}
  async destroy(){window.removeEventListener("message",this._message);this.frame?.remove();this.frame=null;await super.destroy();}
}
